export type Species = 'pyrlet' | 'brooklet' | 'mossling'
export type Mood = 'idle' | 'working' | 'happy' | 'hurt'
export type Pet = {
  name: string
  species: Species
  xp: number
  stats: { reads: number; edits: number; commands: number; other: number }
}
export type Live = { mood: Mood; skin: string }
export type Frame = { bob: boolean; blink: boolean }

declare module 'claude-code' {
  interface PluginState {
    companion: { pet: Shaped<Pet>; live: Shaped<Live>; frame: Shaped<Frame> }
  }
}
