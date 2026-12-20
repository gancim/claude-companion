import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Breed, Frame, Live, Pet, SkinDef, TermArt } from '../types'
import {
  CREATURE_PROMPT,
  EDITOR_URL,
  SKIN_PROMPT,
  checkBreed,
  checkSkin,
  decode,
  encodeBreed,
  encodeSkin,
  extractJson,
} from './codes'
import { SPECIES, isSpecies } from './creature'
import { SKINS, buildSkin, findSkin } from './skins'
import type { Skin } from './skins'
import { coarse, FACE_GLYPH, IMAGE_COLS, IMAGE_ROWS, PX, PY, SPRITE_COLS, SPRITE_ROWS, builtinBreed, halfBlocks, halfSize, lookFor, pixelSvg, spriteImage, spriteRuns } from './sprite'

const FRESH: Pet = { name: 'Pyrlet', species: 'pyrlet', stats: { reads: 0, edits: 0, commands: 0, other: 0 } }

const pet = atom({ plugin: 'companion', key: 'pet' } as const, FRESH, { shape: 'pet-2' })
const live = atom({ plugin: 'companion', key: 'live' } as const, { mood: 'idle', skin: 'none' } as Live, { shape: 'live-1' })
const frame = atom({ plugin: 'companion', key: 'frame' } as const, { bob: false, blink: false, hop: false } as Frame, { shape: 'frame-2' })
const breeds = atom({ plugin: 'companion', key: 'breeds' } as const, {} as Record<string, Breed>, { shape: 'breeds-1' })
const skins = atom({ plugin: 'companion', key: 'skins' } as const, [] as SkinDef[], { shape: 'skins-1' })
const term = atom({ plugin: 'companion', key: 'term' } as const, 'blocks' as TermArt, { shape: 'term-1' })

// The desktop shrinks the working line's picture to about the text's height, so it
// gets a crisp 16 x 15 sprite (one screen pixel each) and a hop of 3 of those pixels.
const HOP = 3

const KIND: Record<string, keyof Pet['stats']> = {
  Read: 'reads', Grep: 'reads', Glob: 'reads',
  Edit: 'edits', Write: 'edits', NotebookEdit: 'edits',
  Bash: 'commands',
}

let calm: Timer | undefined
let ticker: Timer | undefined
let tick = 0
// When the working indicator last said Claude is thinking.
let thinkingAt = 0

// A slow heartbeat: bob while working, blink now and then while idle.
const beat = async ($: EngineInterface) => {
  tick += 1
  const { mood } = await read($, live)
  const want: Frame = {
    bob: mood === 'working' || mood === 'happy' ? tick % 2 === 0 : false,
    blink: mood === 'idle' && tick % 9 === 0,
    hop: Date.now() - thinkingAt < 1500 && tick % 2 === 0,
  }
  const now = await read($, frame)
  if (now.bob !== want.bob || now.blink !== want.blink || now.hop !== want.hop) {
    await update($, frame, () => want)
  }
}

const setMood = async ($: EngineInterface, mood: Live['mood'], backToIdleMs?: number) => {
  await update($, live, l => ({ ...l, mood }))
  calm?.cancel()
  calm = undefined
  if (backToIdleMs !== undefined) {
    calm = $.clock.after(backToIdleMs, () => void update($, live, (l): Live => ({ ...l, mood: 'idle' })))
  }
}

const savePet = async ($: EngineInterface, fn: (p: Pet) => Pet) => {
  const next = await update($, pet, p => fn(p ?? FRESH))
  await $.store.set('pet', next)
  return next
}

const currentLook = async ($: EngineInterface) => lookFor((await read($, pet)).species, await read($, breeds))

const showStatus = async ($: EngineInterface) => {
  const p = await read($, pet)
  $.ui.status(p.name)
}

