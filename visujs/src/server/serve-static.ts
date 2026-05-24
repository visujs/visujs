import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
}

function mimeType(filePath: string): string {
  return MIME[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream'
}

/** Sert un fichier statique sous `root`. Retourne true si la requête a été traitée. */
export function tryServeStatic(
  root: string,
  req: IncomingMessage,
  res: ServerResponse,
): boolean {
  const url = new URL(req.url ?? '/', 'http://localhost')
  let pathname = decodeURIComponent(url.pathname)
  if (pathname === '/') pathname = '/index.html'

  const filePath = path.normalize(path.join(root, pathname.replace(/^\//, '')))
  const rootNorm = path.normalize(root)
  if (!filePath.startsWith(rootNorm)) {
    res.statusCode = 403
    res.end('Forbidden')
    return true
  }

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    return false
  }

  res.writeHead(200, { 'Content-Type': mimeType(filePath) })
  fs.createReadStream(filePath).pipe(res)
  return true
}
