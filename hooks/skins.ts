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

// Bubblegum's scene: candy hills, clouds, bubbles, hearts and sparkles at the edges.
// The page is the skin's own surface color, so the scene follows light and dark.
const gumScene: ThemeSetArgs['backdrop'] = {
  vector: {
    viewBox: [256, 160],
    paths: [
    { d: 'M0 0H256V160H0Z', color: 'surface-0' },
    { d: 'M0 140Q40 124 84 136T170 134T256 128V160H0Z', color: '#f7a8c933' },
    { d: 'M0 150Q36 140 76 148T150 146T214 150T256 144V160H0Z', color: '#e889b540' },
    { d: 'M13.999999999999998 20.4a8.4 8.4 0 1 0 16.8 0a8.4 8.4 0 1 0 -16.8 0Z', color: '#ffffff55' },
    { d: 'M6.800000000000001 24a7.199999999999999 7.199999999999999 0 1 0 14.399999999999999 0a7.199999999999999 7.199999999999999 0 1 0 -14.399999999999999 0Z', color: '#ffffff55' },
    { d: 'M24.8 24a7.199999999999999 7.199999999999999 0 1 0 14.399999999999999 0a7.199999999999999 7.199999999999999 0 1 0 -14.399999999999999 0Z', color: '#ffffff55' },
    { d: 'M42.0 11.6a5.6000000000000005 5.6000000000000005 0 1 0 11.200000000000001 0a5.6000000000000005 5.6000000000000005 0 1 0 -11.200000000000001 0Z', color: '#ffffff55' },
    { d: 'M37.2 14a4.800000000000001 4.800000000000001 0 1 0 9.600000000000001 0a4.800000000000001 4.800000000000001 0 1 0 -9.600000000000001 0Z', color: '#ffffff55' },
    { d: 'M49.2 14a4.800000000000001 4.800000000000001 0 1 0 9.600000000000001 0a4.800000000000001 4.800000000000001 0 1 0 -9.600000000000001 0Z', color: '#ffffff55' },
    { d: 'M196.0 16.7a7.700000000000001 7.700000000000001 0 1 0 15.400000000000002 0a7.700000000000001 7.700000000000001 0 1 0 -15.400000000000002 0Z', color: '#ffffff55' },
    { d: 'M189.4 20a6.6000000000000005 6.6000000000000005 0 1 0 13.200000000000001 0a6.6000000000000005 6.6000000000000005 0 1 0 -13.200000000000001 0Z', color: '#ffffff55' },
    { d: 'M205.9 20a6.6000000000000005 6.6000000000000005 0 1 0 13.200000000000001 0a6.6000000000000005 6.6000000000000005 0 1 0 -13.200000000000001 0Z', color: '#ffffff55' },
    { d: 'M226.0 31.6a5.6000000000000005 5.6000000000000005 0 1 0 11.200000000000001 0a5.6000000000000005 5.6000000000000005 0 1 0 -11.200000000000001 0Z', color: '#ffffff55' },
    { d: 'M221.2 34a4.800000000000001 4.800000000000001 0 1 0 9.600000000000001 0a4.800000000000001 4.800000000000001 0 1 0 -9.600000000000001 0Z', color: '#ffffff55' },
    { d: 'M233.2 34a4.800000000000001 4.800000000000001 0 1 0 9.600000000000001 0a4.800000000000001 4.800000000000001 0 1 0 -9.600000000000001 0Z', color: '#ffffff55' },
    { d: 'M14 110a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M16.4 107.9a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0 -3.0 0Z', color: '#ffffffaa' },
    { d: 'M30.5 88a3.5 3.5 0 1 0 7.0 0a3.5 3.5 0 1 0 -7.0 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M31.9 86.775a0.875 0.875 0 1 0 1.75 0a0.875 0.875 0 1 0 -1.75 0Z', color: '#ffffffaa' },
    { d: 'M11.5 70a4.5 4.5 0 1 0 9.0 0a4.5 4.5 0 1 0 -9.0 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M13.3 68.425a1.125 1.125 0 1 0 2.25 0a1.125 1.125 0 1 0 -2.25 0Z', color: '#ffffffaa' },
    { d: 'M27.5 52a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M28.5 51.125a0.625 0.625 0 1 0 1.25 0a0.625 0.625 0 1 0 -1.25 0Z', color: '#ffffffaa' },
    { d: 'M235 118a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M237.0 116.25a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0Z', color: '#ffffffaa' },
    { d: 'M223 96a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M224.2 94.95a0.75 0.75 0 1 0 1.5 0a0.75 0.75 0 1 0 -1.5 0Z', color: '#ffffffaa' },
    { d: 'M240 78a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M241.6 76.6a1.0 1.0 0 1 0 2.0 0a1.0 1.0 0 1 0 -2.0 0Z', color: '#ffffffaa' },
    { d: 'M227.5 60a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M228.5 59.125a0.625 0.625 0 1 0 1.25 0a0.625 0.625 0 1 0 -1.25 0Z', color: '#ffffffaa' },
    { d: 'M243 44a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z', color: '#e889b599', strokeWidth: 1.2 },
    { d: 'M244.2 42.95a0.75 0.75 0 1 0 1.5 0a0.75 0.75 0 1 0 -1.5 0Z', color: '#ffffffaa' },
    { d: 'M52 103.6C44.8 97.6 48.4 91.6 52 95.8C55.6 91.6 59.2 97.6 52 103.6Z', color: '#e05a9a66' },
    { d: 'M208 77.0C202.0 72.0 205.0 67.0 208 70.5C211.0 67.0 214.0 72.0 208 77.0Z', color: '#e05a9a66' },
    { d: 'M64 42.4C59.2 38.4 61.6 34.4 64 37.2C66.4 34.4 68.8 38.4 64 42.4Z', color: '#c86bd955' },
    { d: 'M186 114.7C180.6 110.2 183.3 105.7 186 108.85C188.7 105.7 191.4 110.2 186 114.7Z', color: '#c86bd955' },
    { d: 'M80 18.0Q80.6 21.4 84.0 22Q80.6 22.6 80 26.0Q79.4 22.6 76.0 22Q79.4 21.4 80 18.0Z', color: '#f4b8d0aa' },
    { d: 'M176 44.8Q176.48 47.52 179.2 48Q176.48 48.48 176 51.2Q175.52 48.48 172.8 48Q175.52 47.52 176 44.8Z', color: '#c9a7f0aa' },
    { d: 'M46 124.4Q46.54 127.46 49.6 128Q46.54 128.54 46 131.6Q45.46 128.54 42.4 128Q45.46 127.46 46 124.4Z', color: '#f4b8d0aa' },
    { d: 'M214 134.0Q214.6 137.4 218.0 138Q214.6 138.6 214 142.0Q213.4 138.6 210.0 138Q213.4 137.4 214 134.0Z', color: '#c9a7f0aa' },
    { d: 'M118 9.6Q118.36 11.64 120.4 12Q118.36 12.36 118 14.4Q117.64 12.36 115.6 12Q117.64 11.64 118 9.6Z', color: '#f4b8d088' },
    ],
  },
}

