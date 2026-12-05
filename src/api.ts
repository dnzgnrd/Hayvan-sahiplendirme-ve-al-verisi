import type { ApiErrorBody } from './types'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)

  if (
    options.body !== undefined &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response

  try {
    response = await fetch(path, {
      ...options,
      headers,
      credentials: 'include',
    })
  } catch {
    throw new ApiError(
      'Sunucuya bağlanılamadı. Backend çalışıyor mu?',
      0,
    )
  }

  const text = await response.text()
  let data: unknown = null

  if (text) {
    try {
      data = JSON.parse(text) as unknown
    } catch {
      throw new ApiError('Sunucudan geçersiz yanıt geldi.', response.status)
    }
  }

  if (!response.ok) {
    const body = data as ApiErrorBody | null
    const message =
      body && typeof body.error === 'string'
        ? body.error
        : 'Bir hata oluştu. Lütfen tekrar dene.'
    throw new ApiError(message, response.status)
  }

  return data as T
}
