import chokidar, { type FSWatcher } from 'chokidar'
import { CACHE_DIR } from '../core/constants.js'

export function watchProject(
  root: string,
  extra: string[] = [],
  onChange: () => void,
): FSWatcher {
  const watcher = chokidar.watch([root, ...extra], {
    ignored: (p) => p.includes('node_modules') && !p.includes(CACHE_DIR),
    ignoreInitial: true,
  })
  watcher.on('change', onChange)
  watcher.on('add', onChange)
  return watcher
}
