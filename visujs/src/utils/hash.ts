export function hashId(input: string): string {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i)
    hash |= 0
  }
  return `v-${(hash >>> 0).toString(16)}`
}

export function hashContent(content: string): string {
  return hashId(content)
}
