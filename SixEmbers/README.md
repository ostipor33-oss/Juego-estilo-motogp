# Six Embers

An original space opera game in six chapters, for the browser. No build step and no downloaded art or music: everything is drawn and synthesised in code. Text is in English and Spanish.

- **Play locally:** open `index.html`, or run `node tests/server.mjs` and go to http://127.0.0.1:8123/
- **Story:** [STORY.md](STORY.md)

| File | What it holds |
|---|---|
| `js/story.js` | Every word in the game, in both languages |
| `js/levels.js` | The six chapters as wave scripts |
| `js/foes.js`, `js/bosses.js` | The Ledger's fleet and its bosses |
| `js/game.js` | World, ship, cannons, collisions, drawing |
| `js/finale.js` | The ending |
| `js/art.js`, `js/faces.js` | Sprites, backgrounds, portraits |
| `js/audio.js` | Sound effects and the generative score |
| `js/core.js`, `js/ui.js`, `js/main.js` | View, input, saving, menus, main loop |

## Tests (Playwright)
```
node tests/ui.mjs                       # menus, saving, touch, layout, cut sprites
node tests/finale.mjs                   # the ending by mouse, touch and keys
node tests/bots.mjs '[{"ch":1,"seed":1,"diff":"hard"}]'   # a bot plays whole chapters
node tests/speed.mjs                    # cost of a frame in each chapter
node tests/gallery.mjs <folder>         # pictures of every chapter and boss
```
