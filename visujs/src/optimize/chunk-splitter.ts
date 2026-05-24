export interface ChunkPlan {
  entry: string
  chunks: string[]
}

export function planChunks(_entry: string): ChunkPlan {
  return { entry: _entry, chunks: [] }
}
