import type { Breed, Mood, Species } from '../types'
import { SPECIES, isSpecies } from './creature'

// Pixel creatures for the spot beside the message box, which draws only Box and Text.
// Each pixel is a solid Box, 0.4 of a cell wide and 0.18 of a row tall: about 3 px square.
// O outline, B body, H highlight, S shade, b belly, t trim, T trim shade,
// k eye or mouth, w eye glint, c cheek, m mouth, . empty.
export const PX = 0.4
export const PY = 0.18
export const GRID_W = 16
export const GRID_H = 15
export const LETTERS = '.OBHSbtTkwcm'

const HEAD: Record<Species, [string, string, string]> = {
  pyrlet: ['.......tt.......', '......tTt.......', '......tTTt......'],
  brooklet: ['........t.......', '.......tTt......', '......tTTTt.....'],
  mossling: ['.........tt.....', '.......ttTt.....', '......tTt.......'],
}

const BODY = [
  '....OOOttOOO....',
  '...OHHBBBBBBO...',
  '..OHBBBBBBBBSO..',
  '..OBBkwBBkwBSO..', // eyes, top
  '..OBBkkBBkkBSO..', // eyes, bottom
  '..OcBBBmmBBcSO..', // mouth
  '..OBBbbbbbbBSO..',
  '...OBbbbbbbSO...',
  '...OBBbbbbBSO...',
  '....OSSSSSSO....',
  '...OBBO..OBBO...',
  '...OOOO..OOOO...',
]

type Face = [string, string, string]
const FACES: Record<Mood | 'blink', Face> = {
  idle: ['..OBBkwBBkwBSO..', '..OBBkkBBkkBSO..', '..OcBBBmmBBcSO..'],
  blink: ['..OBBBBBBBBBSO..', '..OBkkkBBkkkSO..', '..OcBBBmmBBcSO..'],
  working: ['..OBBBBBBBBBSO..', '..OBkkkBBkkkSO..', '..OBBBBmmBBBSO..'],
  happy: ['..OBkBkBBkBkSO..', '..OBBBBBBBBBSO..', '..OcBBmmmmBcSO..'],
  hurt: ['..OBkBkBBkBkSO..', '..OBBkBBBBkBSO..', '..OBBBBmmBBBSO..'],
}

export type Pose = { mood: Mood; blink: boolean }

// The drawing of a built-in species in a pose.
export const builtinRows = (species: Species, pose: Pose): string[] => {
  const head = [...HEAD[species]]
  if (pose.mood === 'happy') {
    head[1] = 't' + head[1]!.slice(1, 15) + 't' // sparkles either side
  }
  const face = FACES[pose.blink && pose.mood === 'idle' ? 'blink' : pose.mood]
  const body = [...BODY]
  body[3] = face[0]
  body[4] = face[1]
  body[5] = face[2]
  return [...head, ...body]
}

// Any drawn creature gets moods from its own eye, cheek and mouth pixels.
const isEye = (ch: string | undefined) => ch === 'k' || ch === 'w'
export const posedRows = (rows: readonly string[], pose: Pose): string[] => {
  const grid = rows.map(r => r.split(''))
  const squint = pose.mood === 'working' || pose.mood === 'hurt' || (pose.mood === 'idle' && pose.blink)
  if (squint) {
    for (let y = 0; y < grid.length - 1; y++) {
      for (let x = 0; x < grid[y]!.length; x++) {
        if (isEye(grid[y]![x]) && isEye(grid[y + 1]![x])) {
          grid[y]![x] = 'B'
          grid[y + 1]![x] = 'k'
        }
      }
    }
  }
  if (pose.mood === 'hurt') {
    for (const row of grid) row.forEach((ch, x) => (row[x] = ch === 'c' ? 'B' : ch))
  }
  if (pose.mood === 'happy' && grid[1] !== undefined) {
    if (grid[1][0] === '.') grid[1][0] = 't'
    const last = grid[1].length - 1
    if (grid[1][last] === '.') grid[1][last] = 't'
  }
  return grid.map(r => r.join(''))
}

const mix = (hex: string, toward: number, amount: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (shift: number) => {
    const v = (n >> shift) & 255
    return Math.round(v + (toward - v) * amount)
  }
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('')
}

export const builtinPalette = (species: Species): Record<string, string> => {
  const c = SPECIES[species]
  const trim = species === 'mossling' ? '#4caf50' : c.trim
  return {
    O: mix(c.body, 0, 0.55),
    B: c.body,
    H: mix(c.body, 255, 0.4),
    S: mix(c.body, 0, 0.2),
    b: c.belly,
    t: trim,
    T: mix(trim, 0, 0.25),
    k: '#1b1b1b',
    w: '#ffffff',
    c: '#ff8a9a',
    m: '#7a2230',
  }
}

