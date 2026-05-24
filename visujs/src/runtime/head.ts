import {
  getCurrentInstance,
  inject,
  onUnmounted,
  reactive,
  watchEffect,
  type App,
  type InjectionKey,
  type Reactive,
} from 'vue'
import { getSsrContext } from './ssr-context.js'

export const VISUJS_HEAD_KEY = Symbol('visujs:head') as InjectionKey<HeadManager>
export const VISUJS_HEAD_PAYLOAD_KEY = '__visujs_head'

export type HeadAttrs = Record<string, string | undefined>

export interface HeadInput {
  title?: string
  titleTemplate?: string | ((title: string) => string)
  meta?: HeadAttrs[]
  link?: HeadAttrs[]
  script?: HeadAttrs[]
  style?: HeadAttrs[]
  htmlAttrs?: Record<string, string>
  bodyAttrs?: Record<string, string>
}

export type HeadInputSource = HeadInput | (() => HeadInput)

interface HeadState {
  title?: string
  titleTemplate?: string | ((title: string) => string)
  meta: HeadAttrs[]
  link: HeadAttrs[]
  script: HeadAttrs[]
  style: HeadAttrs[]
  htmlAttrs: Record<string, string>
  bodyAttrs: Record<string, string>
}

function emptyState(): HeadState {
  return {
    meta: [],
    link: [],
    script: [],
    style: [],
    htmlAttrs: {},
    bodyAttrs: {},
  }
}

function mergeTags(existing: HeadAttrs[], incoming: HeadAttrs[]): HeadAttrs[] {
  const map = new Map<string, HeadAttrs>()
  for (const tag of [...existing, ...incoming]) {
    map.set(tagKey(tag), { ...tag })
  }
  return [...map.values()]
}

function tagKey(tag: HeadAttrs): string {
  if (tag.key) return `key:${tag.key}`
  if (tag.name) return `name:${tag.name}`
  if (tag.property) return `property:${tag.property}`
  if (tag.rel && tag.href) return `link:${tag.rel}:${tag.href}`
  return `tag:${JSON.stringify(tag)}`
}

