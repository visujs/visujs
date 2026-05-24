#!/usr/bin/env node
const cmd = process.argv[2]
if (cmd === 'build') {
  await import('../dist/build.js')
} else {
  await import('../dist/dev.js')
}