// A built-in species as a Breed, which is what the editor and share codes use.
export const builtinBreed = (species: Species): Breed => ({
  id: species,
  name: SPECIES[species].label,
  palette: builtinPalette(species),
  rows: builtinRows(species, { mood: 'idle', blink: false }),
})

export type Look = {
  name: string
  main: string
  palette: Record<string, string>
  rows: (pose: Pose) => string[]
  builtin: Species | undefined
}

export const lookFor = (species: string, breeds: Record<string, Breed>): Look => {
  const custom = breeds[species]
  if (custom !== undefined) {
    return {
      name: custom.name,
      main: custom.palette.B ?? '#888888',
      palette: custom.palette,
      rows: pose => posedRows(custom.rows, pose),
      builtin: undefined,
    }
  }
  const sp: Species = isSpecies(species) ? species : 'pyrlet'
  return {
    name: SPECIES[sp].label,
    main: SPECIES[sp].body,
    palette: builtinPalette(sp),
    rows: pose => builtinRows(sp, pose),
    builtin: sp,
  }
}

export const SPRITE_COLS = GRID_W * PX
export const SPRITE_ROWS = GRID_H * PY

// 1 for a 16 x 15 creature, 2 for a detailed 32 x 30 one: its pixels are drawn
// that many times smaller, so every creature takes the same room on screen.
export const detail = (rows: readonly string[]) => Math.max(1, Math.round((rows[0]?.length ?? GRID_W) / GRID_W))

// A detailed creature shrunk back to 16 x 15, for the terminal's half blocks:
// each 2 x 2 square keeps an eye if it has one, else its most common color.
export const coarse = (rows: readonly string[]): string[] => {
  const n = detail(rows)
  if (n === 1) return [...rows]
  const out: string[] = []
  for (let y = 0; y < GRID_H; y++) {
    let line = ''
    for (let x = 0; x < GRID_W; x++) {
      const seen: Record<string, number> = {}
      let empty = 0
      for (let dy = 0; dy < n; dy++) {
        for (let dx = 0; dx < n; dx++) {
          const ch = rows[y * n + dy]?.[x * n + dx] ?? '.'
          if (ch === '.') empty++
          else seen[ch] = (seen[ch] ?? 0) + 1
        }
      }
      const eye = seen.w !== undefined ? 'w' : seen.k !== undefined ? 'k' : undefined
      if (eye !== undefined) line += eye
      else if (empty * 2 > n * n) line += '.'
      else line += Object.entries(seen).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '.'
    }
    out.push(line)
  }
  return out
}

export type Run = { x: number; y: number; width: number; color: string; detail: number }

// Rows split into runs of one color, so the sprite is a few dozen Boxes, not 240.
export const spriteRuns = (look: Look, pose: Pose): Run[] => {
  const out: Run[] = []
  const rows = look.rows(pose)
  const n = detail(rows)
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]!
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      const color = look.palette[ch]
      if (color !== undefined && ch !== '.') {
        out.push({ x, y, width: end - x, color, detail: n })
      }
      x = end
    }
  })
  return out
}

// The terminal draws two pixels per character cell: the upper with ▀ in the text color,
// the lower in the cell's background. Runs of the same pair share one piece of text.
export type Half = { text: string; color?: string; bg?: string }
export const HALF_ROWS = Math.ceil((GRID_H + 1) / 2)

// One spare pixel row lets the creature bob by a single pixel, half a character,
// without growing: it stands on the bottom row, and lifts into the spare row on top.
const framed = (rows: string[], lift: boolean) => {
  const blank = '.'.repeat(rows[0]?.length ?? GRID_W)
  const pad = Array.from({ length: detail(rows) }, () => blank)
  return lift ? [...rows, ...pad] : [...pad, ...rows]
}

// How many character cells a look takes in the terminal: a detailed (32 x 30) drawing
// keeps every pixel at 32 x 16 when `full`, else everything is drawn at 16 x 8.
export const halfSize = (look: Look, full = true) => {
  const n = full ? detail(look.rows({ mood: 'idle', blink: false })) : 1
  return { columns: GRID_W * n, rows: Math.ceil((GRID_H + 1) * n / 2) }
}

const toRgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, '0')

