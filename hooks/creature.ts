import type { Species } from '../types'

export const SPECIES: Record<Species, { label: string; body: string; belly: string; trim: string}> = {
  pyrlet: { label: 'Pyrlet', body: '#f07a3a', belly: '#ffd08a', trim: '#ffcf3f' },
  brooklet: { label: 'Brooklet', body: '#3f9be0', belly: '#bfe6ff', trim: '#7ff0ff' },
  mossling: { label: 'Mossling', body: '#5cb85c', belly: '#d9f5b0', trim: '#ff8fb8' },
}

export const isSpecies = (s: string): s is Species => Object.prototype.hasOwnProperty.call(SPECIES, s)
