# Embermere — one long dusk

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/vickyair1/embermere-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/vickyair1/embermere-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the make.fun bounty **Make the best fishing game**:
https://make.fun/bounty/best-fishing-game-20261213-1200

A complete, original fishing game that plays offline in a desktop browser.
One day on a small lake, dawn to midnight: aim and charge your cast (near for
bold little fish, far for the heavy deep ones), read the bobber's nibbles,
strike on the plunge, then fight the fish — reel while it rests, give line
while it runs, lean A/D against its surges, and mind the tension before the
line snaps. Twelve invented species keep their own depths, hours and spots;
five spots open as your log fills; the tackle cart sells four lines of gear
that change the cast, the bite and the fight; daily errands pay bonuses; and
at dusk, in Ember Deep, Old Emberback rises.

## Play

Serve `game/` with any static server and open `index.html`, or just open the
file in desktop Chrome. Mouse + SPACE cast and reel, A/D lean, B tackle cart,
L species log, M sound. No network, no assets — every fish, sound and sunset
is drawn and synthesized by the code in `game/src/`.

## Layout

- `game/index.html` + `game/style.css` — the page
- `game/src/species.js` — species, spots, gear, errands, catch rolls
- `game/src/render.js` — sky, cut-open lake, fish, angler, HUD, shop, log
- `game/src/game.js` — cast/wait/strike/fight state machine, economy, save
- `game/src/audio.js` — synthesized water, bites, reels and dusk melody
- `main.ts` — hand-in: copies `game/` + `screenshots/` out, writes the dossier
- `screenshots/` — four real renders of the game (cover first)

MIT licensed. All names, art, sounds and fish are original to this entry.