// Custom skins by exact id first, then the built-in ones.
const skinById = async ($: EngineInterface, id: string): Promise<Skin | string | undefined> => {
  const def = (await read($, skins)).find(s => s.id === id.toLowerCase())
  return def !== undefined ? buildSkin(def) : findSkin(id)
}

const applySkin = async ($: EngineInterface, id: string): Promise<string> => {
  if (id === 'none' || id === 'off' || id === 'default') {
    await $.theme.clear()
    await update($, live, l => ({ ...l, skin: 'none' }))
    await $.store.set('skin', 'none')
    return 'Skin removed: back to the stock look.'
  }
  const skin = await skinById($, id)
  if (skin === undefined) {
    const custom = (await read($, skins)).map(s => s.id)
    return `No skin called "${id}". Try: ${[...SKINS.map(s => s.id), ...custom].join(', ')}, none.`
  }
  if (typeof skin === 'string') {
    return `That skin can't be drawn: ${skin}`
  }
  let set
  try {
    set = await $.theme.set(skin.look)
  } catch (error) {
    $.ui.log(String(error))
    set = await $.theme.set(skin.plain)
  }
  await update($, live, l => ({ ...l, skin: skin.id }))
  await $.store.set('skin', skin.id)
  return set.isDrawn
    ? `Skin on: ${skin.label} (${skin.blurb}).`
    : `Skin saved: ${skin.label}. This surface draws no skins (${set.reason}); the desktop app will.`
}

const addBreed = async ($: EngineInterface, b: Breed) => {
  const all = await update($, breeds, m => ({ ...m, [b.id]: b }))
  await $.store.set('breeds', all)
  const p = await savePet($, p => ({ ...p, species: b.id }))
  await showStatus($)
  await setMood($, 'happy', 4000)
  return `${p.name} has a new look.\nShare it: /companion import ${encodeBreed(b)}`
}

const addSkin = async ($: EngineInterface, def: SkinDef) => {
  const built = buildSkin(def)
  if (typeof built === 'string') {
    return `That skin can't be drawn: ${built}`
  }
  const all = await update($, skins, list => [...list.filter(s => s.id !== def.id), def])
  await $.store.set('skins', all)
  const on = await applySkin($, def.id)
  return `${on}\nShare it: /skin import ${encodeSkin(def)}`
}

