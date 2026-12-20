export type Species = 'pyrlet' | 'brooklet' | 'mossling'
export type Mood = 'idle' | 'working' | 'happy' | 'hurt'
export type Pet = {
  name: string
  // A built-in Species, or the id of a creature imported from a share code.
  species: string
  stats: { reads: number; edits: number; commands: number; other: number }
}
export type Live = { mood: Mood; skin: string }
export type Frame = { bob: boolean; blink: boolean; hop: boolean }
// How the terminal draws the companion beside the prompt.
export type TermArt = 'blocks' | 'image'

// A creature from the editor or from Claude: 16 x 15 pixels in palette letters.
// O outline, B body, H highlight, S shade, b belly, t trim, T trim shade,
// k eye or mouth, w eye glint, c cheek, m mouth, . empty.
export type Breed = {
  id: string
  name: string
  palette: Record<string, string>
  rows: string[]
}

// A skin from the editor or from Claude: one mode, a handful of colors and a style.
export type SkinDef = {
  id: string
  label: string
  mode: 'dark' | 'light'
  roles: { accent: string; danger: string; success: string; warning: string; pro: string }
  gray: { s0: string; s1: string; s2: string; s3: string; tp: string; ts: string; tm: string }
  backdrop: string[]
  font: 'sans' | 'serif' | 'mono' | 'cursive'
  radius: number
  userBg: string
  userBorder: string
  assistantBg: string
}

declare module 'claude-code' {
  interface PluginState {
    companion: {
      pet: Shaped<Pet>
      live: Shaped<Live>
      frame: Shaped<Frame>
      breeds: Shaped<Record<string, Breed>>
      skins: Shaped<SkinDef[]>
      term: Shaped<TermArt>
    }
  }
}
