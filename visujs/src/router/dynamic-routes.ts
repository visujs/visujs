/** Dynamic segment helpers for file-based routing */
export function isCatchAll(segment: string): boolean {
  return segment.startsWith('[...') && segment.endsWith(']')
}

export function isDynamic(segment: string): boolean {
  return segment.startsWith('[') && segment.endsWith(']')
}
