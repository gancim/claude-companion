import { expect, mock, test } from 'claude-code/testing'

const PANE = {
  plugin: 'companion',
  component: 'Pane',
  requestId: 'companion',
  props: { title: 'Companion', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('tool calls give XP and the pane shows the companion on every surface', async ($, on) => {
  mock.store(on)
  mock.clock(on)
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (let i = 0; i < 5; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /^Pyrlet$/ }))?.text).toBe('Pyrlet')
    expect((await ui.find({ type: 'Text', text: /Commands/ }))?.text).toContain('Commands 5')
    expect((await ui.find({ type: 'Text', text: /XP/ }))?.text).toContain('5 /')
    await ui.unmount()
  }
})

test('/companion renames and /skin lists the skins', async ($, on) => {
  mock.store(on)
  mock.clock(on)
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const named = await $.command.run({ command: 'companion', args: 'name Sparky' } as never)
  expect(named.text).toContain('Sparky')
  const list = await $.command.run({ command: 'skin', args: '' } as never)
  expect(list.text).toContain('amp97')
})

test('Gizmo sits beside the message box and runs the working indicator', async ($, on) => {
  mock.store(on)
  mock.clock(on)
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'companion', args: 'name Gizmo' } as never)

  const beside = await $.ui.mount({
    plugin: 'companion',
    component: 'BesidePrompt',
    surface: 'desktop',
    props: { maxColumns: 10, floatRows: 20, floatColumns: 80, isWorking: false, view: {} },
  } as never)
  // The sprite is drawn as dozens of small colored squares.
  expect((await beside.findAll({ type: 'Box' })).length).toBeGreaterThan(40)
  await beside.unmount()

  const spin = await $.ui.mount({
    plugin: 'companion',
    component: 'Spinner',
    surface: 'desktop',
    props: { word: 'Working', message: null, suffix: '…', mode: 'tool-use' },
  } as never)
  expect((await spin.find({ type: 'Text', text: /Gizmo/ }))?.text).toContain('Gizmo · Working')
  await spin.unmount()
})
