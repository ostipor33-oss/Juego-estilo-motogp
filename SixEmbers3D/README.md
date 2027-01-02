# Six Embers 3D

A 3D adventure for one or two players that runs in the browser. Run, jump, smash things for sparks,
rebuild the loose pieces, change heroes to use their abilities and fire big brass cannons, through
six chapters with six bosses and a last scene above the clouds.

The heroes are jointed wooden and brass figures in a realistic miniature world of planks, brass,
paper and wax. Story, characters, models, textures, music and sounds are original and made in code.

## Play

Any static web server works, for example:

    cd SixEmbers3D
    python3 -m http.server 8000

Then open http://localhost:8000. Opening `index.html` directly also works in most browsers.

|                     | Player 1            | Player 2        | Gamepad |
|---------------------|---------------------|-----------------|---------|
| Move                | W A S D             | Arrows          | Stick   |
| Jump (twice)        | Space               | Right Shift     | A       |
| Hit or shoot        | J or click          | .               | X       |
| Use, build (hold)   | K or right click    | /               | B       |
| Change hero         | Q                   | ,               | Y       |
| Pause               | Esc                 |                 | Start   |

Player 2 joins with Enter or with A on a gamepad. Phones and tablets show buttons; drag on the left
side to walk. English and Spanish. Progress is saved in the browser after every puzzle or fight.

## Heroes

| Hero        | Can do                                             |
|-------------|----------------------------------------------------|
| Ilu         | Shoots far, rings bells                            |
| Tamsin      | Swings on rings with her hook                      |
| Doss        | Turns gears, glides                                |
| Pocket      | Opens locks                                        |
| Calder      | Stamps the Ledger's seals, shoots wax              |
| The Ember   | Lights candles, melts ink, glides                  |

## Files

- `js/story.js` names, lines and menus in both languages
- `js/levels.js` the six chapters
- `js/stations.js` props, puzzles, fights and cannon scenes
- `js/bosses.js` bosses
- `js/world.js` movement, heroes, partners, pickups
- `js/figures.js`, `js/mats.js`, `js/engine.js` models, surfaces, light, particles and lens
- `js/game.js`, `js/ui.js` the loop, camera, saving and everything on top of the picture
- `js/lib/three.min.js` three.js 0.160 (MIT)

## Tests

They need Playwright with Chromium.

    node tests/ui.mjs            # real keys and taps: menus, co-op, pause, saving, phone layouts
    node tests/bots.mjs          # a bot plays all six chapters by pressing buttons
    node tests/soak.mjs          # continue from every saved point, then two players mashing buttons
    node tests/repeat.mjs 123 30 # play chapters again and again in random modes
    node tests/cards.mjs         # retake the chapter pictures
