import * as THREE from "three"

/** Procedurally draws a tiled 8-bit brick pattern — avoids shipping an image asset. */
export function createBrickTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")
  if (!ctx) return new THREE.CanvasTexture(canvas)

  ctx.fillStyle = "#b45309"
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = "rgba(120, 53, 15, 0.7)"
  ctx.lineWidth = 2

  const rows = 4
  const rowHeight = size / rows
  for (let row = 0; row < rows; row++) {
    const y = row * rowHeight
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(size, y)
    ctx.stroke()

    const offset = row % 2 === 0 ? 0 : rowHeight
    for (let x = offset; x <= size; x += rowHeight * 2) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y + rowHeight)
      ctx.stroke()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.NearestFilter
  texture.minFilter = THREE.NearestFilter
  return texture
}
