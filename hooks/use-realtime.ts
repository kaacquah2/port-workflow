"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { RealtimeChannel } from "@supabase/supabase-js"

export function useRealtimeVessels() {
    const [vessels, setVessels] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const supabase = createClient()
        let channel: RealtimeChannel

        const fetchVessels = async () => {
            try {
                const { data, error } = await supabase
                    .from('vessels')
                    .select('*')
                    .order('created_at', { ascending: false })

                if (error) throw error
                setVessels(data || [])
            } catch (err: any) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchVessels()

        // Subscribe to realtime changes
        channel = supabase
            .channel('vessels_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'vessels',
                },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        setVessels((prev) => [payload.new as any, ...prev])
                    } else if (payload.eventType === 'UPDATE') {
                        setVessels((prev) =>
                            prev.map((v) => (v.id === payload.new.id ? payload.new as any : v))
                        )
                    } else if (payload.eventType === 'DELETE') {
                        setVessels((prev) => prev.filter((v) => v.id !== payload.old.id))
                    }
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [])

    return { vessels, loading, error }
}

export function useRealtimeCargo() {
    const [cargo, setCargo] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const supabase = createClient()
        let channel: RealtimeChannel

        const fetchCargo = async () => {
            try {
                const { data, error } = await supabase
                    .from('cargo')
                    .select(`
            *,
            vessel:vessels(name, imo_number)
          `)
                    .order('created_at', { ascending: false })

                if (error) throw error
                setCargo(data || [])
            } catch (err: any) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchCargo()

        // Subscribe to realtime changes
        channel = supabase
            .channel('cargo_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'cargo',
                },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        setCargo((prev) => [payload.new as any, ...prev])
                    } else if (payload.eventType === 'UPDATE') {
                        setCargo((prev) =>
                            prev.map((c) => (c.id === payload.new.id ? payload.new as any : c))
                        )
                    } else if (payload.eventType === 'DELETE') {
                        setCargo((prev) => prev.filter((c) => c.id !== payload.old.id))
                    }
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [])

    return { cargo, loading, error }
}

export function useRealtimeNotifications(userId?: string) {
    const [notifications, setNotifications] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!userId) {
            setLoading(false)
            return
        }

        const supabase = createClient()
        let channel: RealtimeChannel

        const fetchNotifications = async () => {
            try {
                const { data, error } = await supabase
                    .from('notifications')
                    .select('*')
                    .eq('user_id', userId)
                    .order('created_at', { ascending: false })

                if (error) throw error
                setNotifications(data || [])
            } catch (err: any) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchNotifications()

        // Subscribe to realtime changes for this user
        channel = supabase
            .channel('notifications_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${userId}`,
                },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        setNotifications((prev) => [payload.new as any, ...prev])
                    } else if (payload.eventType === 'UPDATE') {
                        setNotifications((prev) =>
                            prev.map((n) => (n.id === payload.new.id ? payload.new as any : n))
                        )
                    } else if (payload.eventType === 'DELETE') {
                        setNotifications((prev) => prev.filter((n) => n.id !== payload.old.id))
                    }
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [userId])

    return { notifications, loading, error }
}

export function useRealtimeApprovals() {
    const [approvals, setApprovals] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const supabase = createClient()
        let channel: RealtimeChannel

        const fetchApprovals = async () => {
            try {
                const { data, error } = await supabase
                    .from('approvals')
                    .select(`
            *,
            requested_by_user:profiles!approvals_requested_by_fkey(full_name, email)
          `)
                    .order('requested_at', { ascending: false })

                if (error) throw error
                setApprovals(data || [])
            } catch (err: any) {
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }

        fetchApprovals()

        // Subscribe to realtime changes
        channel = supabase
            .channel('approvals_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'approvals',
                },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        setApprovals((prev) => [payload.new as any, ...prev])
                    } else if (payload.eventType === 'UPDATE') {
                        setApprovals((prev) =>
                            prev.map((a) => (a.id === payload.new.id ? payload.new as any : a))
                        )
                    } else if (payload.eventType === 'DELETE') {
                        setApprovals((prev) => prev.filter((a) => a.id !== payload.old.id))
                    }
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [])

    return { approvals, loading, error }
}