// Deep Sea's scene: water darkening with depth, light rays from the surface,
// seaweed and bubbles at the edges, a few far-off fish. The middle stays calm.
const seaScene: ThemeSetArgs['backdrop'] = {
  vector: {
    viewBox: [256, 160],
    paths: [
    { d: 'M0 0H256V160H0Z', color: '#060d15' },
    { d: 'M0 0H256V110H0Z', color: '#0a1724' },
    { d: 'M0 0H256V70H0Z', color: '#0e2032' },
    { d: 'M0 0H256V35H0Z', color: '#12293f' },
    { d: 'M40 0L62 0L90 120L40 120Z', color: '#2ec4d612' },
    { d: 'M118 0L132 0L170 120L120 120Z', color: '#2ec4d612' },
    { d: 'M190 0L206 0L250 120L205 120Z', color: '#2ec4d612' },
    { d: 'M0 3Q16 0 32 3T64 3T96 3T128 3T160 3T192 3T224 3T256 3', color: '#2ec4d640', strokeWidth: 1 },
    { d: 'M0 138Q30 128 64 136T128 134T192 138T256 132V160H0Z', color: '#0b1c2b' },
    { d: 'M0 148Q20 140 44 146T96 147T150 144T206 149T256 143V160H0Z', color: '#081521' },
    { d: 'M14 160Q18 146 30 148Q40 140 48 150L52 160Z', color: '#0d2436' },
    { d: 'M206 160Q212 144 226 146Q238 140 244 152L248 160Z', color: '#0d2436' },
    { d: 'M10.0 156.0 L12.2 150.0 L13.0 144.0 L11.9 138.0 L9.6 132.0 L7.5 126.0 L7.1 120.0 L8.4 114.0', color: '#1f6f6a', strokeWidth: 2.5 },
    { d: 'M21.0 156.0 L19.5 150.0 L16.4 144.0 L15.0 138.0 L17.0 132.0 L20.1 126.0', color: '#2a8a7f', strokeWidth: 2.5 },
    { d: 'M26.4 156.0 L24.3 150.0 L23.1 144.0 L23.3 138.0 L24.9 132.0 L27.0 126.0 L28.6 120.0 L28.9 114.0 L27.8 108.0', color: '#1a5e5a', strokeWidth: 2.5 },
    { d: 'M37.9 156.0 L38.7 150.0 L35.3 144.0 L33.0 138.0 L35.4 132.0', color: '#2a8a7f', strokeWidth: 2.5 },
    { d: 'M224.7 156.0 L222.6 150.0 L220.0 144.0 L219.0 138.0 L220.5 132.0 L223.2 126.0 L224.9 120.0', color: '#1f6f6a', strokeWidth: 2.5 },
    { d: 'M232.9 156.0 L234.5 150.0 L235.0 144.0 L234.2 138.0 L232.4 132.0 L230.5 126.0 L229.2 120.0 L229.1 114.0 L230.3 108.0 L232.2 102.0', color: '#1a5e5a', strokeWidth: 2.5 },
    { d: 'M243.7 156.0 L243.3 150.0 L240.1 144.0 L238.0 138.0 L239.6 132.0 L242.9 126.0', color: '#2a8a7f', strokeWidth: 2.5 },
    { d: 'M250.8 156.0 L248.4 150.0 L246.4 144.0 L246.2 138.0 L248.0 132.0 L250.4 126.0 L251.9 120.0 L251.4 114.0', color: '#1f6f6a', strokeWidth: 2.5 },
    { d: 'M27.8 90a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M32.6 76a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M26.2 62a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M31.9 47a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M29.4 34a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M224.2 98a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M220.8 84a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M225.9 70a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0 -4.2 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M222.7 54a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M228 40a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M223.4 26a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z', color: '#7fe3ee80', strokeWidth: 1 },
    { d: 'M52 58q4.0 -3.0 9.0 0q-5.0 3.0 -9.0 0ZM61.0 58l3.0 -2.4v4.8Z', color: '#2ec4d655' },
    { d: 'M66 64q2.8 -2.0999999999999996 6.3 0q-3.5 2.0999999999999996 -6.3 0ZM72.3 64l2.0999999999999996 -1.68v3.36Z', color: '#2ec4d644' },
    { d: 'M196 46q-3.6 -2.7 -8.1 0q4.5 2.7 8.1 0ZM187.9 46l-2.7 -2.16v4.32Z', color: '#2ec4d655' },
    { d: 'M182 52q-2.4 -1.7999999999999998 -5.3999999999999995 0q3.0 1.7999999999999998 5.3999999999999995 0ZM176.6 52l-1.7999999999999998 -1.44v2.88Z', color: '#2ec4d644' },
    ],
  },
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
      backdrop: gumScene,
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
      backdrop: seaScene,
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
