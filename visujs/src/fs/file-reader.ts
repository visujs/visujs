import { readText, fileExists } from '../utils/fs.js'

export async function readFileSafe(path: string): Promise<string | null> {
  if (!(await fileExists(path))) return null
  return readText(path)
}
