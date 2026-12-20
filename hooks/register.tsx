import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Frame, Live, Pet, Species } from '../types'
import { SPECIES, creatureAscii, creatureSvg, formName, isSpecies, level, xpFor } from './creature'
import { SKINS, findSkin } from './skins'
import { FACE_GLYPH, PX, PY, SPRITE_COLS, SPRITE_ROWS, spriteRuns } from './sprite'

const PANE = 'companion'
const FRESH: Pet = { name: 'Pyrlet', species: 'pyrlet', xp: 0, stats: { reads: 0, edits: 0, commands: 0, other: 0 } }

const pet = atom({ plugin: 'companion', key: 'pet' } as const, FRESH, { shape: 'pet-1' })
const live = atom({ plugin: 'companion', key: 'live' } as const, { mood: 'idle', skin: 'none' } as Live, { shape: 'live-1' })

const KIND: Record<string, keyof Pet['stats']> = {
  Read: 'reads', Grep: 'reads', Glob: 'reads',
  Edit: 'edits', Write: 'edits', NotebookEdit: 'edits',
  Bash: 'commands',
}

let calm: Timer | undefined
let ticker: Timer | undefined
let tick = 0
const frame = atom({ plugin: 'companion', key: 'frame' } as const, { bob: false, blink: false } as Frame, { shape: 'frame-1' })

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
  if (calm !== undefined) {
    calm.cancel()
    calm = undefined
  }
  if (backToIdleMs !== undefined) {
    calm = $.clock.after(backToIdleMs, () => void update($, live, (l): Live => ({ ...l, mood: 'idle' })))
  }
}

const savePet = async ($: EngineInterface, fn: (p: Pet) => Pet) => {
  const next = await update($, pet, p => fn(p ?? FRESH))
  await $.store.set('pet', next)
  return next
}

const showStatus = ($: EngineInterface, p: Pet) =>
  $.ui.status(`${formName(p)} "${p.name}" Lv${level(p.xp)}`)

