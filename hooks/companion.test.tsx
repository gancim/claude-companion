import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { checkSkin, encodeBreed, encodeSkin } from './codes'
import { halfBlocks, halfSize, lookFor } from './sprite'

const ROWS = [
  '................',
  '......tTTt......',
  '.....tTTTTt.....',
  '....OOOOOOOO....',
  '...OBBBBBBBBO...',
  '..OBBkwBBkwBBO..',
  '..OBBkkBBkkBBO..',
  '..OBcBBmmBBcBO..',
  '..OBBbbbbbbBBO..',
  '...OBbbbbbbBO...',
  '...OBBBBBBBBO...',
  '....OOOOOOOO....',
  '....OBO..OBO....',
  '....OOO..OOO....',
  '................',
]
const FROST = { id: 'frostling', name: 'Frostling', palette: { O: '#1d3557', B: '#a8dadc', b: '#f1faee', t: '#457b9d', T: '#1d3557', k: '#111111', w: '#ffffff', c: '#ffb4c2', m: '#7a2230' }, rows: ROWS }

type Args = Parameters<TestBody>

let clock: ReturnType<typeof mock.clock>

const start = async ($: Args[0], on: Args[1]) => {
  mock.store(on)
  clock = mock.clock(on)
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('ui.status', () => ({ value: undefined }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('theme.set', () => ({ value: { isDrawn: true } }) as never)
  on('tool.call', () => ({ result: {} }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
}

test('tool calls are counted and /companion reports them, with no pane', async ($, on) => {
  let opened = 0
  on('ui.open', () => {
    opened++
    return { value: { isPlaced: true } }
  })
  await start($, on)
  for (let i = 0; i < 5; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })
  const got = await $.command.run({ command: 'companion', args: '' } as never)
  expect(got.text).toContain('Pyrlet')
  expect(got.text).toContain('Commands 5')
  expect(got.text).not.toMatch(/XP|Lv/)
  expect(opened).toBe(0)
})

test('/companion renames and /skin lists the skins', async ($, on) => {
  await start($, on)
  const named = await $.command.run({ command: 'companion', args: 'name Sparky' } as never)
  expect(named.text).toContain('Sparky')
  const list = await $.command.run({ command: 'skin', args: '' } as never)
  expect(list.text).toContain('/skin amp97')
})

test('a creature code imports, becomes the companion and draws', async ($, on) => {
  await start($, on)
  const got = await $.command.run({ command: 'companion', args: `import ${encodeBreed(FROST)}` } as never)
  expect(got.text).toContain('has a new look')
  expect(got.text).not.toContain('Frostling.')
  expect(got.text).toContain('/companion import cc-c1.')

  const who = await $.command.run({ command: 'companion', args: '' } as never)
  expect(who.text).not.toMatch(/ the /)

  const beside = await $.ui.mount({
    plugin: 'companion',
    component: 'BesidePrompt',
    surface: 'desktop',
    props: { maxColumns: 10, floatRows: 20, floatColumns: 80, isWorking: false, view: {} },
  } as never)
  expect((await beside.findAll({ type: 'Box' })).length).toBeGreaterThan(30)
  await beside.unmount()

  const term = await $.ui.mount({
    plugin: 'companion',
    component: 'BesidePrompt',
    surface: 'terminal',
    props: { maxColumns: 10, floatRows: 20, floatColumns: 80, isWorking: false, view: {} },
  } as never)
  const rows = (await term.findAll({ type: 'Box' })).filter(b => (b as { props: { height?: number } }).props.height === 1)
  expect(rows.length).toBe(8)
  expect((await term.find({ type: 'Text', text: /▀/ }))?.text).toContain('▀')
  await term.unmount()

  const switched = await $.command.run({ command: 'companion', args: 'terminal image' } as never)
  expect(switched.text).toContain('picture')
  const pic = await $.ui.mount({
    plugin: 'companion',
    component: 'BesidePrompt',
    surface: 'terminal',
    props: { maxColumns: 10, floatRows: 20, floatColumns: 80, isWorking: false, view: {} },
  } as never)
  const img = (await pic.find({ type: 'Image' })) as { props: { columns: number; rows: number; source: { rgba: string; width: number; height: number } } } | undefined
  expect(img?.props.columns).toBe(8)
  expect(img?.props.rows).toBe(4)
  expect(img?.props.source.width).toBe(128)
  expect(img?.props.source.height).toBe(128)
  expect(img?.props.source.rgba.length).toBe(Math.ceil((128 * 128 * 4) / 3) * 4)
  await pic.unmount()
  const back = await $.command.run({ command: 'companion', args: 'terminal blocks' } as never)
  expect(back.text).toContain('half blocks')
})

test('a broken code is refused with a reason', async ($, on) => {
  await start($, on)
  const got = await $.command.run({ command: 'companion', args: 'import cc-c1.nonsense' } as never)
  expect(got.text).toContain("Couldn't import")
})

test('/companion create asks Claude and keeps its creature', async ($, on) => {
  on('model.complete', () => ({ value: { isAnswered: true, text: 'Here you go:\n' + JSON.stringify({ n: 'Frostling', e: 'frost', p: FROST.palette, r: ROWS }), usage: {}, model: 'sonnet' } }) as never)
  await start($, on)
  const got = await $.command.run({ command: 'companion', args: 'create a frost dragon' } as never)
  expect(got.text).toContain('has a new look')
})

test('the working indicator shows the companion', async ($, on) => {
  await start($, on)
  await $.command.run({ command: 'companion', args: 'name Gizmo' } as never)
  const spin = await $.ui.mount({
    plugin: 'companion',
    component: 'Spinner',
    surface: 'desktop',
    props: { word: 'Working', message: null, suffix: '…', mode: 'tool-use' },
  } as never)
  expect((await spin.find({ type: 'Text', text: /Gizmo/ }))?.text).toContain('Gizmo · Working')
  expect(await spin.find({ type: 'Svg' })).toBeDefined()
  await spin.unmount()
  const term = await $.ui.mount({
    plugin: 'companion',
    component: 'Spinner',
    surface: 'terminal',
    props: { word: 'Working', message: null, suffix: '…', mode: 'tool-use' },
  } as never)
  expect(await term.find({ type: 'Text', text: /^\(.+\)/ })).toBeDefined()
  await term.unmount()
})

test('a skin code imports and goes on', async ($, on) => {
  await start($, on)
  const def = {
    label: 'Sunset Arcade', mode: 'dark',
    roles: { accent: '#ff6ec7', danger: '#ff4d4d', success: '#5ce1a5', warning: '#ffb347', pro: '#a78bfa' },
    gray: { s0: '#1a1025', s1: '#22152f', s2: '#2a1a3a', s3: '#301e42', tp: '#fdeaff', ts: '#dcc4e6', tm: '#c4a8d4' },
    backdrop: ['#2a1a3a', '#1a1025'], font: 'mono', radius: 6,
  }
  const got = await $.command.run({ command: 'skin', args: `import ${encodeSkin(checkSkin(def) as never)}` } as never)
  expect(got.text).toContain('Skin on: Sunset Arcade')
  expect(got.text).toContain('/skin import cc-s1.')
})

test('a detailed 32 x 30 creature imports and draws every pixel', async ($, on) => {
  await start($, on)
  const big = ROWS.flatMap(r => {
    const wide = [...r].map(ch => ch + ch).join('')
    return [wide, wide]
  })
  const got = await $.command.run({ command: 'companion', args: `import ${encodeBreed({ ...FROST, name: 'Frostbig', rows: big })}` } as never)
  expect(got.text).toContain('has a new look')

  const beside = await $.ui.mount({
    plugin: 'companion',
    component: 'BesidePrompt',
    surface: 'desktop',
    props: { maxColumns: 10, floatRows: 20, floatColumns: 80, isWorking: false, view: {} },
  } as never)
  const boxes = (await beside.findAll({ type: 'Box' })) as { props: { width?: number; position?: string } }[]
  const frame = boxes.find(b => b.props.position === 'absolute' && b.props.width === 6.4)
  expect(frame).toBeDefined()
  const pixels = boxes.filter(b => typeof b.props.width === 'number' && b.props.width > 0 && b.props.width < 6.4)
  expect(Math.abs(Math.min(...pixels.map(b => b.props.width!)) - 0.2) < 1e-9).toBe(true)
  await beside.unmount()

  const term = await $.ui.mount({
    plugin: 'companion',
    component: 'BesidePrompt',
    surface: 'terminal',
    props: { maxColumns: 10, floatRows: 20, floatColumns: 80, isWorking: false, view: {} },
  } as never)
  const rows = (await term.findAll({ type: 'Box' })).filter(b => (b as { props: { height?: number } }).props.height === 1)
  expect(rows.length).toBe(16)
  await term.unmount()

  // With too little room it shrinks to 16 x 8 instead of disappearing.
  const tight = await $.ui.mount({
    plugin: 'companion',
    component: 'BesidePrompt',
    surface: 'terminal',
    props: { maxColumns: 10, floatRows: 10, floatColumns: 80, isWorking: false, view: {} },
  } as never)
  const few = (await tight.findAll({ type: 'Box' })).filter(b => (b as { props: { height?: number } }).props.height === 1)
  expect(few.length).toBe(8)
  await tight.unmount()
})

test('a pasted import line is caught and imported, not sent to Claude', async ($, on) => {
  await start($, on)
  const got = await $.prompt.submit({ text: `/companion import ${encodeBreed(FROST)}` } as never)
  expect((got as { drop?: string }).drop).toContain('has a new look')
  const who = await $.command.run({ command: 'companion', args: '' } as never)
  expect(who.text).toContain('Reads')
  const wrapped = await $.prompt.submit({ text: `<pasted_content id="ab12">\n/companion import ${encodeBreed(FROST)}\n</pasted_content id="ab12">` } as never)
  expect((wrapped as { drop?: string }).drop).toContain('has a new look')
  const plain = await $.prompt.submit({ text: 'please import this later' } as never)
  expect((plain as { drop?: string }).drop).toBeUndefined()
})

test('the companion hops in the working indicator while Claude thinks', async ($, on) => {
  await start($, on)
  const svgTop = async (mode: string) => {
    const spin = await $.ui.mount({
      plugin: 'companion',
      component: 'Spinner',
      surface: 'desktop',
      props: { word: 'Thinking', message: null, suffix: '…', mode },
    } as never)
    const svg = (await spin.find({ type: 'Svg' })) as { props: { source: string; height: number } } | undefined
    await spin.unmount()
    return { height: svg?.props.height, source: svg?.props.source ?? '' }
  }
  const thinking = await svgTop('thinking')
  expect(thinking.height).toBe(18)
  expect(thinking.source).toContain('viewBox="0 0 16 18"')
  // Over a few beats the creature is drawn at two heights: it hops.
  const firstY = (src: string) => /<rect[^>]* y="([0-9.]+)"/.exec(src)?.[1] ?? ''
  const seen = new Set<string>()
  for (let i = 0; i < 5; i++) {
    seen.add(firstY((await svgTop('thinking')).source))
    await clock.advance(450)
  }
  expect(seen.size).toBe(2)
  const still = await svgTop('tool-use')
  expect(still.height).toBe(18)
})

test('a skin whose surfaces get darker from s0 up is refused', () => {
  const base = { id: 'x', label: 'X', mode: 'light', roles: { accent: '#8a5a30', danger: '#c8423c', success: '#3c8f52', warning: '#b97f12', pro: '#8a68c0' }, gray: { s0: '#ffffff', s1: '#fbf9f6', s2: '#f5f1ec', s3: '#ebe4dc', tp: '#2a1d14', ts: '#594536', tm: '#7d6a59' } }
  expect(typeof checkSkin(base)).toBe('string')
  const fixed = { ...base, gray: { ...base.gray, s0: '#f5f0ea', s1: '#fbf8f4', s2: '#ffffff' } }
  expect(typeof checkSkin(fixed)).toBe('object')
})

test('a detailed drawing keeps every pixel in the terminal, or shrinks when asked', () => {
  const fine = ROWS.flatMap(r => { const w = r.replace(/./g, c => c + c); return [w, w] })
  const look = lookFor('frostling', { frostling: { ...FROST, rows: fine } })
  const pose = { mood: 'idle', blink: false } as const
  expect(halfSize(look)).toEqual({ columns: 32, rows: 16 })
  const big = halfBlocks(look, pose)
  expect(big.length).toBe(16)
  expect(big.every(line => line.reduce((n, p) => n + p.text.length, 0) === 32)).toBe(true)
  const small = halfBlocks(look, pose, false, false)
  expect(small.length).toBe(8)
  expect(halfSize(look, false)).toEqual({ columns: 16, rows: 8 })
})

test('shrinking a detailed drawing blends each 2 x 2 square', () => {
  const rows = Array.from({ length: 30 }, (_, y) => (y < 2 ? 'OB' + '.'.repeat(30) : y < 4 ? 'BO' + '.'.repeat(30) : '.'.repeat(32)))
  const look = lookFor('mix', { mix: { id: 'mix', name: 'Mix', palette: { O: '#000000', B: '#ffffff' }, rows } })
  // lifted, so the drawing starts on the first line: one square above the other
  const [line] = halfBlocks(look, { mood: 'idle', blink: false }, true, false)
  expect(line![0]).toEqual({ text: '▀', color: '#808080', bg: '#808080' })
})
