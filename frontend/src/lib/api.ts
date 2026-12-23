const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers: customHeaders, ...rest } = options

  let url = `${API_BASE}${endpoint}`
  if (params) {
    const queryParams = new URLSearchParams()
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        queryParams.append(key, String(val))
      }
    })
    const qs = queryParams.toString()
    if (qs) {
      url += (url.includes('?') ? '&' : '?') + qs
    }
  }

  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(url, {
    ...rest,
    headers,
  })

  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`
    try {
      const errorData = await response.json()
      errorMessage = errorData.error || errorData.detail || JSON.stringify(errorData)
    } catch {
      // ignore
    }
    throw new Error(errorMessage)
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T
  }

  return response.json()
}

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) => request<T>(endpoint, { method: 'GET', ...options }),
  post: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, { method: 'POST', body: JSON.stringify(body), ...options }),
  patch: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, { method: 'PATCH', body: JSON.stringify(body), ...options }),
  put: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, { method: 'PUT', body: JSON.stringify(body), ...options }),
  delete: <T>(endpoint: string, options?: RequestOptions) => request<T>(endpoint, { method: 'DELETE', ...options }),
}

export async function downloadFile(endpoint: string, filename: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`

  const headers: Record<string, string> = {}
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(url, { headers })
  if (!response.ok) {
    let msg = `HTTP ${response.status}: ${response.statusText}`
    try {
      const err = await response.json()
      msg = err.detail || err.error || msg
    } catch {}
    throw new Error(msg)
  }

  const blob = await response.blob()
  const safeFilename = filename.endsWith('.csv') ? filename : `${filename}.csv`
  const fileBlob = new Blob([blob], { type: 'text/csv;charset=utf-8;' })
  const blobUrl = window.URL.createObjectURL(fileBlob)
  const a = document.createElement('a')
  a.style.display = 'none'
  a.href = blobUrl
  a.download = safeFilename
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    a.remove()
    window.URL.revokeObjectURL(blobUrl)
  }, 1000)
}

export default api

