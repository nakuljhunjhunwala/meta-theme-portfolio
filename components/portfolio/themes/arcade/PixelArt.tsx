interface PixelRectsProps {
  /** One string per row; each character is looked up in `palette`. */
  rows: readonly string[]
  /** Character to fill colour. Characters that are not listed stay empty. */
  palette: Readonly<Record<string, string>>
  /** Size of one pixel in SVG units. */
  scale?: number
  offsetX?: number
  offsetY?: number
}

/**
 * Draws pixel art inside an <svg> as rectangles. Neighbouring pixels of the
 * same colour on a row are merged into one rectangle to keep the DOM small.
 */
export function PixelRects({ rows, palette, scale = 1, offsetX = 0, offsetY = 0 }: PixelRectsProps) {
  return (
    <>
      {rows.flatMap((row, y) => {
        const rects = []
        let x = 0
        while (x < row.length) {
          const char = row[x]
          let width = 1
          while (x + width < row.length && row[x + width] === char) width++
          const fill = palette[char]
          if (fill) {
            rects.push(
              <rect key={`${x}-${y}`} x={offsetX + x * scale} y={offsetY + y * scale} width={width * scale} height={scale} style={{ fill }} />,
            )
          }
          x += width
        }
        return rects
      })}
    </>
  )
}
