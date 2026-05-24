import type { PluginContext } from '../types/plugin.js'
import { isAbsoluteUrl, stripQuery } from '../utils/path.js'
import { resolveId, toVisuId } from '../resolver/resolver.js'

async function rewriteSpecifier(
  code: string,
  matchText: string,
  quote: string,
  spec: string,
  importerId: string,
  ctx: PluginContext,
): Promise<string> {
  if (!spec || isAbsoluteUrl(spec) || spec.startsWith('/')) return code

  const resolved = await resolveId(spec, stripQuery(importerId), ctx)
  if (!resolved) return code

  const visuId = toVisuId(resolved, ctx.root)
  return code.replace(matchText, matchText.replace(`${quote}${spec}${quote}`, `${quote}${visuId}${quote}`))
}

export async function rewriteImports(
  code: string,
  importerId: string,
  ctx: PluginContext,
): Promise<string> {
  let result = code

  const fromRe = /\bfrom\s+(['"])([^'"]+)\1/g
  for (const match of [...code.matchAll(fromRe)]) {
    result = await rewriteSpecifier(
      result,
      match[0],
      match[1],
      match[2],
      importerId,
      ctx,
    )
  }

  const dynamicRe = /import\s*\(\s*(['"])([^'"]+)\1\s*\)/g
  for (const match of [...result.matchAll(dynamicRe)]) {
    result = await rewriteSpecifier(
      result,
      match[0],
      match[1],
      match[2],
      importerId,
      ctx,
    )
  }

  return result
}
