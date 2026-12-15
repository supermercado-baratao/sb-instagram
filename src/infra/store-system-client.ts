export type StoreSystemConnection = {
  url: string
  apiKey: string
}

export type StoreSystemFailure = 'unreachable' | 'unauthorized' | 'unavailable'

// The store scans one code after another, so a system that hangs must not hold the next scan
const TIMEOUT_MS = 3000

export class StoreSystemError extends Error {
  readonly name = 'StoreSystemError'

  constructor(
    readonly failure: StoreSystemFailure,
    options?: ErrorOptions
  ) {
    super(`Store system request failed: ${failure}`, options)
  }
}

// A trailing slash keeps the URL's own path, so an API served under /api answers there
const resolve = (url: string, path: string) =>
  new URL(path, url.endsWith('/') ? url : `${url}/`)

const request = async (
  { url, apiKey }: StoreSystemConnection,
  path: string
) => {
  try {
    return await fetch(resolve(url, path), {
      headers: {
        Accept: 'application/json',
        ...(apiKey !== '' && { Authorization: `Bearer ${apiKey}` })
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    })
  } catch (error) {
    throw new StoreSystemError('unreachable', { cause: error })
  }
}

const checkStatus = (response: Response) => {
  if (response.status === 401 || response.status === 403) {
    throw new StoreSystemError('unauthorized')
  }
  if (!response.ok) throw new StoreSystemError('unavailable')
}

export const checkStoreSystemHealth = async (
  connection: StoreSystemConnection
) => {
  checkStatus(await request(connection, 'health'))
}

// Undefined when the system doesn't know the code
export const fetchStoreSystemProduct = async (
  connection: StoreSystemConnection,
  code: string
): Promise<unknown> => {
  const response = await request(
    connection,
    `products/codes/${encodeURIComponent(code)}`
  )
  if (response.status === 404) return undefined
  checkStatus(response)
  try {
    return await response.json()
  } catch (error) {
    throw new StoreSystemError('unavailable', { cause: error })
  }
}
