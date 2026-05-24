const DEBUG = process.env.VISUJS_DEBUG === '1'

export function debug(...args: unknown[]): void {
  if (DEBUG) console.log('[visujs:debug]', ...args)
}
