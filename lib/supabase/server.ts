import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

export async function createClient() {
    const cookieStore = await cookies()

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Missing Supabase configuration. NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.')
    }

    return createServerClient(
        supabaseUrl,
        supabaseAnonKey,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        )
                    } catch {
                        // The `setAll` method was called from a Server Component.
                        // This can be ignored if you have middleware refreshing
                        // user sessions.
                    }
                },
            },
            global: {
                fetch: (url, options = {}) => {
                    // Add timeout to fetch requests (30 seconds)
                    const controller = new AbortController()
                    const timeoutId = setTimeout(() => controller.abort(), 30000)
                    
                    return fetch(url, {
                        ...options,
                        signal: controller.signal,
                    }).finally(() => {
                        clearTimeout(timeoutId)
                    })
                },
            },
        }
    )
}

/**
 * Create an admin Supabase client with service role key
 * This client has full admin privileges and bypasses RLS
 * Use only for server-side operations that require admin access
 */
export function createAdminClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
        throw new Error('Missing Supabase admin credentials. NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.')
    }

    return createSupabaseClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        },
        global: {
            fetch: (url, options = {}) => {
                // Add timeout to fetch requests (30 seconds)
                const controller = new AbortController()
                const timeoutId = setTimeout(() => controller.abort(), 30000)
                
                return fetch(url, {
                    ...options,
                    signal: controller.signal,
                }).finally(() => {
                    clearTimeout(timeoutId)
                })
            },
        },
    })
}
