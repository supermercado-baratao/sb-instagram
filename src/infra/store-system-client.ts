export type StoreSystemConnection = {
  url: string
  apiKey: string
}

export type StoreSystemFailure = 'unreachable' | 'unauthorized' | 'unavailable'

// The store scans one code after another, so a system that hangs must not hold the next scan
const TIMEOUT_MS = 3000
// The offer check looks up every code of the offer in one request (#155)
const OFFER_CHECK_TIMEOUT_MS = 20_000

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
  path: string,
  { body, timeout = TIMEOUT_MS }: { body?: unknown; timeout?: number } = {}
) => {
  try {
    return await fetch(resolve(url, path), {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(apiKey !== '' && { Authorization: `Bearer ${apiKey}` })
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      cache: 'no-store',
      signal: AbortSignal.timeout(timeout)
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

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json()
  } catch (error) {
    throw new StoreSystemError('unavailable', { cause: error })
  }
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
  return readJson(response)
}

export type StoreSystemOfferCheckItem = {
  description: string
  codes: string[]
  priceInCents: number
}

export const postStoreSystemOfferCheck = async (
  connection: StoreSystemConnection,
  items: StoreSystemOfferCheckItem[]
): Promise<unknown> => {
  const response = await request(connection, 'offers/validate', {
    body: { items },
    timeout: OFFER_CHECK_TIMEOUT_MS
  })
  checkStatus(response)
  return readJson(response)
}
