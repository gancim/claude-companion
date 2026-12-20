# claude-companion

Give Claude Code your own look and a pixel pet that keeps you company while you code.

- **Skins** change the colors, fonts and message bubbles of Claude Code.
- **Your companion** is a small pixel creature. It sits on the message box, shows up while Claude works, and changes face as things succeed or fail.
- **Make your own** in the [editor](https://gancim.github.io/claude-companion/editor/), or ask Claude to design one. Share it as a single line.

**Website: https://gancim.github.io/claude-companion/**

A community mod, not made by Anthropic.

## Install

**Desktop app:** click **+** next to the message box, then **Plugins**. Choose **Add marketplace**, enter `gancim/claude-companion`, then add the **companion** plugin.

**Terminal**, at the Claude Code prompt:

```
/plugin install companion --marketplace gancim/claude-companion
```

Answer `y` to add the marketplace, then press Enter to install it for your user.

**From a shell:**

```bash
claude plugin install companion --marketplace gancim/claude-companion
```

Start a new chat after installing. Your companion appears on its own.

## Quick start

Type these in Claude Code:

```
/companion name Gizmo
/skin deepsea
/skin none
```

That names your companion, puts on the Deep Sea skin, then takes it off again.

## Skins

Type `/skin` followed by the skin's name:

| Command | What it looks like |
| --- | --- |
| `/skin amp97` | Charcoal and LCD green, monospaced text, like a 90s media player |
| `/skin bubblegum` | Candy pinks and round bubbles, light or dark, with clouds, bubbles and hearts behind the chat |
| `/skin deepsea` | Midnight navy with glowing teal, serif text, and an underwater scene behind the chat |
| `/skin none` | Back to Claude Code's normal look |

Type `/skin` by itself to see every skin you have, including the ones you made or imported. Your skin stays on until you change it, in every chat.

## Your companion

You start with a Pyrlet. Two more come with the mod:

| Command | Companion |
| --- | --- |
| `/companion species pyrlet` | Orange, with a little flame on its head |
| `/companion species brooklet` | Blue, with a fin |
| `/companion species mossling` | Green, with a sprouting leaf |

| Command | What it does |
| --- | --- |
| `/companion name <name>` | Names it |
| `/companion` | Shows its name and how many reads, edits and commands it has watched |
| `/companion reset` | Starts over with a fresh Pyrlet |
| `/companion terminal image` | In the terminal, draws it as a real picture (iTerm2, Kitty, Ghostty, WezTerm) |
| `/companion terminal blocks` | In the terminal, draws it in colored half blocks (the default, any full-color terminal) |

Its moods:

- **Focused** while Claude runs a tool
- **Happy** when the tool works
- **Knocked out** when the tool fails
- **Idle** the rest of the time, blinking now and then

It keeps its name, look and counts between chats.

## Make your own and share it

### In the editor

Open **https://gancim.github.io/claude-companion/editor/**. It runs in your browser, with nothing to install.

- **Creature tab:** draw on a 32 × 30 pixel grid, with tools to move and center the drawing. Start from a robot, a ghost, a mushroom, a bat, a pizza slice or a blank grid. Older 16 × 15 codes still open, doubled. Every mood previews as you draw.
- **Start from your own picture:** pick, drop or paste a drawing or photo of something you made. The editor shrinks it to 32 × 30 pixels and a few colors, right in your browser, and you touch it up with the pen.
- **Skin tab:** pick colors, a font and bubble corners. A sample chat updates as you go, and a check warns you if text gets hard to read.

When you're done, click **Copy import command** and paste it into Claude Code. It looks like this:

```
/companion import cc-c1.eyJu…
```

### With Claude

Describe what you want, and Claude draws it:

```
/companion create a frost dragon with a crystal horn
/skin create a sunset over a retro arcade
```

It goes on right away, and the reply gives you its share line.

### Sharing

| Command | What it does |
| --- | --- |
| `/companion code` | Gives the share line for your companion |
| `/skin code` | Gives the share line for your skin |
| `/companion import <code>` | Uses a creature someone shared |
| `/skin import <code>` | Uses a skin someone shared |

Every share code also works as an editor link, so friends can open it and remix it. Post a screenshot with #ClaudeSkins or #ClaudeCompanion.

## Where it shows

| | Desktop app | Terminal |
| --- | --- | --- |
| Companion on the message box | Pixel art | Half blocks, or a real picture with `/companion terminal image`; fullscreen layout only |
| While Claude works | Pixel art and its name | A text face like `(-_-)~` and its name |
| Skins | Colors, fonts, bubbles and background | Colors only |
| Commands | All | All |

## Add one to the mod itself

For people who want to change the code:

- **A skin:** copy an entry in `hooks/skins.ts`, change its colors and message style, and give it a new `id`.
- **A creature:** add its name to `Species` in `types/index.d.ts`, its colors to `SPECIES` in `hooks/creature.ts`, and its head pixels to `HEAD` in `hooks/sprite.ts`.

Try it with `claude --plugin-dir <your folder>`. Then push your fork: anyone can install it with the install line above, using your GitHub name and repository.

## License

MIT
