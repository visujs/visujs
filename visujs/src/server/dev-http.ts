import type { IncomingMessage, ServerResponse } from 'node:http'
import http from 'node:http'
import https from 'node:https'
import type { ResolvedConfig } from '../types/build.js'

export type DevRequestHandler = (
  req: IncomingMessage,
  res: ServerResponse,
) => void | Promise<void>

export function createDevHttpServer(
  config: ResolvedConfig,
  handler: DevRequestHandler,
): http.Server | https.Server {
  if (config.server.https && config.server.tls) {
    return https.createServer(config.server.tls, handler)
  }
  return http.createServer(handler)
}