function mergeHead(state: HeadState, input: HeadInput): void {
  if (input.title !== undefined) state.title = input.title
  if (input.titleTemplate !== undefined) state.titleTemplate = input.titleTemplate
  if (input.meta) state.meta = mergeTags(state.meta, input.meta)
  if (input.link) state.link = mergeTags(state.link, input.link)
  if (input.script) state.script = mergeTags(state.script, input.script)
  if (input.style) state.style = mergeTags(state.style, input.style)
  if (input.htmlAttrs) Object.assign(state.htmlAttrs, input.htmlAttrs)
  if (input.bodyAttrs) Object.assign(state.bodyAttrs, input.bodyAttrs)
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function attrsToString(attrs: HeadAttrs): string {
  return Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}="${escapeHtml(String(v))}"`)
    .join(' ')
}

function resolveTitle(state: HeadState): string | undefined {
  if (!state.title) return undefined
  const title = state.title
  if (!state.titleTemplate) return title
  if (typeof state.titleTemplate === 'function') return state.titleTemplate(title)
  return state.titleTemplate.includes('%s')
    ? state.titleTemplate.replace('%s', title)
    : `${title}${state.titleTemplate}`
}

export class HeadManager {
  readonly state: Reactive<HeadState> = reactive(emptyState())
  private readonly entries = new Map<number, HeadInput>()

  push(input: HeadInput): void {
    this.setEntry(this.entries.size, input)
  }

  setEntry(id: number, input: HeadInput): void {
    this.entries.set(id, input)
    this.recompute()
  }

  removeEntry(id: number): void {
    this.entries.delete(id)
    this.recompute()
  }

  private recompute(): void {
    const next = emptyState()
    for (const input of this.entries.values()) {
      mergeHead(next, input)
    }
    Object.assign(this.state, next)
  }

  toJSON(): HeadInput {
    const s = this.state
    return {
      title: s.title,
      titleTemplate:
        typeof s.titleTemplate === 'function' ? undefined : s.titleTemplate,
      meta: s.meta.length ? [...s.meta] : undefined,
      link: s.link.length ? [...s.link] : undefined,
      script: s.script.length ? [...s.script] : undefined,
      style: s.style.length ? [...s.style] : undefined,
      htmlAttrs: Object.keys(s.htmlAttrs).length ? { ...s.htmlAttrs } : undefined,
      bodyAttrs: Object.keys(s.bodyAttrs).length ? { ...s.bodyAttrs } : undefined,
    }
  }

  restore(input: HeadInput): void {
    this.entries.clear()
    this.entries.set(0, input)
    this.recompute()
  }

  renderHtml(): string {
    const parts: string[] = []
    const title = resolveTitle(this.state)
    if (title) parts.push(`<title>${escapeHtml(title)}</title>`)

    for (const tag of this.state.meta) {
      parts.push(tag.innerHTML ? `<meta ${attrsToString(tag)}>` : `<meta ${attrsToString(tag)} />`)
    }
    for (const tag of this.state.link) {
      parts.push(`<link ${attrsToString(tag)} />`)
    }
    for (const tag of this.state.style) {
      const css = tag.innerHTML ?? tag.children ?? ''
      const rest = { ...tag }
      delete rest.innerHTML
      delete rest.children
      parts.push(`<style ${attrsToString(rest)}>${css}</style>`)
    }
    for (const tag of this.state.script) {
      const js = tag.innerHTML ?? tag.children ?? ''
      const rest = { ...tag }
      delete rest.innerHTML
      delete rest.children
      if (js) parts.push(`<script ${attrsToString(rest)}>${js}</script>`)
      else parts.push(`<script ${attrsToString(rest)}></script>`)
    }

    return parts.join('\n')
  }
}

export function createHeadManager(initial?: HeadInput): HeadManager {
  const manager = new HeadManager()
  if (initial) manager.push(initial)
  return manager
}

function injectHead(): HeadManager {
  const fromApp = inject(VISUJS_HEAD_KEY, null)
  if (fromApp) return fromApp

  const ctx = getSsrContext()
  if (ctx?.head) return ctx.head

  throw new Error('[visujs] useHead() requires createVisujsApp() or SSR context.')
}

const DOM_HEAD_ATTR = 'data-visujs-head'

function applyHtmlAttrs(attrs: Record<string, string>): void {
  for (const [k, v] of Object.entries(attrs)) {
    document.documentElement.setAttribute(k, v)
  }
}

function applyBodyAttrs(attrs: Record<string, string>): void {
  for (const [k, v] of Object.entries(attrs)) {
    document.body.setAttribute(k, v)
  }
}

function patchDocumentHead(html: string): void {
  document.querySelectorAll(`[${DOM_HEAD_ATTR}]`).forEach((el) => el.remove())

  const tpl = document.createElement('template')
  tpl.innerHTML = html.trim()
  for (const node of Array.from(tpl.content.children)) {
    const el = node as HTMLElement
    el.setAttribute(DOM_HEAD_ATTR, '')
    document.head.appendChild(el)
  }
}

export function setupClientHead(_app: App, head: HeadManager): void {
  watchEffect(() => {
    patchDocumentHead(head.renderHtml())
    applyHtmlAttrs(head.state.htmlAttrs)
    applyBodyAttrs(head.state.bodyAttrs)
  })
}

/**
 * Définit les balises `<head>` de la page (titre, meta, link, script…).
 * Fonctionne en SSR et se met à jour côté client.
 */
export function useHead(input: HeadInputSource): void {
  const head = injectHead()
  const instance = getCurrentInstance()
  const entryId = instance?.uid ?? Math.floor(Math.random() * 1_000_000)

  watchEffect(() => {
    const resolved = typeof input === 'function' ? input() : input
    head.setEntry(entryId, resolved)
  })

  if (instance) {
    onUnmounted(() => head.removeEntry(entryId))
  }
}

export function attachHeadToSsrPayload(
  head: HeadManager,
  payload: Record<string, unknown>,
): string {
  payload[VISUJS_HEAD_PAYLOAD_KEY] = head.toJSON()
  return head.renderHtml()
}