// Ask Claude for a design; one retry, telling it what was wrong.
const design = async <T,>($: EngineInterface, prompt: string, check: (raw: unknown) => T | string): Promise<T | string> => {
  let ask = prompt
  let problem = 'no reply'
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await $.model.complete({ model: 'sonnet', prompt: ask, maxTokens: 2000 })
    if (!r.isAnswered) {
      return `Claude couldn't answer (${r.reason}).`
    }
    try {
      const value = check(extractJson(r.text))
      if (typeof value !== 'string') return value
      problem = value
    } catch (error) {
      problem = String(error)
    }
    ask = `${prompt}\n\nYour last answer was rejected because ${problem}. Reply with corrected JSON only.`
  }
  return `Claude's design didn't fit: ${problem}. Try again, or use the editor: ${EDITOR_URL}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'skin',
      description: 'Change the look: /skin <name> | import <code> | create <idea> | code | none',
    })
    await $.command.register({
      name: 'companion',
      description: 'Your companion: /companion name | species | import <code> | create <idea> | code | editor',
    })

    const storedBreeds = (await $.store.get('breeds')) as Record<string, unknown> | undefined
    if (storedBreeds !== undefined) {
      const ok: Record<string, Breed> = {}
      for (const raw of Object.values(storedBreeds)) {
        const b = checkBreed(raw)
        if (typeof b !== 'string') ok[b.id] = b
      }
      await update($, breeds, () => ok)
    }
    const storedSkins = (await $.store.get('skins')) as unknown[] | undefined
    if (Array.isArray(storedSkins)) {
      const ok = storedSkins.map(checkSkin).filter((s): s is SkinDef => typeof s !== 'string')
      await update($, skins, () => ok)
    }

    const stored = (await $.store.get('pet')) as Partial<Pet> | undefined
    if (stored !== undefined && typeof stored.species === 'string') {
      // Older versions kept XP: only the name, species and counts carry over.
      await update($, pet, () => ({
        name: typeof stored.name === 'string' ? stored.name : FRESH.name,
        species: stored.species!,
        stats: { ...FRESH.stats, ...stored.stats },
      }))
    }
    await showStatus($)

    const art = await $.store.get('term')
    await update($, term, () => (art === 'image' ? 'image' : 'blocks'))

    const skin = (await $.store.get('skin')) as string | undefined
    if (skin !== undefined && skin !== 'none') {
      await applySkin($, skin)
    }
    ticker?.cancel()
    ticker = $.clock.every(450, () => void beat($))
    // Earlier versions opened a side pane; close it if one is still around.
    void Promise.resolve($.ui.close({ id: 'companion' })).catch(() => undefined)

    return next(e)
  })

  on('command.run', { command: 'skin' }, async ($, e) => {
    const [verb = '', ...rest] = e.args.trim().split(/\s+/)
    const value = rest.join(' ').trim()
    const custom = await read($, skins)

    if (verb === '') {
      const cur = (await read($, live)).skin
      const list = [...SKINS.map(s => ({ id: s.id, blurb: s.blurb })), ...custom.map(s => ({ id: s.id, blurb: `custom ${s.mode}` }))]
      return {
        text: [
          'Type one of these to put a skin on:',
          ...list.map(s => `  /skin ${s.id}${s.id === cur ? '  (on now)' : ''}  ${s.blurb}`),
          `  /skin none${cur === 'none' ? '  (on now)' : ''}  Claude Code's normal look`,
          `Make your own: /skin create <idea>, or ${EDITOR_URL}`,
        ].join('\n'),
      }
    }
    if (verb === 'import') {
      const got = decode(value)
      if (got.kind === 'error') return { text: `Couldn't import: ${got.reason}.` }
      if (got.kind === 'creature') return { text: 'That is a creature code: use /companion import.' }
      return { text: await addSkin($, got.value) }
    }
    if (verb === 'create') {
      if (value === '') return { text: 'Describe it: /skin create rainy Tokyo night' }
      $.ui.toast('Designing your skin…')
      const def = await design($, SKIN_PROMPT(value), checkSkin)
      return { text: typeof def === 'string' ? def : await addSkin($, def) }
    }
    if (verb === 'code') {
      const cur = (await read($, live)).skin
      const def = custom.find(s => s.id === cur)
      return {
        text: def !== undefined
          ? `/skin import ${encodeSkin(def)}`
          : `Built-in skins are already in everyone's mod: share "/skin ${cur}". Custom skins get a code.`,
      }
    }
    return { text: await applySkin($, verb) }
  })

  on('command.run', { command: 'companion' }, async ($, e) => {
    const [verb = '', ...rest] = e.args.trim().split(/\s+/)
    const value = rest.join(' ').trim()

    if (verb === 'name' && value !== '') {
      const p = await savePet($, p => ({ ...p, name: value.slice(0, 24) }))
      await showStatus($)
      await setMood($, 'happy', 4000)
      return { text: `Your companion is now called ${p.name}.` }
    }
    if (verb === 'species') {
      const all = await read($, breeds)
      const id = value.toLowerCase()
      if (!isSpecies(id) && all[id] === undefined) {
        return { text: `Pick one: ${[...Object.keys(SPECIES), ...Object.keys(all)].join(', ')}.` }
      }
      const before = await currentLook($)
      const p = await savePet($, p => ({ ...p, species: id, name: p.name === before.name ? lookFor(id, all).name : p.name }))
      await showStatus($)
      return { text: `${p.name} has a new look.` }
    }
    if (verb === 'import') {
      const got = decode(value)
      if (got.kind === 'error') return { text: `Couldn't import: ${got.reason}.` }
      if (got.kind === 'skin') return { text: 'That is a skin code: use /skin import.' }
      return { text: await addBreed($, got.value) }
    }
    if (verb === 'create') {
      if (value === '') return { text: 'Describe it: /companion create a frost dragon with a crystal horn' }
      $.ui.toast('Drawing your creature…')
      await setMood($, 'working')
      const b = await design($, CREATURE_PROMPT(value), checkBreed)
      if (typeof b === 'string') {
        await setMood($, 'hurt', 2500)
        return { text: b }
      }
      return { text: await addBreed($, b) }
    }
    if (verb === 'code') {
      const p = await read($, pet)
      const all = await read($, breeds)
      const b = all[p.species] ?? builtinBreed(isSpecies(p.species) ? p.species : 'pyrlet')
      return { text: `/companion import ${encodeBreed(b)}\nOpen it in the editor: ${EDITOR_URL}` }
    }
    if (verb === 'editor') {
      return { text: `Draw creatures and design skins: ${EDITOR_URL}` }
    }
    if (verb === 'terminal') {
      const want = value.toLowerCase()
      if (want !== 'image' && want !== 'blocks') {
        const now = await read($, term)
        return {
          text: `In the terminal your companion is drawn as ${now}.\n  /companion terminal image   a real picture, for iTerm2, Kitty, Ghostty or WezTerm\n  /companion terminal blocks  colored half blocks, for any terminal with full color`,
        }
      }
      await update($, term, () => want)
      await $.store.set('term', want)
      return {
        text:
          want === 'image'
            ? 'The terminal now draws your companion as a picture. If you see only a dim label, your terminal does not show images: use /companion terminal blocks.'
            : 'The terminal now draws your companion in half blocks.',
      }
    }
    if (verb === 'reset') {
      await savePet($, () => FRESH)
      await showStatus($)
      return { text: 'Companion reset.' }
    }
    const p = await read($, pet)
    const { reads, edits, commands, other } = p.stats
    return {
      text: `${p.name}. Reads ${reads} · Edits ${edits} · Commands ${commands} · Other ${other}.`,
    }
  })

  // A long share code gets pasted as a block, and then the line goes to Claude as a
  // message instead of running. Catch those lines here and import them all the same.
  const PASTED = /^\/(companion|skin)\s+import\s+(cc-[cs]1\.[A-Za-z0-9_-]+)\s*$/
  on('prompt.submit', async ($, e, next) => {
    if (e.command !== undefined || e.isMeta) return next(e)
    // A pasted block may arrive wrapped in tags (<pasted_content …>…</pasted_content …>).
    const bare = e.text.replace(/<\/?pasted[_-]?content[^>]*>/gi, '').trim()
    const hit = PASTED.exec(bare)
    if (hit === null) return next(e)
    try {
      const got = decode(hit[2]!)
      if (got.kind === 'error') return { drop: `companion: Couldn't import: ${got.reason}.` }
      const text = got.kind === 'creature' ? await addBreed($, got.value) : await addSkin($, got.value)
      // Keep the reply short: the share line is the code that was just pasted.
      return { drop: `companion: ${text.split('\n')[0]}` }
    } catch {
      return next(e)
    }
  })

  // The companion only watches: a failure of its own never touches the tool call.
  on('tool.call', async ($, e, next) => {
    await setMood($, 'working').catch(() => undefined)
    const ran = await next(e)
    try {
      const failed = ran.deny !== undefined || ran.isError === true
      await savePet($, p => {
        const kind = KIND[e.tool] ?? 'other'
        return { ...p, stats: { ...p.stats, [kind]: p.stats[kind] + 1 } }
      })
      await setMood($, failed ? 'hurt' : 'happy', 2500)
    } catch (error) {
      $.ui.log(`companion: ${String(error)}`)
    }
    return ran
  })

  // The companion sits on the top edge of the message box, like the app's own mascot.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const look = await currentLook($)
    const { mood } = await read($, live)
    const { bob, blink } = await read($, frame)
    const shown = e.props.isWorking && mood === 'idle' ? 'working' : mood

    // The terminal has whole character cells: half blocks, two pixels to a cell.
    if (e.surface === 'terminal') {
      const lift = bob
      if ((await read($, term)) === 'image') {
        if (e.props.floatRows < IMAGE_ROWS || e.props.floatColumns < IMAGE_COLS + 4) return next(e)
        const { Image } = $.ui.resolve(e)
        const p = await read($, pet)
        return (
          <Box width={0} height={0}>
            <Box position="absolute" anchor="above" bottom={0} right={2} width={IMAGE_COLS} height={IMAGE_ROWS}>
              <Image key="companion" source={spriteImage(look, { mood: shown, blink }, lift)} columns={IMAGE_COLS} rows={IMAGE_ROWS} alt={p.name} />
            </Box>
          </Box>
        )
      }
      // Every pixel when there is room; a detailed drawing shrinks to 16 x 8 when not.
      const big = halfSize(look)
      const full = e.props.floatRows >= big.rows && e.props.floatColumns >= big.columns + 4
      const size = full ? big : halfSize(look, false)
      if (e.props.floatRows < size.rows || e.props.floatColumns < size.columns + 4) return next(e)
      return (
        <Box width={0} height={0}>
          <Box position="absolute" anchor="above" bottom={0} right={2} width={size.columns} height={size.rows} flexDirection="column">
            {halfBlocks(look, { mood: shown, blink }, lift, full).map((line, y) => (
              <Box key={`row-${y}`} flexDirection="row" height={1}>
                {line.map((piece, i) => (
                  <Text key={`px-${y}-${i}`} color={piece.color} backgroundColor={piece.bg}>
                    {piece.text}
                  </Text>
                ))}
              </Box>
            ))}
          </Box>
        </Box>
      )
    }

    if (e.props.floatRows < SPRITE_ROWS + 1 || e.props.floatColumns < SPRITE_COLS + 6) {
      return next(e)
    }
    const lift = bob ? PY : 0

    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" bottom={-0.25} right={5} width={SPRITE_COLS} height={SPRITE_ROWS + PY}>
          {spriteRuns(look, { mood: shown, blink }).map(run => (
            <Box
              position="absolute"
              left={(run.x * PX) / run.detail}
              top={(run.y * PY) / run.detail + PY - lift}
              width={(run.width * PX) / run.detail}
              height={PY / run.detail}
              backgroundColor={run.color}
            />
          ))}
        </Box>
      </Box>
    )
  })

  // The working indicator becomes the companion at work.
  on('ui.render', { component: 'Spinner' }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text } = els
    const p = await read($, pet)
    const look = await currentLook($)
    const { mood } = await read($, live)
    const { blink, hop: up } = await read($, frame)
    // The same face as on the message box.
    const shown = mood
    // While Claude thinks, the companion hops on every other beat.
    const thinking = e.props.mode === 'thinking'
    if (thinking) thinkingAt = Date.now()
    const hop = thinking && up ? HOP : 0
    const doing = e.props.message ?? e.props.word
    const words = (
      <Text dimColor>
        {p.name} · {doing}
        {e.props.suffix}
      </Text>
    )

    // Surfaces that draw images get the real pixel sprite; the terminal keeps a text face.
    if (e.surface !== 'terminal' && 'Svg' in els) {
      return (
        <Box flexDirection="row" gap={1} alignItems="center">
          <els.Svg
            source={pixelSvg({ ...look, rows: pose => coarse(look.rows(pose)) }, { mood: shown, blink }, 1, HOP, hop)}
            alt={`${p.name}, ${shown}`}
            width={16}
            height={15 + HOP}
          />
          {words}
        </Box>
      )
    }
    return (
      <Box flexDirection="row" gap={1}>
        <Text color={look.main} bold>
          {FACE_GLYPH[shown]}
        </Text>
        {words}
      </Box>
    )
  })
}
