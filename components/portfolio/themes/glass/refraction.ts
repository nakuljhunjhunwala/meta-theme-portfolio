/**
 * Edge refraction: glass that bends what is behind it near its rim.
 *
 * It uses an SVG displacement map, which only Chromium browsers (Chrome, Edge, Android)
 * accept inside `backdrop-filter`. Everywhere else the glass keeps its normal look.
 */

/** True in browsers that can bend the page behind a glass control. */
export function canRefract(): boolean {
  const agent = navigator.userAgent
  return /Chrome\/|Chromium\//.test(agent) && !/iPhone|iPad|iPod/.test(agent)
}

/**
 * The displacement map for one rounded shape, as an image URL.
 * Neutral in the middle (no bend), with red and blue ramps at the rim that push pixels inward.
 * `rim` is how much of the shape's shorter side the bending edge takes up.
 */
function lensMap(width: number, height: number, radius: number, rim: number): string {
  const edge = Math.min(width, height) * rim
  const size = `width="${width}" height="${height}"`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="x" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="#f00"/></linearGradient>` +
    `<linearGradient id="y" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="#00f"/></linearGradient></defs>` +
    `<rect ${size} fill="#000"/>` +
    `<rect ${size} rx="${radius}" fill="url(#x)"/>` +
    `<rect ${size} rx="${radius}" fill="url(#y)" style="mix-blend-mode:difference"/>` +
    `<rect x="${edge}" y="${edge}" width="${width - edge * 2}" height="${height - edge * 2}" rx="${Math.max(radius - edge, 0)}" fill="rgb(128,0,128)" style="filter:blur(${edge * 0.6}px)"/>` +
    `</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

interface LensFilterOptions {
  id: string
  width: number
  height: number
  /** Share of the shorter side that bends. */
  rim: number
  /** How far pixels move, as a share of the shorter side. */
  strength: number
  /** Blur applied after bending, in pixels. */
  blur: number
}

/** Markup for one `<filter>` that bends a pill or circle of the given size. */
export function lensFilter({ id, width, height, rim, strength, blur }: LensFilterOptions): string {
  const shorter = Math.min(width, height)
  return (
    `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feImage href="${lensMap(width, height, shorter / 2, rim)}" x="0" y="0" width="${width}" height="${height}" result="map"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="${Math.round(shorter * strength)}" xChannelSelector="R" yChannelSelector="B" result="bent"/>` +
    `<feGaussianBlur in="bent" stdDeviation="${blur}"/></filter>`
  )
}