// Each n x n square of a detailed drawing as one color: empty when mostly empty, the
// eye's dark or glint when it holds an eye, else the average of its colors.
const blended = (rows: readonly string[], palette: Record<string, string>, n: number) => {
  const out: (string | undefined)[][] = []
  for (let y = 0; y < GRID_H; y++) {
    const line: (string | undefined)[] = []
    for (let x = 0; x < GRID_W; x++) {
      const inks: string[] = []
      for (let dy = 0; dy < n; dy++) {
        for (let dx = 0; dx < n; dx++) {
          const ch = rows[y * n + dy]?.[x * n + dx] ?? '.'
          if (ch !== '.' && palette[ch] !== undefined) inks.push(ch)
        }
      }
      if (inks.length * 2 < n * n) { line.push(undefined); continue }
      const w = inks.filter(c => c === 'w').length
      const k = inks.filter(c => c === 'k').length
      if (w + k > 0) { line.push(palette[w > k ? 'w' : 'k']); continue }
      let [r, g, b] = [0, 0, 0]
      for (const c of inks) {
        const [cr, cg, cb] = toRgb(palette[c]!)
        r += cr; g += cg; b += cb
      }
      line.push('#' + [r, g, b].map(v => hex2(v / inks.length)).join(''))
    }
    out.push(line)
  }
  return out
}

export const halfBlocks = (look: Look, pose: Pose, lift = false, full = true): Half[][] => {
  const raw = look.rows(pose)
  const n = detail(raw)
  // Shrinking a detailed drawing blends each 2 x 2 square instead of picking one
  // letter, so fine detail turns soft rather than speckled.
  const colors = full || n === 1 ? raw.map(r => [...r].map(ch => (ch === '.' ? undefined : look.palette[ch]))) : blended(raw, look.palette, n)
  const width = colors[0]?.length ?? GRID_W
  const pad = Array.from({ length: full ? n : 1 }, () => Array.from({ length: width }, () => undefined))
  const grid: (string | undefined)[][] = lift ? [...colors, ...pad] : [...pad, ...colors]
  const at = (x: number, y: number) => grid[y]?.[x]
  const rows = grid
  const lines: Half[][] = []
  for (let y = 0; y < rows.length; y += 2) {
    const line: Half[] = []
    for (let x = 0; x < width; x++) {
      const top = at(x, y)
      const bottom = at(x, y + 1)
      const cell: Half =
        top === undefined && bottom === undefined
          ? { text: ' ' }
          : top === undefined
            ? { text: '▄', color: bottom }
            : { text: '▀', color: top, bg: bottom }
      const last = line[line.length - 1]
      if (last !== undefined && last.color === cell.color && last.bg === cell.bg && last.text[0] === cell.text) {
        last.text += cell.text
      } else {
        line.push(cell)
      }
    }
    lines.push(line)
  }
  return lines
}

// A real picture for terminals that show images: RGBA pixels, each sprite pixel drawn
// as a SCALE x SCALE square so the terminal's own scaling keeps the edges crisp.
export const IMAGE_COLS = 8
export const IMAGE_ROWS = 4
const SCALE = 8
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

const toBase64 = (bytes: Uint8Array) => {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0)
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]!
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63]! : '='
    out += i + 2 < bytes.length ? B64[n & 63]! : '='
  }
  return out
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]

const pictures = new Map<string, { rgba: string; width: number; height: number }>()

export const spriteImage = (look: Look, pose: Pose, lift = false) => {
  const rows = framed(look.rows(pose), lift)
  const key = JSON.stringify([look.palette, rows])
  const kept = pictures.get(key)
  if (kept !== undefined) return kept
  const n = detail(rows)
  const size = SCALE / n
  const width = GRID_W * SCALE
  const height = rows.length * size
  const px = new Uint8Array(width * height * 4)
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      const hex = ch === undefined || ch === '.' ? undefined : look.palette[ch]
      if (hex === undefined) continue
      const [r, g, b] = rgb(hex)
      for (let dy = 0; dy < size; dy++) {
        for (let dx = 0; dx < size; dx++) {
          const i = ((y * size + dy) * width + x * size + dx) * 4
          px[i] = r
          px[i + 1] = g
          px[i + 2] = b
          px[i + 3] = 255
        }
      }
    }
  })
  const picture = { rgba: toBase64(px), width, height }
  if (pictures.size > 64) pictures.clear()
  pictures.set(key, picture)
  return picture
}

// The same pixels as an SVG, for the pane on surfaces that draw one.
// `room` adds empty space above the creature, and `lift` raises it into that space:
// a hop that never changes the picture's size.
export const pixelSvg = (look: Look, pose: Pose, scale = 10, room = 0, lift = 0) => {
  const top = room - Math.min(lift, room)
  const rects = spriteRuns(look, pose)
    .map(r => {
      const c = scale / r.detail
      return `<rect x="${r.x * c}" y="${r.y * c + top}" width="${r.width * c}" height="${c}" fill="${r.color}"/>`
    })
    .join('')
  const w = GRID_W * scale
  const h = GRID_H * scale + room
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${rects}</svg>`
}

export const FACE_GLYPH: Record<Mood, string> = { idle: '(o.o)', working: '(-_-)~', happy: '(^o^)*', hurt: '(x_x)' }
