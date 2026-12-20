import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Breed, Frame, Live, Pet, SkinDef } from '../types'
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
import { SPECIES, creatureAscii, creatureSvg, isSpecies } from './creature'
import { SKINS, buildSkin, findSkin } from './skins'
import type { Skin } from './skins'
import { FACE_GLYPH, PX, PY, SPRITE_COLS, SPRITE_ROWS, builtinBreed, lookFor, pixelSvg, spriteRuns } from './sprite'

const PANE = 'companion'
const FRESH: Pet = { name: 'Pyrlet', species: 'pyrlet', stats: { reads: 0, edits: 0, commands: 0, other: 0 } }

const pet = atom({ plugin: 'companion', key: 'pet' } as const, FRESH, { shape: 'pet-2' })
const live = atom({ plugin: 'companion', key: 'live' } as const, { mood: 'idle', skin: 'none' } as Live, { shape: 'live-1' })
const frame = atom({ plugin: 'companion', key: 'frame' } as const, { bob: false, blink: false } as Frame, { shape: 'frame-1' })
const breeds = atom({ plugin: 'companion', key: 'breeds' } as const, {} as Record<string, Breed>, { shape: 'breeds-1' })
const skins = atom({ plugin: 'companion', key: 'skins' } as const, [] as SkinDef[], { shape: 'skins-1' })

const KIND: Record<string, keyof Pet['stats']> = {
  Read: 'reads', Grep: 'reads', Glob: 'reads',
  Edit: 'edits', Write: 'edits', NotebookEdit: 'edits',
  Bash: 'commands',
}

let calm: Timer | undefined
let ticker: Timer | undefined
let tick = 0

// A slow heartbeat: bob while working, blink now and then while idle.
const beat = async ($: EngineInterface) => {
  tick += 1
  const { mood } = await read($, live)
  const want: Frame = {
    bob: mood === 'working' || mood === 'happy' ? tick % 2 === 0 : false,
    blink: mood === 'idle' && tick % 9 === 0,
  }
  const now = await read($, frame)
  if (now.bob !== want.bob || now.blink !== want.blink) {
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
  const look = await currentLook($)
  $.ui.status(`${look.name} "${p.name}"`)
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
  return `${p.name} is now a ${b.name} (${b.element} type).\nShare it: /companion import ${encodeBreed(b)}`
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

    const skin = (await $.store.get('skin')) as string | undefined
    if (skin !== undefined && skin !== 'none') {
      await applySkin($, skin)
    }
    ticker?.cancel()
    ticker = $.clock.every(450, () => void beat($))
    void $.ui.open({ id: PANE, title: 'Companion' })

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
        text: `Skins: ${list.map(s => `${s.id}${s.id === cur ? ' (on)' : ''}: ${s.blurb}`).join(' · ')} · none.\nMake your own: /skin create <idea>, or ${EDITOR_URL}`,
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
      return { text: `${p.name} is now a ${lookFor(id, all).name}.` }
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
    if (verb === 'reset') {
      await savePet($, () => FRESH)
      await showStatus($)
      return { text: 'Companion reset to a fresh Pyrlet.' }
    }
    await $.ui.open({ id: PANE, title: 'Companion' })
    const p = await read($, pet)
    const look = await currentLook($)
    return { text: `${p.name} the ${look.name} (${look.element} type).` }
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
    if (e.props.floatRows < SPRITE_ROWS + 1 || e.props.floatColumns < SPRITE_COLS + 6) {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)
    const look = await currentLook($)
    const { mood } = await read($, live)
    const { bob, blink } = await read($, frame)
    const shown = e.props.isWorking && mood === 'idle' ? 'working' : mood
    const lift = bob ? PY : 0

    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" bottom={-0.25} right={5} width={SPRITE_COLS} height={SPRITE_ROWS + PY}>
          {spriteRuns(look, { mood: shown, blink }).map(run => (
            <Box
              position="absolute"
              left={run.x * PX}
              top={run.y * PY + PY - lift}
              width={run.width * PX}
              height={PY}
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
    const { blink } = await read($, frame)
    const shown = mood === 'idle' ? 'working' : mood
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
            source={pixelSvg(look, { mood: shown, blink: blink && shown === 'working' }, 2)}
            alt={`${p.name}, ${shown}`}
            width={22}
            height={21}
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

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const p = await read($, pet)
    const look = await currentLook($)
    const { mood, skin } = await read($, live)
    const { blink } = await read($, frame)
    const custom = await read($, skins)
    const source = look.builtin !== undefined ? creatureSvg(look.builtin, mood) : pixelSvg(look, { mood, blink })
    const art =
      'Svg' in els ? (
        <els.Svg source={source} alt={`${p.name}, a ${look.element} creature, looking ${mood}`} width={180} isInteractive />
      ) : (
        <Text bold>{creatureAscii(mood)}</Text>
      )
    const all = [...SKINS.map(s => ({ id: s.id, label: s.label })), ...custom.map(s => ({ id: s.id, label: s.label }))]

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column" alignItems="center">
          {art}
          <Text bold>{p.name}</Text>
          <Text dimColor>
            {look.name} · {look.element} type · {mood}
          </Text>
        </Box>
        <Box flexDirection="column">
          <Text>Reads {p.stats.reads} · Edits {p.stats.edits}</Text>
          <Text>Commands {p.stats.commands} · Other {p.stats.other}</Text>
        </Box>
        <Box flexDirection="column">
          <Text dimColor>Skin</Text>
          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {all.map(s => (
              <Button key={`skin-${s.id}`} onPress={() => void applySkin($, s.id)}>
                {s.id === skin ? `[${s.label}]` : s.label}
              </Button>
            ))}
            <Button key="skin-none" onPress={() => void applySkin($, 'none')}>
              {skin === 'none' ? '[Stock]' : 'Stock'}
            </Button>
          </Box>
        </Box>
        <Text dimColor>Make your own: /companion create, /skin create, or the editor</Text>
      </Box>
    )
  })
}
