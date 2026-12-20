# claude-companion

Skins and a pixel pet for Claude Code. The pet sits on the message box and reacts while Claude works. Draw your own and share it in one line.

**https://gancim.github.io/claude-companion/** · a community mod, not made by Anthropic.

## Install

At the Claude Code prompt:

```
/plugin install companion --marketplace gancim/claude-companion
```

Or from a shell:

```bash
claude plugin install companion --marketplace gancim/claude-companion
```

In the desktop app: **+** next to the message box → **Plugins** → **Add marketplace** → `gancim/claude-companion` → add **companion**.

Start a new chat afterwards.

## Commands

| Command | What it does |
| --- | --- |
| `/skin amp97` · `bubblegum` · `deepsea` | Puts on a skin. `/skin` lists yours, `/skin none` goes back to normal |
| `/companion` | Shows your companion and what it has watched |
| `/companion name <name>` | Names it |
| `/companion species pyrlet` · `brooklet` · `mossling` | Picks a built-in companion |
| `/companion create <idea>` · `/skin create <idea>` | Claude designs one for you |
| `/companion code` · `/skin code` | Gives the share line for yours |
| `/companion import <code>` · `/skin import <code>` | Uses one someone shared |
| `/companion terminal image` · `blocks` | In the terminal, draws it as a picture (iTerm2, kitty, Ghostty, WezTerm) or in half blocks |

Moods: focused while a tool runs, happy when it works, knocked out when it fails, idle otherwise. It hops while Claude thinks.

## Make your own

Open the **[editor](https://gancim.github.io/claude-companion/editor/)** in your browser: draw a creature on a 32 × 30 grid, or start from your own picture, or build a skin. Click **Copy import command** and paste it into Claude Code.

## License

MIT