const applySkin = async ($: EngineInterface, id: string): Promise<string> => {
  if (id === 'none' || id === 'off' || id === 'default') {
    await $.theme.clear()
    await update($, live, l => ({ ...l, skin: 'none' }))
    await $.store.set('skin', 'none')
    return 'Skin removed: back to the stock look.'
  }
  const skin = findSkin(id)
  if (skin === undefined) {
    return `No skin called "${id}". Try: ${SKINS.map(s => s.id).join(', ')}, none.`
  }
  const blocked = skin.problems.find(line => line.startsWith("Desktop won't paint"))
  if (blocked !== undefined) {
    $.ui.log(blocked)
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

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'skin', description: 'Change the look: /skin amp97 | bubblegum | deepsea | none' })
    await $.command.register({
      name: 'companion',
      description: 'Your companion: /companion, /companion name <name>, /companion species pyrlet|brooklet|mossling',
    })

    const stored = (await $.store.get('pet')) as Pet | undefined
    if (stored !== undefined && isSpecies(stored.species)) {
      await update($, pet, () => ({ ...FRESH, ...stored, stats: { ...FRESH.stats, ...stored.stats } }))
    }
    showStatus($, await read($, pet))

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
    const arg = e.args.trim()
    if (arg === '') {
      const cur = (await read($, live)).skin
      return { text: `Skins: ${SKINS.map(s => `${s.id}${s.id === cur ? ' (on)' : ''}: ${s.blurb}`).join(' · ')} · none. Use /skin <name>.` }
    }
    return { text: await applySkin($, arg) }
  })

  on('command.run', { command: 'companion' }, async ($, e) => {
    const [verb = '', ...rest] = e.args.trim().split(/\s+/)
    const value = rest.join(' ').trim()

    if (verb === 'name' && value !== '') {
      const p = await savePet($, p => ({ ...p, name: value.slice(0, 24) }))
      showStatus($, p)
      await setMood($, 'happy', 4000)
      return { text: `Your companion is now called ${p.name}.` }
    }
    if (verb === 'species') {
      const sp = value.toLowerCase()
      if (!isSpecies(sp)) {
        return { text: `Pick one: ${Object.keys(SPECIES).join(', ')}.` }
      }
      const p = await savePet($, p => ({ ...p, species: sp as Species, name: p.name === SPECIES[p.species].label ? SPECIES[sp].label : p.name }))
      showStatus($, p)
      return { text: `${p.name} is now a ${SPECIES[sp].element} type. XP kept.` }
    }
    if (verb === 'reset') {
      const p = await savePet($, () => FRESH)
      showStatus($, p)
      return { text: 'Companion reset to a fresh Pyrlet egg.' }
    }
    await $.ui.open({ id: PANE, title: 'Companion' })
    const p = await read($, pet)
    return { text: `${p.name} the ${formName(p)}, Lv${level(p.xp)} (${p.xp} XP).` }
  })

  // The companion only watches: a failure of its own never touches the tool call.
  on('tool.call', async ($, e, next) => {
    await setMood($, 'working').catch(() => undefined)
    const ran = await next(e)
    try {
      const failed = ran.deny !== undefined || ran.isError === true
      const before = level((await read($, pet)).xp)
      const p = await savePet($, p => {
        const kind = KIND[e.tool] ?? 'other'
        return { ...p, xp: p.xp + (failed ? 0 : 1), stats: { ...p.stats, [kind]: p.stats[kind] + 1 } }
      })
      const after = level(p.xp)
      if (after > before) {
        $.ui.toast(`${p.name} grew to Lv${after}!`)
        showStatus($, p)
      }
      await setMood($, failed ? 'hurt' : 'happy', 2500)
    } catch (error) {
      $.ui.log(`companion: ${String(error)}`)
    }
    return ran
  })

  // Gizmo sits on the top edge of the message box, like the app's own mascot.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.props.floatRows < SPRITE_ROWS + 1 || e.props.floatColumns < SPRITE_COLS + 6) {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)
    const p = await read($, pet)
    const { mood } = await read($, live)
    const { bob, blink } = await read($, frame)
    const shown = e.props.isWorking && mood === 'idle' ? 'working' : mood
    const lift = bob ? PY : 0

    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" bottom={-0.25} right={5} width={SPRITE_COLS} height={SPRITE_ROWS + PY}>
          {spriteRuns(p.species, { mood: shown, blink }).map(run => (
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

  // The working indicator becomes Gizmo at work.
  on('ui.render', { component: 'Spinner' }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const p = await read($, pet)
    const { mood } = await read($, live)
    const face = FACE_GLYPH[mood === 'idle' ? 'working' : mood]
    const doing = e.props.message ?? e.props.word

    return (
      <Box flexDirection="row" gap={1}>
        <Text color={SPECIES[p.species].body} bold>
          {face}
        </Text>
        <Text dimColor>
          {p.name} · {doing}
          {e.props.suffix}
        </Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const p = await read($, pet)
    const { mood, skin } = await read($, live)
    const lv = level(p.xp)
    const lo = xpFor(lv)
    const hi = xpFor(lv + 1)
    const filled = Math.round(((p.xp - lo) / (hi - lo)) * 16)
    const bar = '█'.repeat(filled) + '░'.repeat(16 - filled)
    const sp = SPECIES[p.species]
    const art =
      'Svg' in els ? (
        <els.Svg source={creatureSvg(p, mood)} alt={`${p.name}, a ${sp.element} creature, looking ${mood}`} width={180} isInteractive />
      ) : (
        <Text bold>{creatureAscii(mood)}</Text>
      )

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column" alignItems="center">
          {art}
          <Text bold>{p.name}</Text>
          <Text dimColor>
            {formName(p)} · {sp.element} type · {mood}
          </Text>
        </Box>
        <Box flexDirection="column">
          <Text>
            Lv {lv} {bar}
          </Text>
          <Text dimColor>
            {p.xp} / {hi} XP
          </Text>
        </Box>
        <Box flexDirection="column">
          <Text>Reads {p.stats.reads} · Edits {p.stats.edits}</Text>
          <Text>Commands {p.stats.commands} · Other {p.stats.other}</Text>
        </Box>
        <Box flexDirection="column">
          <Text dimColor>Skin</Text>
          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {SKINS.map(s => (
              <Button key={`skin-${s.id}`} onPress={() => void applySkin($, s.id)}>
                {s.id === skin ? `[${s.label}]` : s.label}
              </Button>
            ))}
            <Button key="skin-none" onPress={() => void applySkin($, 'none')}>
              {skin === 'none' ? '[Stock]' : 'Stock'}
            </Button>
          </Box>
        </Box>
      </Box>
    )
  })
}
