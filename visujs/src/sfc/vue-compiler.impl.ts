import {
  compileScript,
  compileStyle,
  compileTemplate,
  parse,
  type BindingMetadata,
  type SFCDescriptor,
} from '@vue/compiler-sfc'
import { hashId } from '../cache/hash.js'

export interface CompileVueOptions {
  filename: string
  ssr?: boolean
}

export async function compileVueSFC(
  source: string,
  options: CompileVueOptions,
): Promise<string> {
  const { filename, ssr = false } = options
  const id = hashId(filename)
  const { descriptor, errors } = parse(source, { filename })

  if (errors.length) {
    throw new Error(
      errors
        .map((e) =>
          typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e),
        )
        .join('\n'),
    )
  }

  const script = compileScriptBlock(descriptor, id)
  const { injectCode: styles, cssVars } = compileStyleBlocks(
    descriptor.styles,
    id,
    filename,
    ssr,
  )
  const template = compileTemplateBlock(
    descriptor,
    id,
    filename,
    script?.bindings,
    ssr,
    cssVars,
  )

  const scriptCode = script?.code ?? 'const __sfc_main = {}'
  const renderFn = ssr ? 'ssrRender' : 'render'
  const hasTemplate = Boolean(descriptor.template)

  const exportProps = hasTemplate
    ? `[['${renderFn}', ${renderFn}]]`
    : '[]'

  return `${scriptCode}

${template}

${styles}

function __visujs_export_sfc(sfc, props) {
  for (const [key, val] of props) {
    sfc[key] = val
  }
  return sfc
}
export default __visujs_export_sfc(__sfc_main, ${exportProps})
`
}

function compileScriptBlock(
  descriptor: SFCDescriptor,
  id: string,
): { code: string; bindings?: BindingMetadata } | null {
  if (!descriptor.script && !descriptor.scriptSetup) return null

  const result = compileScript(descriptor, { id })
  const code = result.content.replace(/\bexport default\b/, 'const __sfc_main =')
  return { code, bindings: result.bindings }
}

function compileTemplateBlock(
  descriptor: SFCDescriptor,
  id: string,
  filename: string,
  bindings: BindingMetadata | undefined,
  ssr: boolean,
  cssVars: string[],
): string {
  if (!descriptor.template) {
    return ssr ? 'function ssrRender() {}' : 'function render() { return null }'
  }

  const result = compileTemplate({
    id,
    source: descriptor.template.content,
    filename,
    scoped: descriptor.styles.some((s) => s.scoped),
    slotted: descriptor.slotted,
    ssr,
    ssrCssVars: ssr ? cssVars : undefined,
    isProd: false,
    compilerOptions: { bindingMetadata: bindings },
  })

  if (result.errors.length) {
    throw new Error(result.errors.map(String).join('\n'))
  }

  return result.code
}

function compileStyleBlocks(
  styles: SFCDescriptor['styles'],
  id: string,
  filename: string,
  ssr: boolean,
): { injectCode: string; cssVars: string[] } {
  if (!styles.length) return { injectCode: '', cssVars: [] }

  const injects: string[] = []
  const cssVars: string[] = []

  for (const block of styles) {
    const result = compileStyle({
      source: block.content,
      filename,
      id,
      scoped: block.scoped,
      ssr: ssr && block.scoped,
    })

    if (result.errors.length) {
      throw new Error(result.errors.map(String).join('\n'))
    }

    if (result.cssVars) cssVars.push(...result.cssVars)

    const css = extractCss(result.code) ?? block.content
    injects.push(
      `;(function () {
  if (typeof document === 'undefined') return
  const el = document.createElement('style')
  el.setAttribute('data-visujs', ${JSON.stringify(id)})
  el.textContent = ${JSON.stringify(css)}
  document.head.appendChild(el)
})()`,
    )
  }

  return { injectCode: injects.join('\n'), cssVars }
}

function extractCss(compiled: string): string | null {
  const match = compiled.match(/_css_[A-Za-z0-9_$]+\s*=\s*[`'"]([\s\S]*?)[`'"]/m)
  return match?.[1] ?? null
}
