import type { Mood, Pet, Species } from '../types'

export const SPECIES: Record<Species, { label: string; element: string; body: string; belly: string; trim: string}> = {
  pyrlet: { label: 'Pyrlet', element: 'ember', body: '#f07a3a', belly: '#ffd08a', trim: '#ffcf3f' },
  brooklet: { label: 'Brooklet', element: 'tide', body: '#3f9be0', belly: '#bfe6ff', trim: '#7ff0ff' },
  mossling: { label: 'Mossling', element: 'leaf', body: '#5cb85c', belly: '#d9f5b0', trim: '#ff8fb8' },
}

export const isSpecies = (s: string): s is Species => s in SPECIES

export const level = (xp: number) => Math.floor(Math.sqrt(xp / 4)) + 1
export const xpFor = (lv: number) => (lv - 1) * (lv - 1) * 4
// One form for life: the species never changes shape as it levels.
export const formName = (pet: Pet) => SPECIES[pet.species].label

const EYES: Record<Mood, string> = {
  idle: '<circle cx="-14" cy="-6" r="5" fill="#1b1b1b"/><circle cx="14" cy="-6" r="5" fill="#1b1b1b"/><circle cx="-12" cy="-8" r="1.8" fill="#fff"/><circle cx="16" cy="-8" r="1.8" fill="#fff"/>',
  working: '<rect x="-20" y="-8" width="12" height="4" rx="2" fill="#1b1b1b"/><rect x="8" y="-8" width="12" height="4" rx="2" fill="#1b1b1b"/>',
  happy: '<path d="M-20 -4 Q-14 -13 -8 -4" stroke="#1b1b1b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 -4 Q14 -13 20 -4" stroke="#1b1b1b" stroke-width="3" fill="none" stroke-linecap="round"/>',
  hurt: '<path d="M-19 -11 L-9 -3 M-9 -11 L-19 -3" stroke="#1b1b1b" stroke-width="3" stroke-linecap="round"/><path d="M9 -11 L19 -3 M19 -11 L9 -3" stroke="#1b1b1b" stroke-width="3" stroke-linecap="round"/>',
}

const MOUTH: Record<Mood, string> = {
  idle: '<path d="M-6 8 Q0 13 6 8" stroke="#1b1b1b" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  working: '<path d="M-5 9 L5 9" stroke="#1b1b1b" stroke-width="2.5" stroke-linecap="round"/>',
  happy: '<path d="M-9 6 Q0 18 9 6 Z" fill="#7a2230"/>',
  hurt: '<path d="M-6 12 Q0 6 6 12" stroke="#1b1b1b" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
}

// Per-species ornament. Drawn at its first, only stage.
const ornament = (sp: Species, st: number, c: { trim: string; body: string }) => {
  if (sp === 'pyrlet') {
    const flames = ['<path d="M0 -48 Q8 -62 2 -74 Q14 -64 10 -48 Z"/>', '<path d="M-14 -44 Q-20 -60 -12 -70 Q-6 -58 -4 -46 Z"/><path d="M14 -44 Q20 -60 12 -70 Q6 -58 4 -46 Z"/>', '<path d="M-26 -36 Q-40 -52 -30 -66 Q-22 -50 -16 -42 Z"/><path d="M26 -36 Q40 -52 30 -66 Q22 -50 16 -42 Z"/>']
    return `<g fill="${c.trim}" class="flick">${flames.slice(0, st + 1).join('')}</g>`
  }
  if (sp === 'brooklet') {
    const fins = ['<path d="M0 -46 Q12 -66 4 -78 Q-6 -62 -6 -46 Z"/>', '<path d="M-44 0 Q-66 -8 -70 -24 Q-54 -18 -42 -12 Z"/><path d="M44 0 Q66 -8 70 -24 Q54 -18 42 -12 Z"/>', '<path d="M-20 44 Q-30 64 -14 70 Q-10 56 -6 46 Z"/><path d="M20 44 Q30 64 14 70 Q10 56 6 46 Z"/>']
    return `<g fill="${c.trim}" opacity="0.9">${fins.slice(0, st + 1).join('')}</g>`
  }
  const leaves = ['<path d="M0 -46 Q-2 -70 18 -78 Q16 -56 0 -46 Z"/>', '<path d="M-22 -40 L-34 -66 L-26 -64 L-36 -80 M22 -40 L34 -66 L26 -64 L36 -80" stroke="#7a5230" stroke-width="5" fill="none" stroke-linecap="round"/>', '<circle cx="-30" cy="-70" r="6"/><circle cx="32" cy="-74" r="6"/><circle cx="-38" cy="-82" r="5"/><circle cx="38" cy="-84" r="5"/>']
  return `<g fill="${c.trim === '#ff8fb8' ? '#3e8e41' : c.trim}">${leaves[0]}</g>${st >= 1 ? leaves[1] : ''}${st >= 2 ? `<g fill="${c.trim}">${leaves[2]}</g>` : ''}`
}

// Built per draw from a few short strings: cheap.
export const creatureSvg = (pet: Pet, mood: Mood) => {
  const c = SPECIES[pet.species]
  const st = 0
  const scale = 0.8
  const speed = mood === 'working' ? '0.6s' : mood === 'happy' ? '0.9s' : '3s'
  const sparkle = mood === 'happy' ? `<g fill="${c.trim}" class="spark"><path d="M-60 -50 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z"/><path d="M58 -40 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z"/></g>` : ''
  const sweat = mood === 'working' ? '<path d="M34 -30 q6 10 0 14 q-6 -4 0 -14 Z" fill="#bfe6ff"/>' : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 190" width="200" height="190">
<style>
.bob { animation: bob ${speed} ease-in-out infinite alternate; transform-origin: 0 40px; }
@keyframes bob { from { transform: translateY(0) scale(1, 1); } to { transform: translateY(-6px) scale(1.02, 0.98); } }
.flick { animation: flick 1.2s ease-in-out infinite alternate; transform-origin: 0 -46px; }
@keyframes flick { from { transform: scaleY(1); } to { transform: scaleY(1.12); } }
.spark { animation: spark 1s ease-in-out infinite alternate; }
@keyframes spark { from { opacity: 0.3; } to { opacity: 1; } }
</style>
<ellipse cx="0" cy="72" rx="${44 * scale}" ry="8" fill="#000" opacity="0.18"/>
<g class="bob"><g transform="scale(${scale})">
${ornament(pet.species, st, c)}
<ellipse cx="-24" cy="50" rx="12" ry="8" fill="${c.body}"/><ellipse cx="24" cy="50" rx="12" ry="8" fill="${c.body}"/>
<ellipse cx="0" cy="4" rx="48" ry="50" fill="${c.body}"/>
<ellipse cx="0" cy="20" rx="30" ry="28" fill="${c.belly}"/>
<ellipse cx="-26" cy="8" rx="6" ry="4" fill="#ff7a8a" opacity="0.5"/><ellipse cx="26" cy="8" rx="6" ry="4" fill="#ff7a8a" opacity="0.5"/>
${EYES[mood]}${MOUTH[mood]}${sweat}
</g></g>${sparkle}
</svg>`
}

// The terminal draws no Svg: a small face instead.
export const creatureAscii = (mood: Mood) =>
  ({ idle: '( o.o )', working: '( -_- )~', happy: '( ^o^ )*', hurt: '( x_x )' })[mood]
