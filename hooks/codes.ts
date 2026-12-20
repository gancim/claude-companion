import type { Breed, SkinDef } from '../types'
import { isSpecies } from './creature'
import { GRID_H, GRID_W, LETTERS } from './sprite'

// Share codes: one line of text that carries a creature or a skin.
// `cc-c1.` + base64url(JSON) for a creature, `cc-s1.` for a skin.
// The editor page (docs/index.html) writes and reads the same format.
export const CREATURE_PREFIX = 'cc-c1.'
export const SKIN_PREFIX = 'cc-s1.'
export const EDITOR_URL = 'https://gancim.github.io/claude-companion/editor/'

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export const toBase64Url = (text: string): string => {
  const bytes = new TextEncoder().encode(text)
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0)
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]!
    if (i + 1 < bytes.length) out += B64[(n >> 6) & 63]!
    if (i + 2 < bytes.length) out += B64[n & 63]!
  }
  return out
}

export const fromBase64Url = (code: string): string => {
  const clean = code.replace(/[^A-Za-z0-9\-_]/g, '')
  const bytes: number[] = []
  for (let i = 0; i < clean.length; i += 4) {
    const v = [0, 1, 2, 3].map(k => B64.indexOf(clean[i + k] ?? 'A'))
    const n = (v[0]! << 18) | (v[1]! << 12) | (v[2]! << 6) | v[3]!
    bytes.push((n >> 16) & 255)
    if (i + 2 < clean.length) bytes.push((n >> 8) & 255)
    if (i + 3 < clean.length) bytes.push(n & 255)
  }
  return new TextDecoder().decode(new Uint8Array(bytes))
}

const HEX = /^#[0-9a-fA-F]{6}$/
const isHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v)
const text = (v: unknown, max: number, fallback: string) =>
  typeof v === 'string' && v.trim() !== '' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : fallback

export const slug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'creature'

// Anything that is not a well-formed creature comes back as the reason.
export const checkBreed = (raw: unknown): Breed | string => {
  if (typeof raw !== 'object' || raw === null) return 'that is not a creature'
  const r = raw as Record<string, unknown>
  const name = text(r.n ?? r.name, 24, '')
  if (name === '') return 'the creature needs a name'
  const rows = r.r ?? r.rows
  // Two sizes: 16 x 15, or 32 x 30 for more detail at the same size on screen.
  const fine = Array.isArray(rows) && rows.length === GRID_H * 2
  if (!Array.isArray(rows) || (rows.length !== GRID_H && !fine)) {
    return `the drawing needs ${GRID_H} rows (or ${GRID_H * 2} for the detailed size)`
  }
  const width = fine ? GRID_W * 2 : GRID_W
  const clean: string[] = []
  for (const row of rows) {
    if (typeof row !== 'string' || row.length !== width) return `each row needs ${width} pixels`
    if ([...row].some(ch => !LETTERS.includes(ch))) return `rows use only these letters: ${LETTERS}`
    clean.push(row)
  }
  const pal = (r.p ?? r.palette) as Record<string, unknown> | undefined
  if (typeof pal !== 'object' || pal === null) return 'the creature needs its colors'
  const palette: Record<string, string> = {}
  for (const ch of LETTERS.slice(1)) {
    const c = pal[ch]
    if (c !== undefined && !isHex(c)) return `color ${ch} must look like #a1b2c3`
    if (isHex(c)) palette[ch] = c.toLowerCase()
  }
  if (palette.B === undefined) return 'the creature needs a body color (B)'
  let id = slug(name)
  if (isSpecies(id)) id = `${id}-2`
  return { id, name, palette, rows: clean }
}

export const encodeBreed = (b: Breed) =>
  CREATURE_PREFIX + toBase64Url(JSON.stringify({ n: b.name, p: b.palette, r: b.rows }))

const FONTS = ['sans', 'serif', 'mono', 'cursive'] as const

