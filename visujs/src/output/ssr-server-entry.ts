/** Code injecté dans dist/server/index.mjs — sans dépendance externe (pas de sirv). */
export function generateSsrServerEntry(assetsDir: string): string {
  return `import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { render } from './render.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const clientRoot = path.join(__dirname, '../client')
const template = fs.readFileSync(path.join(clientRoot, 'index.html'), 'utf-8')
const assetsPrefix = '/${assetsDir}'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}

function serveStatic(req, res) {
  const url = new URL(req.url || '/', 'http://localhost')
  let pathname = decodeURIComponent(url.pathname)
  if (pathname === '/') pathname = '/index.html'
  const filePath = path.normalize(path.join(clientRoot, pathname.replace(/^\\//, '')))
  if (!filePath.startsWith(path.normalize(clientRoot))) {
    res.statusCode = 403
    res.end('Forbidden')
    return true
  }
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false
  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
  fs.createReadStream(filePath).pipe(res)
  return true
}

const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || '0.0.0.0'

http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost')
  if (url.pathname.startsWith(assetsPrefix) || (url.pathname.includes('.') && url.pathname !== '/')) {
    if (serveStatic(req, res)) return
    res.statusCode = 404
    res.end('Not Found')
    return
  }
  try {
    const { html, head, payload, statusCode } = await render(url.pathname + url.search)
    let doc = template
      .replace('<!--visujs-html-->', html)
      .replace('<!--visujs-head-->', head)
    const payloadScript = '<script>window.__VISUJS_PAYLOAD__=' + JSON.stringify(payload) + '</script>'
    doc = doc.includes('<!--visujs-payload-->')
      ? doc.replace('<!--visujs-payload-->', payloadScript)
      : doc.replace('</body>', payloadScript + '</body>')
    res.writeHead(statusCode, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(doc)
  } catch (e) {
    res.writeHead(500)
    res.end(String(e))
  }
}).listen(port, host, () => {
  console.log('visujs SSR server http://' + host + ':' + port)
})
`
}
