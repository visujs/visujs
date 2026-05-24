#!/usr/bin/env node
import { cac } from 'cac'
import colors from 'picocolors'
import { build } from './core/bundler.js'
import { resolveConfig } from './core/config-resolver.js'
import { setGlobalContext } from './context.js'
import { BuildContext } from './core/build-context.js'

const cli = cac('visujs')

cli
  .command('build', 'Build de production')
  .option('-c, --config <file>', 'visujs.config.*')
  .action(async (options: { config?: string }) => {
    const config = await resolveConfig({}, {
      configFile: options.config,
      command: 'build',
    })
    const ctx = new BuildContext(config)
    setGlobalContext(ctx)
    await build(config)
  })

cli.help()
cli.version('0.2.0')

process.on('unhandledRejection', (err) => {
  console.error(colors.red(`\nvisujs error: ${err instanceof Error ? err.message : err}\n`))
  process.exit(1)
})

cli.parse()
