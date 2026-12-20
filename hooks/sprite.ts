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
      for (let x = 0; x < GRID_W; x++) {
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
    if (grid[1][GRID_W - 1] === '.') grid[1][GRID_W - 1] = 't'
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

export type Run = { x: number; y: number; width: number; color: string }

// Rows split into runs of one color, so the sprite is a few dozen Boxes, not 240.
export const spriteRuns = (look: Look, pose: Pose): Run[] => {
  const out: Run[] = []
  look.rows(pose).forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]!
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      const color = look.palette[ch]
      if (color !== undefined && ch !== '.') {
        out.push({ x, y, width: end - x, color })
      }
      x = end
    }
  })
  return out
}

// The terminal draws two pixels per character cell: the upper with ▀ in the text color,
// the lower in the cell's background. Runs of the same pair share one piece of text.
export type Half = { text: string; color?: string; bg?: string }
export const HALF_ROWS = Math.ceil(GRID_H / 2)

export const halfBlocks = (look: Look, pose: Pose): Half[][] => {
  const rows = look.rows(pose)
  const at = (x: number, y: number) => {
    const ch = rows[y]?.[x]
    return ch === undefined || ch === '.' ? undefined : look.palette[ch]
  }
  const lines: Half[][] = []
  for (let y = 0; y < GRID_H; y += 2) {
    const line: Half[] = []
    for (let x = 0; x < GRID_W; x++) {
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

// The same pixels as an SVG, for the pane on surfaces that draw one.
export const pixelSvg = (look: Look, pose: Pose, scale = 10) => {
  const rects = spriteRuns(look, pose)
    .map(r => `<rect x="${r.x * scale}" y="${r.y * scale}" width="${r.width * scale}" height="${scale}" fill="${r.color}"/>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID_W * scale} ${GRID_H * scale}" width="${GRID_W * scale}" height="${GRID_H * scale}" shape-rendering="crispEdges">${rects}</svg>`
}

export const FACE_GLYPH: Record<Mood, string> = { idle: '(o.o)', working: '(-_-)~', happy: '(^o^)*', hurt: '(x_x)' }
