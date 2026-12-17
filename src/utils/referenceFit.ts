import {
  FAMILY_LABELS,
  SCULPTURE_STARTERS,
  cloneSculpture,
  sanitizeSculpture,
  type SculptureFamily,
  type SculptureModel,
} from './sculptureModels'

export interface FitResult {
  model: SculptureModel
  previewUrl: string
  note: string
}

/**
 * Classify a reference photo into the nearest sculpture family.
 * Thresholds were checked against the three studio reference photos.
 */
export async function fitReferenceImage(file: File): Promise<FitResult> {
  const bitmap = await loadBitmap(file)
  try {
    const sample = drawBitmap(bitmap, 48, 80)
    const preview = drawPreview(bitmap, 168)
    const fitted = modelFromPixels(sample.data, sample.width, sample.height)
    const label = FAMILY_LABELS[fitted.model.family]
    return {
      model: fitted.model,
      previewUrl: preview,
      note: fitted.fallback
        ? 'No clear turbine in this photo. Started a side curve with the Glass material. Draw the outline to reshape it.'
        : `Matched ${label}. Draw the side curve if the shape needs a correction.`,
    }
  } finally {
    bitmap.close()
  }
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image()
        element.onload = () => resolve(element)
        element.onerror = () => reject(new Error('unreadable'))
        element.src = url
      })
      return await createImageBitmap(image)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

function modelFromPixels(data: Uint8ClampedArray, width: number, height: number) {
  const rows = qualifyingRows(data, width, height)
  if (rows.length < 6) {
    return { model: cloneSculpture(SCULPTURE_STARTERS['glass-vanes']), fallback: true }
  }
  let best = [rows[0]]
  let current = [rows[0]]
  for (let index = 1; index < rows.length; index++) {
    if (rows[index].y <= rows[index - 1].y + 2) current.push(rows[index])
    else {
      if (current.length > best.length) best = current
      current = [rows[index]]
    }
  }
  if (current.length > best.length) best = current
  if (best.length < 6) {
    return { model: cloneSculpture(SCULPTURE_STARTERS['glass-vanes']), fallback: true }
  }

  const spans = best.map(row => row.span)
  const trim = Math.floor(spans.length / 8)
  const core = spans.slice(trim, spans.length - trim || spans.length)
  const mean = average(core)
  const deviation = Math.sqrt(average(core.map(span => (span - mean) ** 2)))
  const cv = mean > 0 ? deviation / mean : 0
  const flat = Math.min(...core) / Math.max(...core, 1)
  const third = Math.max(1, Math.floor(core.length / 3))
  const growth = average(core.slice(third, third * 2)) / Math.max(average(core.slice(0, third)), 1)
  const family: SculptureFamily = flat > 0.7 && cv < 0.15 ? 'glass-vanes' : 'orbital-cage'

  const spanFrac = mean / width
  const radius = clamp(0.34 + spanFrac * (family === 'orbital-cage' ? 0.55 : 0.4), 0.32, 0.72)
  const modelHeight = family === 'orbital-cage'
    ? clamp(radius * 2.05, 1, 1.45)
    : clamp(1.15 + (1 - spanFrac) * 0.35, 1.05, 1.6)
  const peaks = countPeaks(data, width, height, best[0].y, best[best.length - 1].y)
  const count = family === 'glass-vanes' && peaks >= 4 ? Math.min(6, peaks) : 4
  const openness = clamp(family === 'glass-vanes' ? 0.3 + cv : 0.4 + (1 - flat) * 0.2, 0.15, 0.8)
  const twist = family === 'orbital-cage' ? 18 + growth * 6 : 8
  const starter = SCULPTURE_STARTERS[family]
  const sampled = samplePalette(data, width, height, best[0].y, best[best.length - 1].y)
  const palette = {
    shell: mixHex(sampled.shell, starter.palette.shell, 0.4),
    ribbons: sampled.rainbow ? starter.palette.ribbons : mixHex(sampled.ribbons, starter.palette.ribbons, 0.55),
    core: mixHex(sampled.core, starter.palette.core, 0.35),
    base: mixHex(sampled.shell, starter.palette.base, 0.45),
  }

  return {
    fallback: false,
    model: sanitizeSculpture({
      ...cloneSculpture(starter),
      family,
      radius,
      height: modelHeight,
      count,
      openness,
      twist,
      palette,
    }),
  }
}

interface RowSample {
  y: number
  span: number
  luma: number
}

