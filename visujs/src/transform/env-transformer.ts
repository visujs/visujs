export function defineEnv(define: Record<string, string> = {}): Record<string, string> {
  return {
    'import.meta.env.SSR': 'false',
    'import.meta.env.BASE_URL': '"/"',
    ...define,
  }
}
