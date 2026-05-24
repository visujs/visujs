export class ModuleCache {
  private store = new Map<string, string>()

  get(id: string): string | undefined {
    return this.store.get(id)
  }

  set(id: string, code: string): void {
    this.store.set(id, code)
  }

  clear(): void {
    this.store.clear()
  }
}
