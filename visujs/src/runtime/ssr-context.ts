import { createHeadManager, type HeadManager } from './head.js'

export interface VisujsSsrContext {
  url: string
  payload: Record<string, unknown>
  head: HeadManager
}

export const VISUJS_PAYLOAD_KEY = Symbol('visujs:payload')

let currentContext: VisujsSsrContext | undefined

export function runWithSsrContext<T>(
  ctx: Omit<VisujsSsrContext, 'head'> & { head?: HeadManager },
  fn: () => Promise<T>,
): Promise<T> {
  const previous = currentContext
  currentContext = {
    url: ctx.url,
    payload: ctx.payload,
    head: ctx.head ?? createHeadManager(),
  }
  return Promise.resolve(fn()).finally(() => {
    currentContext = previous
  })
}

export function getSsrContext(): VisujsSsrContext | undefined {
  return currentContext
}

export function getClientPayload(): Record<string, unknown> {
  if (typeof globalThis === 'undefined' || !('window' in globalThis)) return {}
  const w = globalThis as typeof globalThis & {
    __VISUJS_PAYLOAD__?: Record<string, unknown>
  }
  return w.__VISUJS_PAYLOAD__ ?? {}
}
