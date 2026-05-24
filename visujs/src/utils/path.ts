import path from 'node:path'

export function normalizePath(p: string): string {
  return p.split(path.sep).join('/')
}

export function stripQuery(id: string): string {
  const q = id.indexOf('?')
  return q === -1 ? id : id.slice(0, q)
}

export function isAbsoluteUrl(id: string): boolean {
  return /^(https?:|data:|blob:)/.test(id)
}

export function joinUrl(base: string, segment: string): string {
  if (base.endsWith('/')) return base + segment.replace(/^\//, '')
  return `${base}/${segment.replace(/^\//, '')}`
}
