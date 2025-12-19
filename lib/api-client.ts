/**
 * API client utility for making authenticated requests
 * Ensures cookies are included in fetch requests
 */

export async function apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  // Ensure credentials are included for same-origin requests
  // This ensures cookies (including auth cookies) are sent
  const fetchOptions: RequestInit = {
    ...options,
    credentials: 'include', // Include cookies in the request
    headers: {
      ...options.headers,
    },
  }

  return fetch(url, fetchOptions)
}

/**
 * Helper to get JSON response from API
 */
export async function apiGet<T = any>(url: string): Promise<T> {
  const response = await apiFetch(url)
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(error.error || `HTTP ${response.status}`)
  }
  return response.json()
}

/**
 * Helper to post JSON to API
 */
export async function apiPost<T = any>(url: string, data: any): Promise<T> {
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(error.error || `HTTP ${response.status}`)
  }
  return response.json()
}

/**
 * Helper to patch JSON to API
 */
export async function apiPatch<T = any>(url: string, data: any): Promise<T> {
  const response = await apiFetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(error.error || `HTTP ${response.status}`)
  }
  return response.json()
}

/**
 * Helper to delete from API
 */
export async function apiDelete<T = any>(url: string): Promise<T> {
  const response = await apiFetch(url, {
    method: 'DELETE',
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(error.error || `HTTP ${response.status}`)
  }
  return response.json()
}

