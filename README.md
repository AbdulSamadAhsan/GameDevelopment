# Skyhop

[Play on Vercel](https://skyhop-bunny.vercel.app/)

Skyhop uses HTML, CSS, Canvas, plain JavaScript and Web Audio. The optional shared leaderboard uses a Node.js Vercel Function and a private Vercel Blob store.

## Play

Climb the islands and beat all four bosses. Jumping is automatic. Follow the gold arrows on the first few islands. Red springs launch you higher.

- **On a phone**, tap the island you want to reach. Yellow brackets mark the target. Your character steers toward it and slows down near the center. Drag anywhere in the playfield to line up a jump or dodge. Tap an arrow for a short step or hold it to move continuously. You can use your power with a second finger.
- **In Pause**, choose 60%, 75% or 100% speed. Phones start at 75% and desktops at 100%. The game saves your choice in this browser. On touchscreens, you can also select Hold sides for classic steering. Rotating a phone pauses the game while you reposition your hands.
- **With a keyboard**, use the arrow keys or A and D. P pauses the game, M toggles sound and F toggles full screen on supported browsers.

Critters now sweep across the jumping route. Watch for yellow warning marks. Dodge or land on a critter for a bonus jump and a star. Each collision costs one of your three hearts and activates a short shield. Collect five stars for a protected boost and one missing heart. Falling off the screen or losing all three hearts ends the climb.

## Collecting hearts

Look for a red heart with a white plus on the third platform of each level and every six platforms after that. A boss also drops a heart when half its health is gone. Touch a pickup to restore one missing heart and gain a half-second shield. You can have up to three hearts. At full health the pickup stays in place until you need it or leave the area.

## Boss battles

At the end of each level, steer above the boss and bounce on its crown. Avoid red lanes before the attack lands. Your score stays one meter short of the gate until you win. Each win restores one missing heart. A star boost cannot skip a boss. After beating Solaris on a full climb, choose Finish run to save the win at 320 m or Keep climbing to continue in endless mode.

| Level | Boss | Gate | Crown hits | Attack |
|---|---|---|---|---|
| Sky Meadow | Briar King | 50 m | 3 | Rising thorns |
| Sunset Ridge | Duskwing | 120 m | 4 | Lightning |
| Frost Peaks | Glacier Fang | 210 m | 5 | Falling ice |
| Starfall | Solaris | 320 m | 6 | Twin flares |

Select Play for a ranked climb. Open Levels to practice unlocked stages or choose Boss practice for a single battle. Practice leaves records, unlocks and rankings unchanged.

## Character powers

Pick a character under Characters. Press Space or tap the lightning button during play. A countdown shows when the power is ready again. Each encounter starts with a full charge.

| Character | Unlock | Power | Recharge |
|---|---|---|---|
| Clover the rabbit | Starter | Double hop gives you another jump in midair | 4 s |
| Finn the fox | 50 m | Flash dash carries you through critters and can damage a boss | 5 s |
| Pip the penguin | 120 m | Time freeze stops enemies and their attacks for three seconds | 8 s |
| Nova the dragon | 210 m | Starburst clears nearby critters or interrupts attacks and hits the boss | 7 s |

## Shared scores

After a climb ends, open Leaderboard and choose a public nickname to post your best eligible run. Height determines rank and stars break ties. The board keeps up to 50 scores, with one per browser profile. Select Remove my score and confirm in the same browser to remove it.

The heart update preserves published scores, personal bests, unlocks and unposted replays from the boss update. The server checks those pending replays under the original boss rules. To record a new run with pickups, start a climb from Sky Meadow.

Local storage keeps progress, sound, the selected character, a random player identifier, a nickname and the best eligible replay. Older personal bests still unlock characters and stages. Only posting a score sends its replay for verification. Replays contain a route seed, the pickup rules, the game field dimensions, steering changes, power presses and the run length. The server replays the climb and checks the height and star count. The private leaderboard stores a digest of the random ID, the nickname, character, height and stars. Replays are not saved on the server. Clearing local storage resets progress and loses the ability to remove an existing score from that profile.

Verification is bounded to one hour, 20,000 steering changes, 20,000 power presses and 1,000 viewport changes per run. Replay validation checks whether a run is physically possible. It cannot prove that a human played it.

## Standalone HTML5 upload

Run `python3 tools/build_portal.py` to create `../Skyhop-CrazyGames.zip`. Pass an optional output path to change the destination. The archive contains a root index.html, all game assets, the font license and local-scores.js. This edition saves the top ten runs in the browser. When storage is unavailable, scores last for the current page session. It uses no remote leaderboard, account, ads or platform SDK.

To test the actual package, extract it into an empty folder and run `python3 -m http.server 8000 --bind 127.0.0.1` inside that folder. Open [the local game](http://127.0.0.1:8000/) in Chrome. The live site also serves the extracted index as [portal.html](https://skyhop-bunny.vercel.app/portal.html) with the same assets. To replicate that deployment, copy only the extracted index to portal.html beside the main index and include local-scores.js.

Before submitting, ask someone else to play a full climb from the Play button through the victory screen, test on a physical phone, check the developer portal preview and review the asset rights. Automated tests cannot provide the human playtest or rights declarations.

## Development

Use Node.js 22 or newer. From the unpacked directory run `npm ci`, then `node --test tests/*.cjs`. These local tests do not write live scores. The game can also be played without the leaderboard on a static HTTP server.

For a complete deployment, use Vercel's Other framework preset and connect a private Blob store to the project. Vercel provides BLOB_READ_WRITE_TOKEN to the function. Keep the token server-side. Production and preview environments use separate leaderboard files. Use Vercel CLI's `vercel dev` with a linked project for local function development.

- index.html, game.css, arcade.css, battle.css and mobile.css define the game, menus and touch controls.
- touch.js translates taps and drags to left and right inputs. Changing the pace adjusts time between steps. Every speed uses the same movement limits, collision rules and replay format.
- engine.js contains the shared fixed-step simulation for climbs, character abilities and boss fights.
- game.js handles gameplay, unlocks, rendering and controls.
- scores.js records completed runs and provides the leaderboard interface.
- api/leaderboard.js validates replays and saves rankings with conditional writes.
- bunny.js, friends.js and logo.js draw the animated characters and pixel art.
- hurdles.js draws the four animated flying critters. Their paths and collisions run in engine.js so the leaderboard can replay them.
- bosses.js and arena.js render the bosses, warnings, attacks and power effects.
- audio.js generates the chiptune music and sound effects.

The scenery in valley.webp, valley-mobile.webp, ridge.webp, frost.webp and starfall.webp and the title island in island.webp were generated with OpenAI image generation for Skyhop. Character sprites, the game logo, obstacles and interface art use custom drawing code and SVG. The soundtrack and effects are synthesized in the browser. The bundled Jersey 10 font is distributed under the SIL Open Font License in OFL.txt.
