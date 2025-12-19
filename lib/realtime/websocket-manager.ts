/**
 * Real-time Data Updates Manager
 * Manages WebSocket connections and real-time data synchronization
 * Falls back to polling if WebSocket is not available
 */

export type RealtimeEventType = 
  | "vessel_update"
  | "cargo_update"
  | "berth_update"
  | "customs_update"
  | "container_update"
  | "gate_transaction"
  | "notification"
  | "workflow_update"

export interface RealtimeEvent {
  type: RealtimeEventType
  entityId: string
  entityType: string
  data: any
  timestamp: string
}

export class RealtimeManager {
  private static ws: WebSocket | null = null
  private static reconnectAttempts = 0
  private static maxReconnectAttempts = 5
  private static listeners: Map<RealtimeEventType, Set<(event: RealtimeEvent) => void>> = new Map()
  private static pollingIntervals: Map<string, NodeJS.Timeout> = new Map()

  /**
   * Initialize WebSocket connection
   */
  static connect(url?: string): void {
    if (typeof window === "undefined") return // Server-side

    const wsUrl = url || process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001"
    
    try {
      this.ws = new WebSocket(wsUrl)

      this.ws.onopen = () => {
        console.log("[Realtime] WebSocket connected")
        this.reconnectAttempts = 0
      }

      this.ws.onmessage = (event) => {
        try {
          const data: RealtimeEvent = JSON.parse(event.data)
          this.notifyListeners(data)
        } catch (error) {
          console.error("[Realtime] Failed to parse message:", error)
        }
      }

      this.ws.onerror = (error) => {
        console.error("[Realtime] WebSocket error:", error)
      }

      this.ws.onclose = () => {
        console.log("[Realtime] WebSocket disconnected")
        this.attemptReconnect(wsUrl)
      }
    } catch (error) {
      console.warn("[Realtime] WebSocket not available, using polling fallback")
      this.startPollingFallback()
    }
  }

  /**
   * Attempt to reconnect WebSocket
   */
  private static attemptReconnect(url: string): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.warn("[Realtime] Max reconnection attempts reached, using polling")
      this.startPollingFallback()
      return
    }

    this.reconnectAttempts++
    setTimeout(() => {
      console.log(`[Realtime] Reconnecting (attempt ${this.reconnectAttempts})...`)
      this.connect(url)
    }, 1000 * this.reconnectAttempts)
  }

  /**
   * Start polling fallback
   */
  private static startPollingFallback(): void {
    // Polling is handled by individual components
    console.log("[Realtime] Using polling fallback for real-time updates")
  }

  /**
   * Subscribe to real-time events
   */
  static subscribe(eventType: RealtimeEventType, callback: (event: RealtimeEvent) => void): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set())
    }
    this.listeners.get(eventType)!.add(callback)

    // Return unsubscribe function
    return () => {
      this.listeners.get(eventType)?.delete(callback)
    }
  }

  /**
   * Notify listeners of an event
   */
  private static notifyListeners(event: RealtimeEvent): void {
    const listeners = this.listeners.get(event.type)
    if (listeners) {
      listeners.forEach((callback) => {
        try {
          callback(event)
        } catch (error) {
          console.error("[Realtime] Listener error:", error)
        }
      })
    }
  }

  /**
   * Start polling for specific entity type
   */
  static startPolling(
    entityType: string,
    fetchFn: () => Promise<any>,
    interval: number = 30000,
    onUpdate?: (data: any) => void
  ): () => void {
    // Clear existing polling if any
    this.stopPolling(entityType)

    const intervalId = setInterval(async () => {
      try {
        const data = await fetchFn()
        if (onUpdate) {
          onUpdate(data)
        }
      } catch (error) {
        console.error(`[Realtime] Polling error for ${entityType}:`, error)
      }
    }, interval)

    this.pollingIntervals.set(entityType, intervalId)

    // Return stop function
    return () => {
      this.stopPolling(entityType)
    }
  }

  /**
   * Stop polling for entity type
   */
  static stopPolling(entityType: string): void {
    const intervalId = this.pollingIntervals.get(entityType)
    if (intervalId) {
      clearInterval(intervalId)
      this.pollingIntervals.delete(entityType)
    }
  }

  /**
   * Disconnect
   */
  static disconnect(): void {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.pollingIntervals.forEach((intervalId) => clearInterval(intervalId))
    this.pollingIntervals.clear()
    this.listeners.clear()
  }
}

