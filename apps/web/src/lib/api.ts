import { createBrowserClient } from '@supabase/ssr'

export class ApiClient {
  private baseUrl: string
  private getToken: () => Promise<string | null>

  constructor(baseUrl: string, getToken: () => Promise<string | null>) {
    this.baseUrl = baseUrl
    this.getToken = getToken
  }

  private async getOrganizationId(): Promise<string | null> {
    // We can assume organization ID is stored in localStorage for now,
    // or passed via a state management store.
    // For simplicity in the shell, we'll try to read it from localStorage
    if (typeof window !== 'undefined') {
      return localStorage.getItem('localpulse_org_id')
    }
    return null
  }

  private async fetchWithAuth<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = await this.getToken()
    const orgId = await this.getOrganizationId()
    
    const headers = new Headers(options.headers)
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    if (orgId) {
      headers.set('X-Organization-ID', orgId)
    }
    headers.set('Content-Type', 'application/json')

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
    })

    if (response.status === 401) {
      // Unauthorized - call supabase signout and redirect
      if (typeof window !== 'undefined') {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )
        await supabase.auth.signOut()
        window.location.href = '/login'
      }
      throw new Error('Unauthorized')
    }

    if (!response.ok) {
      let errorData
      try {
        errorData = await response.json()
      } catch {
        // Ignore JSON parse error if response is not JSON
      }
      throw new Error(errorData?.error?.message || response.statusText)
    }

    return response.json()
  }

  async get<T>(path: string): Promise<T> {
    return this.fetchWithAuth<T>(path, { method: 'GET' })
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    return this.fetchWithAuth<T>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  async patch<T>(path: string, body: unknown): Promise<T> {
    return this.fetchWithAuth<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  }

  async delete<T>(path: string): Promise<T> {
    return this.fetchWithAuth<T>(path, { method: 'DELETE' })
  }
}

// Helper to get token using Supabase browser client
const getSupabaseToken = async () => {
  if (typeof window === 'undefined') return null
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token || null
}

export const api = new ApiClient(
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api',
  getSupabaseToken
)
