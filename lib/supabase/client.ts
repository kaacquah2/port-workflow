import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase configuration. NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.')
    throw new Error('Supabase configuration missing')
  }

  return createBrowserClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: {
        fetch: (url, options = {}) => {
          // Add timeout to fetch requests (30 seconds)
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 30000)
          
          return fetch(url, {
            ...options,
            signal: controller.signal,
          }).catch((error) => {
            if (error.name === 'AbortError') {
              throw new Error('Request timeout - Please check your internet connection')
            }
            throw error
          }).finally(() => {
            clearTimeout(timeoutId)
          })
        },
      },
    }
  )
}
