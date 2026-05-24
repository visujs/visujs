export type LifecycleHook =
  | 'beforeBuild'
  | 'afterBuild'
  | 'beforeDev'
  | 'afterDev'
  | 'beforeRender'
  | 'afterRender'

type HookFn = () => void | Promise<void>

export class Lifecycle {
  private hooks = new Map<LifecycleHook, HookFn[]>()

  on(hook: LifecycleHook, fn: HookFn): void {
    const list = this.hooks.get(hook) ?? []
    list.push(fn)
    this.hooks.set(hook, list)
  }

  async emit(hook: LifecycleHook): Promise<void> {
    for (const fn of this.hooks.get(hook) ?? []) {
      await fn()
    }
  }
}
