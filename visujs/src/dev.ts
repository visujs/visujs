#!/usr/bin/env node
import { cac } from 'cac'
import colors from 'picocolors'
import { resolveConfig } from './core/config-resolver.js'
import { setGlobalContext } from './context.js'
import { BuildContext } from './core/build-context.js'
import { runDevPipeline } from './core/pipeline.js'
import { createServer } from './server/create-server.js'
import type { UserConfig } from './types/build.js'
import type { VisuDevConfig } from './types/visu-config.js'

const cli = cac('visujs')

cli
  .command('', 'Serveur de développement visujs')
  .alias('dev')
  .option('-h, --host [host]', 'Exposer sur le réseau (sans valeur = 0.0.0.0)')
  .option('--port <port>', 'Port HTTP')
  .option('--open [path]', 'Ouvrir le navigateur')
  .option('--strict-port', 'Échouer si le port est occupé')
  .option('-c, --config <file>', 'visujs.config.*')
  .action(runDev)

cli
  .command('preview', 'Prévisualiser le build')
  .option('-h, --host [host]', 'Exposer sur le réseau (sans valeur = 0.0.0.0)')
  .option('--port <port>', 'Port HTTP')
  .option('--open [path]', 'Ouvrir le navigateur')
  .option('-c, --config <file>', 'visujs.config.*')
  .action(runPreview)

cli.help()
cli.version('0.2.0')

interface CliOptions {
  host?: string | boolean
  port?: string | number
  open?: string | boolean
  strictPort?: boolean
  config?: string
}

async function runDev(options: CliOptions): Promise<void> {
  const config = await resolveConfig(cliToConfig(options), {
    configFile: options.config,
    command: 'serve',
  })
  const ctx = new BuildContext(config)
  setGlobalContext(ctx)
  await runDevPipeline(ctx)
  const server = await createServer(config)
  const shutdown = async () => {
    await server.close()
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

async function runPreview(options: CliOptions): Promise<void> {
  const { preview } = await import('./server/preview.js')
  const config = await resolveConfig(cliToConfig(options), {
    configFile: options.config,
    command: 'preview',
  })
  const server = await preview(config)
  process.on('SIGINT', async () => {
    await server.close()
    process.exit(0)
  })
}

function cliToConfig(options: CliOptions): UserConfig {
  const dev: VisuDevConfig = {}
  const server: NonNullable<UserConfig['server']> = {}

  if (options.port != null && String(options.port).length > 0) {
    const port = Number(options.port)
    dev.port = port
    server.port = port
  }
  if (options.host !== undefined) {
    const host = options.host === true ? true : options.host
    dev.host = host
    server.host = host
  }
  if (options.open !== undefined) {
    dev.open = options.open
    server.open = options.open
  }
  if (options.strictPort) {
    dev.strictPort = true
    server.strictPort = true
  }

  if (Object.keys(dev).length === 0) return {}
  return { server, _visuDev: dev }
}

process.on('unhandledRejection', (err) => {
  console.error(colors.red(`\nvisujs error: ${err instanceof Error ? err.message : err}\n`))
  process.exit(1)
})

cli.parse()
