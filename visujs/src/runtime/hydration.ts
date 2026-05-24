import { HMR_PATH } from '../core/constants.js'
import type { ResolvedHmrConfig } from '../types/visu-config.js'

const hmrClientHandler = String.raw`
let __visujsReloading = false;

async function __visujsApplyUpdate(modulePath) {
  const t = Date.now();
  await import(modulePath + '?t=' + t);
  const router = globalThis.__visujsRouter;
  if (router) {
    await router.replace(router.currentRoute.fullPath);
    return;
  }
  location.reload();
}

function __visujsHandleHmrMessage(event) {
  const data = JSON.parse(event.data);
  if (data.type === 'connected') return;
  if (data.type === 'full-reload') {
    if (__visujsReloading) return;
    __visujsReloading = true;
    location.reload();
    return;
  }
  if (data.type === 'update' && data.path) {
    __visujsApplyUpdate(data.path).catch(() => {
      if (__visujsReloading) return;
      __visujsReloading = true;
      location.reload();
    });
  }
}

let socket;
function connect() {
  socket = new WebSocket(socketUrl);
  socket.addEventListener('open', () => {});
  socket.addEventListener('message', __visujsHandleHmrMessage);
  socket.addEventListener('close', () => setTimeout(connect, 1000));
}
connect();

if (!import.meta.hot) {
  import.meta.hot = { accept() {} };
}
`

/** HMR client — URL déduite de la page (défaut). */
const hmrClientAutoCode = String.raw`
const socketUrl = (() => {
  const { protocol, hostname, port } = location;
  const wsProtocol = protocol === 'https:' ? 'wss:' : 'ws:';
  return wsProtocol + '//' + hostname + ':' + port + '${HMR_PATH}';
})();
${hmrClientHandler}
`

function buildHmrClientCode(hmr: ResolvedHmrConfig): string {
  if (!hmr.enabled) return ''

  if (hmr.clientHost) {
    const url = `${hmr.protocol}://${hmr.clientHost}:${hmr.port}${hmr.path}`
    return String.raw`
const socketUrl = ${JSON.stringify(url)};
${hmrClientHandler}
`
  }

  return hmrClientAutoCode
}

export function injectHmr(html: string, hmr?: ResolvedHmrConfig): string {
  const resolved: ResolvedHmrConfig = hmr ?? {
    enabled: true,
    clientHost: null,
    protocol: 'ws',
    port: 0,
    path: HMR_PATH,
  }

  if (!resolved.enabled) return html

  const code = buildHmrClientCode(resolved)
  if (!code) return html

  const script = `<script type="module">${code}</script>`
  if (html.includes('</head>')) {
    return html.replace('</head>', `${script}\n</head>`)
  }
  return html + script
}
