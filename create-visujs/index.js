#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATES = {
  'vue-ts': 'template-vue-ts',
}

function parseArgs(argv) {
  let template = 'vue-ts'
  const positional = []

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--template' || arg === '-t') {
      template = argv[++i] ?? template
      continue
    }
    if (arg === '--help' || arg === '-h') {
      return { help: true, template, positional }
    }
    if (arg.startsWith('-')) continue
    positional.push(arg)
  }

  return { help: false, template, positional }
}

function printHelp() {
  console.log(`
Usage: npm create visujs@latest [dir] [-- [options]]
       pnpm create visujs [dir] [-- [options]]

Options:
  -t, --template <name>   Template (${Object.keys(TEMPLATES).join(', ')}) [default: vue-ts]
  -h, --help              Show help

Examples:
  npm create visujs@latest my-app
  pnpm create visujs my-app --template vue-ts
`)
}

function detectPackageManager() {
  const ua = process.env.npm_config_user_agent ?? ''
  if (ua.includes('pnpm')) return 'pnpm'
  if (ua.includes('yarn')) return 'yarn'
  if (ua.includes('bun')) return 'bun'
  return 'npm'
}

function renderTemplate(content, vars) {
  return content.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? '')
}

function copyTemplate(srcDir, destDir, vars) {
  fs.mkdirSync(destDir, { recursive: true })

  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, entry.name)
    const dest = path.join(destDir, entry.name)

    if (entry.isDirectory()) {
      copyTemplate(src, dest, vars)
      continue
    }

    const raw = fs.readFileSync(src, 'utf8')
    fs.writeFileSync(dest, renderTemplate(raw, vars), 'utf8')
  }
}

function main() {
  const { help, template, positional } = parseArgs(process.argv.slice(2))

  if (help) {
    printHelp()
    return
  }

  const templateDir = TEMPLATES[template]
  if (!templateDir) {
    console.error(`Unknown template: ${template}`)
    console.error(`Available: ${Object.keys(TEMPLATES).join(', ')}`)
    process.exit(1)
  }

  const rawTarget = positional[0] ?? 'visujs-app'
  const targetDir = path.resolve(process.cwd(), rawTarget)
  const packageName = path.basename(targetDir)

  if (fs.existsSync(targetDir)) {
    const entries = fs.readdirSync(targetDir)
    if (entries.length > 0) {
      console.error(`Directory not empty: ${targetDir}`)
      process.exit(1)
    }
  }

  const templatePath = path.join(__dirname, templateDir)
  if (!fs.existsSync(templatePath)) {
    console.error(`Template missing: ${templatePath}`)
    process.exit(1)
  }

  copyTemplate(templatePath, targetDir, {
    name: packageName,
    title: packageName,
  })

  const pm = detectPackageManager()
  const installCmd = pm === 'npm' ? 'npm install' : `${pm} install`
  const devCmd = pm === 'npm' ? 'npm run dev' : `${pm} dev`
  const cdPath = path.relative(process.cwd(), targetDir) || '.'

  console.log(`\n  ✓ VisuJS project created in ${cdPath}\n`)
  console.log(`  cd ${cdPath}`)
  console.log(`  ${installCmd}`)
  console.log(`  ${devCmd}\n`)
}

main()
