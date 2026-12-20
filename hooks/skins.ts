import type { ThemeColor, ThemeSetArgs } from 'claude-code'

import type { SkinDef } from '../types'

import { makeColors } from './make-colors.js'

export type Skin = { id: string; label: string; blurb: string; look: ThemeSetArgs; plain: ThemeSetArgs; problems: string[] }

// Amp '97: a late-90s media-player look. Charcoal chrome, LCD green readout, mono type.
const amp = makeColors({
  label: "Amp '97",
  only: 'dark',
  roles: { accent: '#3ddc5a', danger: '#e2553f', success: '#9be564', warning: '#e8c547', pro: '#c58cf2' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#16181d',
        'surface-1': '#1d2027',
        'surface-2': '#242832',
        'surface-3': '#2a2e39',
        'text-primary': '#d8f5d8',
        'text-secondary': '#a9cfae',
        'text-muted': '#8aa992',
      },
    },
  },
})

// Bubblegum: soft candy pinks by day, neon arcade by night.
const gum = makeColors({
  label: 'Bubblegum',
  roles: { accent: '#d6337f', danger: '#c62f3a', success: '#2f8f5b', warning: '#b7791f', pro: '#7c4dcc' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#fbe9f1',
        'surface-1': '#fdf0f6',
        'surface-2': '#fff7fb',
        'text-primary': '#3a1a2b',
        'text-secondary': '#5e3550',
        'text-muted': '#7a4f69',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1e1220',
        'surface-1': '#271829',
        'surface-2': '#301e33',
        'surface-3': '#36223a',
        'text-primary': '#fbe3f0',
        'text-secondary': '#dcbcd0',
        'text-muted': '#b997ad',
      },
    },
  },
})

// Deep Sea: midnight navy and bioluminescent teal.
const sea = makeColors({
  label: 'Deep Sea',
  only: 'dark',
  roles: { accent: '#2ec4d6', danger: '#ef6461', success: '#5fd39a', warning: '#f2b84b', pro: '#9d8cf0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b1622',
        'surface-1': '#10202f',
        'surface-2': '#15293b',
        'surface-3': '#1a3045',
        'text-primary': '#e2f4f8',
        'text-secondary': '#b3d3dc',
        'text-muted': '#8fb2bd',
      },
    },
  },
})

const ampPlain: ThemeSetArgs = {
  colors: amp.theme,
  overrideColorScheme: 'dark',
  backdrop: { gradient: { stops: ['#101216', '#1d2129', '#101216'], angle: 180 } },
}

const gumPlain: ThemeSetArgs = {
  colors: gum.theme,
  backdrop: { gradient: { stops: ['surface-0', 'surface-2'], shape: 'radial' } },
}

const seaPlain: ThemeSetArgs = {
  colors: sea.theme,
  overrideColorScheme: 'dark',
  backdrop: { gradient: { stops: ['#123047', '#0b1622', '#060d15'], angle: 180 } },
}

export const SKINS: Skin[] = [
  {
    id: 'amp97',
    label: "Amp '97",
    blurb: 'charcoal chrome, LCD green, mono type',
    problems: amp.problems,
    plain: ampPlain,
    look: {
      ...ampPlain,
      style: {
        Text: { fontFamily: ['mono'], fontSize: 14, lineHeight: 21 },
        Heading: { fontFamily: ['mono'], color: '#3ddc5a' },
        UserMessage: { backgroundColor: '#0c1a10', borderColor: '#3ddc5a', borderWidth: 1, radius: 2, color: '#b9ffb9', padding: 12 },
        AssistantMessage: { backgroundColor: '#1d2027', borderColor: '#3a3f4b', borderWidth: 1, radius: 2, padding: 12 },
        ToolUse: { color: '#9be564', fontFamily: ['mono'], backgroundColor: '#0f1311', radius: 2, paddingX: 8 },
      },
    },
  },
  {
    id: 'bubblegum',
    label: 'Bubblegum',
    blurb: 'candy pinks, round bubbles',
    problems: gum.problems,
    plain: gumPlain,
    look: {
      ...gumPlain,
      style: {
        Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 23 },
        UserMessage: { backgroundColor: 'surface-1', borderColor: '#e889b5', borderWidth: 2, radius: 22, padding: 14 },
        AssistantMessage: { backgroundColor: 'surface-2', radius: 22, padding: 14, shadow: { y: 2, blur: 10, color: '#d6337f22' } },
        ToolUse: { radius: 12, paddingX: 10, backgroundColor: 'surface-1' },
      },
    },
  },
  {
    id: 'deepsea',
    label: 'Deep Sea',
    blurb: 'midnight navy, glowing teal',
    problems: sea.problems,
    plain: seaPlain,
    look: {
      ...seaPlain,
      style: {
        Text: { fontFamily: ['serif'], fontSize: 15, lineHeight: 24 },
        UserMessage: { backgroundColor: '#14304a', borderColor: '#2ec4d6', borderWidth: 1, radius: 14, padding: 14 },
        AssistantMessage: { backgroundColor: '#10202f', radius: 14, padding: 14, shadow: { y: 0, blur: 14, color: '#2ec4d633' } },
        ToolUse: { color: '#9fe7ef', backgroundColor: '#0e1c2a', radius: 8, paddingX: 8 },
      },
    },
  },
]

export const findSkin = (id: string) => SKINS.find(s => s.id === id.toLowerCase().replace(/[^a-z0-9]/g, ''))

// A skin from a share code or from Claude, built the same way as the ones above.
export const buildSkin = (def: SkinDef): Skin | string => {
  const hex = (v: string) => v as `#${string}` & ThemeColor
  const g = def.gray
  const anchors: Record<string, string> = {
    'surface-0': g.s0,
    'surface-1': g.s1,
    'surface-2': g.s2,
    'text-primary': g.tp,
    'text-secondary': g.ts,
    'text-muted': g.tm,
  }
  if (def.mode === 'dark') anchors['surface-3'] = g.s3
  let made
  try {
    made = makeColors({
      label: def.label,
      only: def.mode,
      roles: def.roles,
      [def.mode]: { gray: { anchors } },
    } as Parameters<typeof makeColors>[0])
  } catch (error) {
    return String(error).replace(/^Error:\s*/, '')
  }
  const blocked = made.problems.find(line => line.startsWith("Desktop won't paint"))
  if (blocked !== undefined) return blocked
  const plain: ThemeSetArgs = {
    colors: made.theme,
    overrideColorScheme: def.mode,
    backdrop: { gradient: { stops: def.backdrop.map(hex), angle: 180 } },
  }
  return {
    id: def.id,
    label: def.label,
    blurb: `custom ${def.mode} skin`,
    problems: made.problems,
    plain,
    look: {
      ...plain,
      style: {
        Text: { fontFamily: [def.font], fontSize: 15, lineHeight: 23 },
        UserMessage: { backgroundColor: hex(def.userBg), borderColor: hex(def.userBorder), borderWidth: 1, radius: def.radius, padding: 14 },
        AssistantMessage: { backgroundColor: hex(def.assistantBg), radius: def.radius, padding: 14 },
        ToolUse: { backgroundColor: hex(def.assistantBg), radius: Math.min(def.radius, 12), paddingX: 8 },
      },
    },
  }
}
