import fs from 'node:fs'
import path from 'node:path'
import type { VueOptions } from '../types/build.js'
import { normalizePath } from '../utils/path.js'

export interface AppPaths {
  appDir: string
  publicDir: string
  appFile: string
  errorFile: string
  pagesDir: string
  appImport: string
  errorImport: string
}

export function resolveAppPaths(root: string, vue?: boolean | VueOptions): AppPaths {
  const opts = typeof vue === 'object' ? vue : {}
  const appDirName = opts.appDir ?? opts.srcDir ?? 'app'
  const publicDirName = opts.publicDir ?? 'public'
  const pagesSubdir = opts.pagesDir ?? 'pages'

  const hasAppDir = fs.existsSync(path.join(root, appDirName))
  const legacyPages = path.join(root, 'pages')
  const legacyApp = path.join(root, 'app.vue')

  let appDir: string
  let pagesDir: string
  let appFile: string
  let errorFile: string

  if (hasAppDir) {
    appDir = path.join(root, appDirName)
    pagesDir = path.isAbsolute(pagesSubdir)
      ? pagesSubdir
      : path.join(appDir, pagesSubdir)
    appFile = path.join(appDir, 'app.vue')
    errorFile = path.join(appDir, 'error.vue')
  } else if (fs.existsSync(legacyPages) || fs.existsSync(legacyApp)) {
    appDir = root
    pagesDir = typeof opts.pagesDir === 'string' ? path.join(root, opts.pagesDir) : legacyPages
    appFile = path.join(root, opts.appFile ?? 'app.vue')
    errorFile = path.join(root, 'error.vue')
  } else {
    appDir = path.join(root, appDirName)
    pagesDir = path.isAbsolute(pagesSubdir)
      ? pagesSubdir
      : path.join(appDir, pagesSubdir)
    appFile = path.join(appDir, 'app.vue')
    errorFile = path.join(appDir, 'error.vue')
  }

  return {
    appDir,
    publicDir: path.join(root, publicDirName),
    appFile,
    errorFile,
    pagesDir,
    appImport: normalizePath('/' + path.relative(root, appFile)),
    errorImport: normalizePath('/' + path.relative(root, errorFile)),
  }
}

export function hasVueProject(root: string, vue?: boolean | VueOptions): boolean {
  const paths = resolveAppPaths(root, vue)
  return (
    fs.existsSync(paths.appDir) ||
    fs.existsSync(paths.pagesDir) ||
    fs.existsSync(paths.appFile)
  )
}

export function getVisujsDir(root: string): string {
  return path.join(root, '.visujs')
}
