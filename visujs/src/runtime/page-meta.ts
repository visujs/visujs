import { getCurrentInstance } from 'vue'
import { useRoute, type RouteMeta } from 'vue-router'

export interface PageMeta extends RouteMeta {
  layout?: string | false
  middleware?: string | string[]
  title?: string
  [key: string]: unknown
}

/**
 * Définit les métadonnées de la page courante (layout, middleware, etc.).
 * À appeler dans le `<script setup>` d'une page.
 */
export function definePageMeta(meta: PageMeta): void {
  const instance = getCurrentInstance()
  if (!instance) {
    throw new Error('[visujs] definePageMeta() doit être appelé dans setup() d\'une page.')
  }

  const route = useRoute()
  Object.assign(route.meta, meta)
}

/** Lit les métadonnées de la route active. */
export function usePageMeta(): Readonly<PageMeta> {
  return useRoute().meta as PageMeta
}
