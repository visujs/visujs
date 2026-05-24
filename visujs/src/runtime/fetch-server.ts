import { inject, ref, type InjectionKey, type Ref } from 'vue'
import { getClientPayload, getSsrContext, VISUJS_PAYLOAD_KEY } from './ssr-context.js'

const payloadKey = VISUJS_PAYLOAD_KEY as InjectionKey<Record<string, unknown>>

function isBrowser(): boolean {
  return typeof globalThis !== 'undefined' && 'window' in globalThis
}

/**
 * Exécute un fetch uniquement côté serveur (SSR) et hydrate le résultat côté client.
 *
 * @example
 * ```ts
 * const posts = await fetchServer('posts', () => fetch('/api/posts').then(r => r.json()))
 * ```
 */
export async function fetchServer<T>(
  key: string,
  handler: () => Promise<T>,
): Promise<Ref<T>> {
  if (!isBrowser()) {
    const ctx = getSsrContext()
    if (!ctx) {
      throw new Error(
        '[visujs] fetchServer() doit être appelé pendant le rendu SSR (setup de page).',
      )
    }
    if (key in ctx.payload) {
      return ref(ctx.payload[key] as T) as Ref<T>
    }
    const data = await handler()
    ctx.payload[key] = data
    return ref(data) as Ref<T>
  }

  const injected = inject(payloadKey, null)
  const payload = injected ?? getClientPayload()
  if (!(key in payload)) {
    throw new Error(
      `[visujs] Aucune donnée SSR pour "${key}". Appelez fetchServer() côté serveur dans la page.`,
    )
  }
  return ref(payload[key] as T) as Ref<T>
}

/** Alias de `fetchServer` */
export const useFetch = fetchServer
