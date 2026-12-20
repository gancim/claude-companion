import type { Mood, Species } from '../types'
import { SPECIES } from './creature'

// Pixel Gizmo for the spot beside the message box, which draws only Box and Text.
// Each pixel is a solid Box, 0.4 of a cell wide and 0.18 of a row tall: about 3 px square.
// O outline, B body, H highlight, S shade, b belly, t trim, T trim shade,
// k eye or mouth, w eye glint, c cheek, m mouth, . empty.
export const PX = 0.4
export const PY = 0.18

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

export const spriteRows = (species: Species, pose: Pose): string[] => {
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

export const SPRITE_COLS = 16 * PX
export const SPRITE_ROWS = (HEAD.pyrlet.length + BODY.length) * PY

const mix = (hex: string, toward: number, amount: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (shift: number) => {
    const v = (n >> shift) & 255
    return Math.round(v + (toward - v) * amount)
  }
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('')
}

export const palette = (species: Species): Record<string, string> => {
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

export type Run = { x: number; y: number; width: number; color: string }

// Rows split into runs of one color, so the sprite is a few dozen Boxes, not 240.
export const spriteRuns = (species: Species, pose: Pose): Run[] => {
  const colors = palette(species)
  const out: Run[] = []
  spriteRows(species, pose).forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]!
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      const color = colors[ch]
      if (color !== undefined) {
        out.push({ x, y, width: end - x, color })
      }
      x = end
    }
  })
  return out
}

export const FACE_GLYPH: Record<Mood, string> = { idle: '(o.o)', working: '(-_-)~', happy: '(^o^)*', hurt: '(x_x)' }
