// Enough pixels to tell a logo's colors apart, and few enough to read at once
const MAX_SIDE = 200

// The RGBA pixels of an image the page can read: the saved logo comes from the instance and a
// chosen file from a blob URL, so the canvas is never tainted
export const readImagePixels = async (url: string) => {
  const image = new Image()
  image.src = url
  await image.decode()

  const scale = Math.min(
    1,
    MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight)
  )
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The browser has no 2D canvas')
  context.drawImage(image, 0, 0, width, height)
  return context.getImageData(0, 0, width, height).data
}