function qualifyingRows(data: Uint8ClampedArray, width: number, height: number): RowSample[] {
  const rows: RowSample[] = []
  for (let y = 0; y < height; y++) {
    const hits: number[] = []
    let luma = 0
    for (let x = 0; x < width; x++) {
      const pixel = readPixel(data, y * width + x)
      luma += pixel.luma
      if (pixel.sat > 0.34 && pixel.luma > 0.18) hits.push(x)
    }
    if (hits.length < 4) continue
    const span = hits[hits.length - 1] - hits[0] + 1
    const center = hits.reduce((sum, value) => sum + value, 0) / hits.length
    if (span < width * 0.8 && Math.abs(center - width / 2) < width * 0.22) {
      rows.push({ y, span, luma: luma / width })
    }
  }
  return rows
}

function countPeaks(data: Uint8ClampedArray, width: number, height: number, y0: number, y1: number) {
  const columns = new Array<number>(width).fill(0)
  const yStart = Math.max(0, y0)
  const yEnd = Math.min(height - 1, y1)
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = readPixel(data, y * width + x)
      if (pixel.sat > 0.4) columns[x] += 1
    }
  }
  const max = Math.max(...columns, 1)
  const smooth = columns.map((_, index) => {
    const left = columns[Math.max(0, index - 1)]
    const right = columns[Math.min(width - 1, index + 1)]
    return (left + columns[index] + right) / 3
  })
  let peaks = 0
  for (let index = 1; index < width - 1; index++) {
    if (smooth[index] > smooth[index - 1] && smooth[index] >= smooth[index + 1] && smooth[index] > max * 0.45) peaks++
  }
  return peaks
}

function samplePalette(data: Uint8ClampedArray, width: number, height: number, y0: number, y1: number) {
  const stone: number[][] = []
  const vivid: number[][] = []
  const bright: number[][] = []
  const hues = new Set<number>()
  const yStart = Math.max(0, y0)
  const yEnd = Math.min(height - 1, y1)
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = Math.floor(width * 0.2); x < Math.floor(width * 0.8); x++) {
      const pixel = readPixel(data, y * width + x)
      if (pixel.luma > 0.62 && pixel.sat < 0.28) stone.push(pixel.rgb)
      if (pixel.sat > 0.45 && pixel.luma > 0.2) {
        vivid.push(pixel.rgb)
        hues.add(Math.floor(pixel.hue / 30))
      }
      if (pixel.luma > 0.72) bright.push(pixel.rgb)
    }
  }
  return {
    shell: averageRgb(stone.length ? stone : bright, [228, 223, 214]),
    ribbons: averageRgb(vivid, [213, 222, 232]),
    core: warm(averageRgb(bright, [240, 177, 90])),
    rainbow: hues.size > 5,
  }
}

function readPixel(data: Uint8ClampedArray, index: number) {
  const offset = index * 4
  const r = data[offset] / 255
  const g = data[offset + 1] / 255
  const b = data[offset + 2] / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const sat = max === 0 ? 0 : (max - min) / max
  let hue = 0
  const delta = max - min
  if (delta > 1e-5) {
    if (max === r) hue = ((g - b) / delta) % 6
    else if (max === g) hue = (b - r) / delta + 2
    else hue = (r - g) / delta + 4
    hue *= 60
    if (hue < 0) hue += 360
  }
  return { luma: 0.2126 * r + 0.7152 * g + 0.0722 * b, sat, hue, rgb: [data[offset], data[offset + 1], data[offset + 2]] }
}

function drawBitmap(bitmap: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Could not read the image')
  context.drawImage(bitmap, 0, 0, width, height)
  return { data: context.getImageData(0, 0, width, height).data, width, height }
}

function drawPreview(bitmap: ImageBitmap, width: number) {
  const height = Math.max(1, Math.round(width * bitmap.height / bitmap.width))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return ''
  context.drawImage(bitmap, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', 0.72)
}

function average(values: number[]) {
  if (!values.length) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function averageRgb(colors: number[][], fallback: number[]) {
  if (!colors.length) return rgbHex(fallback)
  const sum = colors.reduce((acc, color) => [acc[0] + color[0], acc[1] + color[1], acc[2] + color[2]], [0, 0, 0])
  return rgbHex(sum.map(channel => channel / colors.length))
}

function warm(hex: string) {
  return mixHex(hex, '#f0b060', 0.35)
}

function mixHex(a: string, b: string, t: number) {
  const from = hexRgb(a)
  const to = hexRgb(b)
  return rgbHex(from.map((channel, index) => channel + (to[index] - channel) * t))
}

function hexRgb(hex: string) {
  const value = hex.replace('#', '')
  return [0, 2, 4].map(offset => parseInt(value.slice(offset, offset + 2), 16) || 0)
}

function rgbHex(channels: number[]) {
  return `#${channels.map(channel => Math.round(clamp(channel, 0, 255)).toString(16).padStart(2, '0')).join('')}`
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
