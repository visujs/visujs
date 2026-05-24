import type { Plugin } from '../../types/plugin.js'

export function cssPlugin(): Plugin {
  return {
    name: 'visujs:css',
    async transform(code, id) {
      if (!id.endsWith('.css')) return null
      return {
        code:
          `const css = ${JSON.stringify(code)};\n` +
          `const s = document.createElement('style');\n` +
          `s.textContent = css;\n` +
          `document.head.appendChild(s);\n` +
          `export default css;\n`,
      }
    },
  }
}
