export const mediaUrl = (path: string) => '/media/' + path
export const retainedImages = new Map<string, string>()
const preparing = new Map<string, Promise<void>>()

export function prepareImage(path: string, priority: RequestPriority = 'auto'): Promise<void> {
  if (retainedImages.has(path)) return Promise.resolve()
  const existing = preparing.get(path)
  if (existing) return existing
  const request = (async () => {
    const response = await fetch(mediaUrl(path), { priority, signal: AbortSignal.timeout(5000) })
    if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) {
      throw new Error('Learning image unavailable')
    }
    const url = URL.createObjectURL(await response.blob())
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      retainedImages.set(path, url)
    } catch (error) {
      URL.revokeObjectURL(url)
      throw error
    }
  })().finally(() => preparing.delete(path))
  preparing.set(path, request)
  return request
}
