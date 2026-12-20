# claude-companion

Skins and a pocket companion for Claude Code. Pick a look, hatch a creature, and it stays with you in every session, gaining XP each time Claude uses a tool.

A community mod, not made by Anthropic.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install companion --marketplace gancim/claude-companion
```

Answer `y` to add the marketplace, then press Enter to install for your user.

From a shell:

```bash
claude plugin install companion --marketplace gancim/claude-companion
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `gancim/claude-companion`, then Add plugin.

## Use it

- `/skin` lists the skins; `/skin amp97`, `/skin bubblegum` or `/skin deepsea` puts one on; `/skin none` goes back to the stock look.
- `/companion species pyrlet|brooklet|mossling` picks your creature.
- `/companion name <name>` names it.
- `/companion` opens its pane.

Your companion sits on the message box as pixel art, takes over the working indicator, and changes face with its mood: focused while a tool runs, happy when it works, knocked out when it fails. It keeps its level and stats between sessions.

Skins show in the desktop and mobile apps. In the terminal the companion is a small text face.

## Make your own

- **A skin:** copy an entry in `hooks/skins.ts`, change the colors and the message style, and give it a new `id`.
- **A creature:** add a species to `types/index.d.ts`, a line with its 4 colors to `SPECIES` in `hooks/creature.ts`, and a head ornament in `ornament()` and in `HEAD` in `hooks/sprite.ts`.

Try it with `claude --plugin-dir <your folder>`, then push your fork: anyone can install it with the same line, using your GitHub name and repository.

Share a screenshot with your install line and #ClaudeSkins or #ClaudeCompanion.

## License

MIT
