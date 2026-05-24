import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.promises.access(p)
    return true
  } catch {
    return false
  }
}

export function toFileUrl(filePath: string): string {
  return pathToFileURL(filePath).href
}

export async function readText(file: string): Promise<string> {
  return fs.promises.readFile(file, 'utf-8')
}

export async function writeText(file: string, content: string): Promise<void> {
  await fs.promises.mkdir(path.dirname(file), { recursive: true })
  await fs.promises.writeFile(file, content, 'utf-8')
}