export const checkSkin = (raw: unknown): SkinDef | string => {
  if (typeof raw !== 'object' || raw === null) return 'that is not a skin'
  const r = raw as Record<string, unknown>
  const label = text(r.label, 32, '')
  if (label === '') return 'the skin needs a label'
  const roles = r.roles as Record<string, unknown> | undefined
  const gray = r.gray as Record<string, unknown> | undefined
  if (typeof roles !== 'object' || roles === null || typeof gray !== 'object' || gray === null) {
    return 'the skin needs roles and gray colors'
  }
  for (const k of ['accent', 'danger', 'success', 'warning', 'pro']) {
    if (!isHex(roles[k])) return `roles.${k} must look like #a1b2c3`
  }
  for (const k of ['s0', 's1', 's2', 's3', 'tp', 'ts', 'tm']) {
    if (!isHex(gray[k])) return `gray.${k} must look like #a1b2c3`
  }
  // Claude Code builds its gray ramp from these, so the surfaces have to get lighter
  // (or stay the same) from s0 up, in light and dark mode alike.
  const surfaces = r.mode === 'light' ? ['s0', 's1', 's2'] : ['s0', 's1', 's2', 's3']
  for (let i = 1; i < surfaces.length; i++) {
    const [a, b] = [surfaces[i - 1]!, surfaces[i]!]
    if (lightness(gray[b] as string) < lightness(gray[a] as string)) {
      return `gray.${b} must be as light as gray.${a} or lighter: surfaces get lighter from s0 up`
    }
  }
  const backdrop = Array.isArray(r.backdrop) ? r.backdrop.filter(isHex).slice(0, 4) : []
  const font = FONTS.find(f => f === r.font) ?? 'sans'
  const radius = typeof r.radius === 'number' ? Math.max(0, Math.min(32, Math.round(r.radius))) : 12
  const pick = (v: unknown, fallback: string) => (isHex(v) ? v : fallback)
  const g = gray as Record<string, string>
  return {
    id: slug(label),
    label,
    mode: r.mode === 'light' ? 'light' : 'dark',
    roles: roles as SkinDef['roles'],
    gray: g as SkinDef['gray'],
    backdrop: backdrop.length >= 2 ? backdrop : [g.s0!, g.s2!],
    font,
    radius,
    userBg: pick(r.userBg, g.s2!),
    userBorder: pick(r.userBorder, (roles as Record<string, string>).accent!),
    assistantBg: pick(r.assistantBg, g.s1!),
  }
}

export const encodeSkin = (s: SkinDef) => SKIN_PREFIX + toBase64Url(JSON.stringify(s))

export const decode = (code: string): { kind: 'creature'; value: Breed } | { kind: 'skin'; value: SkinDef } | { kind: 'error'; reason: string } => {
  const trimmed = code.trim()
  try {
    if (trimmed.startsWith(CREATURE_PREFIX)) {
      const b = checkBreed(JSON.parse(fromBase64Url(trimmed.slice(CREATURE_PREFIX.length))))
      return typeof b === 'string' ? { kind: 'error', reason: b } : { kind: 'creature', value: b }
    }
    if (trimmed.startsWith(SKIN_PREFIX)) {
      const s = checkSkin(JSON.parse(fromBase64Url(trimmed.slice(SKIN_PREFIX.length))))
      return typeof s === 'string' ? { kind: 'error', reason: s } : { kind: 'skin', value: s }
    }
  } catch {
    return { kind: 'error', reason: 'the code is cut short or mistyped' }
  }
  return { kind: 'error', reason: `a share code starts with ${CREATURE_PREFIX} or ${SKIN_PREFIX}` }
}

// What Claude is asked, so a description comes back as a creature or a skin.
export const CREATURE_PROMPT = (idea: string) => `Design a small pixel-art companion creature for a coding app, from this idea: ${idea}

Reply with JSON only, no prose, in this shape:
{"n": "<name, one word, max 16 letters>", "p": {<letter>: "<#rrggbb>"}, "r": [<15 strings of exactly 16 characters>]}

The drawing is 16 pixels wide and 15 tall. Each character is one pixel:
. empty, O outline, B body, H highlight, S shade, b belly, t trim (horns, flames, fins, ears), T trim shade, k eyes and mouth (near black), w eye glint (white), c cheek, m mouth inside.
Give a color in "p" for every letter you use except ".". Use B for most of the body.
Draw a cute, chunky creature facing forward: a dark O outline all around, two eyes made of k with a w glint on top (each eye 2 pixels tall), a small mouth, feet at the bottom rows, and something on its head in t and T that fits the idea. Keep it centered.`

export const SKIN_PROMPT = (idea: string) => `Design a color theme for a coding chat app, from this idea: ${idea}

Reply with JSON only, no prose, in this shape:
{"label": "<2-3 word name>", "mode": "dark" or "light",
 "roles": {"accent": "#rrggbb", "danger": "<a red>", "success": "<a green>", "warning": "<an amber>", "pro": "<a violet or other accent>"},
 "gray": {"s0": "<page>", "s1": "<cards>", "s2": "<panels>", "s3": "<menus>", "tp": "<main text>", "ts": "<secondary text>", "tm": "<muted text>"},
 "backdrop": ["#rrggbb", "#rrggbb"], "font": "sans" | "serif" | "mono" | "cursive", "radius": <0-32>,
 "userBg": "#rrggbb", "userBorder": "#rrggbb", "assistantBg": "#rrggbb"}

Rules: tint the grays with the theme's hue. s0 is the darkest surface and s1, s2, s3 each a little lighter, in both modes. Main text needs strong contrast on every surface (7:1 or better), muted text at least 4.5:1. Keep danger red, success green and warning amber.`

// The model may wrap its JSON in a fence or a sentence: take the outermost object.
export const extractJson = (reply: string): unknown => {
  const start = reply.indexOf('{')
  const end = reply.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('no JSON in the reply')
  return JSON.parse(reply.slice(start, end + 1))
}

// Relative luminance of a #rrggbb color, 0 for black to 1 for white.
function lightness(hex: string): number {
  const ch = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = ch.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
