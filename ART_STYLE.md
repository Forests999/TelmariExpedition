# Telmari Expedition: art style guide

The reference for every new piece of art. The goal is **painterly pixel art**: soft, atmospheric scenes with deep layers and warm light, like the owner's reference pictures (a misty forest title screen with a hill in front, a golden cliff top over a green valley with a ruined tower, a castle by the sea at sunset seen through trees). The references themselves are kept locally in `tools/_src/art-refs/` (git-ignored, not ours to publish).

Everything is still drawn in code on the 320x180 canvas. The helpers live in `paint.js` (see "Toolkit" below).

## The ten rules

1. **Light comes from the low sun, always from one side.** Telmari is tidally locked and Seneo sits near the terminator, so the sun is always low (about 12° up) and in the same place. Each scene sets `LIGHT_X` at the start of its paint and draw functions: **1 (right)** in the desert, alchemy lab and mine, **-1 (left)** in Seneo scenes (home base, where the sun is over the bay; shop; bath house; library). Faces toward the light are lit and warm; the others are in cool shade. In the desert, shadows on the ground stretch **to the left**, long and thin (`castShadow`).
2. **Shadows are cool, light is warm (hue shifting).** Never make a shadow by only darkening a color. Shadows lean toward plum, purple or blue; highlights lean toward gold and cream. Every color ramp in `PAL` already does this.
3. **Far things fade into the air (aerial perspective).** Each layer further away is lighter, less saturated and closer to the sky color, with less contrast and fewer details. The nearest layer has the darkest darks and the strongest colors.
4. **Build scenes from many layers.** Sky, clouds, far hills, middle hills, plain, near ground, things standing on the ground, and sometimes a dark foreground silhouette. When the scene moves, far layers scroll slower (parallax), and the flat ground scrolls faster the nearer a row is.
5. **No black outlines on scenery.** Scenery edges come from contrast between light and shade. Props and furniture get a soft dark-brown outline (`PROP_INK`, the default in `drawParts`) or their own darkest ramp color (`litSprite`, softer on the sunny side). Characters keep the dark ink outline (`INK`, passed as `CHAR_INK`) so they read clearly in front of everything.
6. **Texture, not flat fills.** Big areas get gentle noise (`fbm`), patches, cracks, strata or clumps, and blend between ramp colors with ordered dithering (`rampPick`, `gradPick`). Keep the texture quiet in the far layers and louder up close.
7. **Glow and haze.** The sun has soft rings of light that wash over whatever is near it (`sunBloom`). A warm haze sits on the horizon (`hazeBand`). Fog, mist and veil dust are layered between depth planes, not just laid over the whole picture.
8. **Volume.** Round things (cacti, rocks, trunks, clouds) are shaded across their width: dark on the left, lit on the right, with a 1-pixel rim of light on the sunny edge. Clouds have cool lavender shade and golden undersides from the low sun.
9. **Limited ramps.** Each material uses one ramp of 5 to 8 colors from `PAL`. Add a new ramp to `PAL` instead of picking loose colors, so scenes stay consistent.
10. **Readable play.** Characters, speech bubbles and clickable things must stand out. Keep strong contrast and busy textures away from where the characters walk, and keep foreground silhouettes low so they never hide a character.

## Telmari palette notes

- **Sky (Seneo and the Veiled Desert):** mostly blue, a wide warm golden band near the horizon, no stars. Ramp: `PAL.sky` (top to horizon).
- **Veiled Desert Lowlands:** hardened rust-colored soil and brownish stone, **no sand**, short cacti and short woody scrub. Ramps: `PAL.rust` (near ground), `PAL.mesaFar` (far, dusty rose and lavender), `PAL.mesaMid`, `PAL.plain`.
- **Plants:** desert plants are dusty sage greens (`PAL.sage`, `PAL.cactus`); Seneo and the Haven River banks are lush and brighter (`PAL.grass`), with flowers.
- **Water:** reflects the sky, so it is golden where it reflects the horizon and bluer up close, with a shimmering golden streak under the sun (`PAL.water`).
- **Seneo:** yellow and brown stone, moss, greenery and flowers everywhere, a constant golden low-sun glow. Often foggy (about 30% of the time). Almost never rains.
- **Alchemy Lab:** further toward the terminator, so twilight purples with a half-set sun.
- **Cinnabar Mine (Rel'kalar):** dark underground, cinnabar reds, lava glow, warm lantern light.

## Toolkit (`paint.js`)

| Helper | What it does |
| --- | --- |
| `PAL` | The color ramps, dark to light (each ramp's first color is its outline). |
| `mix(a, b, t)` | Blends two hex colors. |
| `bayer(x, y)` | The ordered-dither threshold (0..1) for a pixel. |
| `rampPick(ramp, f, x, y)` | Picks a ramp color for brightness `f` (0..1), dithering between steps. |
| `gradPick(stops, f, x, y)` | The same with uneven stops `[[0, col], [0.4, col], ...]`. |
| `vnoise`, `fbm` | Smooth noise for texture, clouds and patches. Give a period to make it repeat sideways. |
| `painter(w, h)` | A fast pixel canvas: `p.set(x, y, col)`, `p.setA(x, y, col, alpha)`, `p.done()` returns the canvas. |
| `litSprite(w, h, inside, ramp, opt)` | Turns a shape into a shaded sprite lit from the right, with an outline. |
| `sprite(key, make)` | Builds a sprite once and keeps it. |
| `drawStrip`, `drawStripRow` | Draw a picture that repeats sideways, scrolled (for parallax layers). |
| `castShadow(c, x, y, w, len)` | A soft shadow stretching left from something's foot. |
| `sunBloom(x, y, r, k)`, `hazeBand` | The sun's rings of light and the warm horizon haze (made once, drawn each frame). |
| `paintSkyRect(c, x, y, w, h, stops, sun)` | A dithered sky gradient in a rectangle (windows, arches), with an optional sun disc. |
| `LIGHT_X` | Which side the light comes from (1 right, -1 left). `drawParts` and `litSprite` follow it. |
| `rampOf(col)`, `shadesOf(col)` | A hue-shifted ramp built around one color, and its quick shade/light pair. |
| `fillTex(c, x, y, w, h, col, kind, opt)` | A textured surface: `plaster`, `wood`, `woodV`, `stone`, `tile`, `rock` or `cloth`, with optional light direction and dark edges. |
| `relight(canvas, lights, opt)` | The lighting pass for a finished room: ambient level, colored pools of light (`WARM`, `FIRE`, `MINT`, ...) and darker corners. |
| `drawParts` (in `art.js`) | Rectangle-built figures and props. Every outlined part is shaded automatically (lit edge, shaded edge, darker bottom). Pass `{ flat: true }` to turn this off. |

## How to make a new asset

1. Decide its depth layer and pick (or add) a ramp in `PAL`.
2. Describe its shape as an `inside(x, y)` test (circles, rectangles, noise) and build it with `litSprite`, cached with `sprite`. Simple furniture and props can stay as `drawParts` rectangles, since those are shaded automatically.
3. Give anything standing on the desert ground a `castShadow`.
4. Look at it in the game next to the existing art at the real size, and check that it does not fight the characters for attention.

## Item icons

A new item gets an entry in `ICON_PIX` (in `art.js`) under the item's exact name: a 7x7 grid of letters and a small palette of 3 to 6 colors with the shading baked in, light from the top left, hue-shifted shadows. The outline is added automatically. The size is fixed: the Home Base storage shelf spots are 10 pixels apart, and the CSS shows icons at 18, 27 and 36 pixels. The shop shows them at 4x. Tips from the first set:
- Draw a silhouette that reads at a glance, and use a diagonal for long things (the spear).
- Avoid holes inside a shape. They fill with the dark outline and two of them read as eyes (the first net and tablet looked like skulls). Use light and dark pixels for mesh or carving instead.
- Similar items need different shapes, not just colors (the Herbal Remedy is a square bottle with a label, the Acidic Concoction a round flask).

## Characters

Characters are hand-drawn pixel grids (`PIX` in `art.js`, drawn by `pixSprite` / `drawPix`), one layer per body part, with shading baked in and the dark outline added automatically. Johr (23 px), Ashala (27 px with her bun) and Yann (21 px, a stocky Dwarf) are done and share the walk helpers `pixWalk`, `pixLeg` and `pixArm`. A new character copies one of them: same body plan, own palette and details. The shop trader (`PIX.merchant`, upper body, drawn at 3x since the shop is a close-up) is in this style too. The Cinnabar Mine miners (`minerPix`, two poses: pick raised and pick striking) are in this style too. Only the caravaner is still a rectangle `drawParts` figure. Character references from the owner are in `tools/_src/art-refs/char-ref*`. The ones to follow are **char-ref5 (a sheet of small chunky characters) and char-ref6 (four front-facing villagers)**. The earlier ones (a hooded ranger, a blue wizard, a side-view boy) and char-ref4 (an ornate robed figure) were tried first. A tall 30-pixel side view and a 3/4 view both looked bad to the owner.

What the owner asked for while making Johr:
- **Style:** chunky and readable, like char-ref5 and char-ref6. Johr is 23 pixels tall: a big, nearly square head of 10 rows, a 8-row tunic, 3 rows of trousers and 2 of shoes. Flat colors with one shade per part, and a dark outline.
- **View:** front view. The face sits one or two pixels toward the way they walk (drawn facing right, mirrored for left), with the hair and ear on the back side. That is enough to show direction.
- **Eyes:** dark (almost black), one pixel wide and two tall, with a few pixels between them. No colored irises. Blinking turns them into skin shadow. No mouth or nose needed.
- **Standing (frame 0):** both feet on the ground, legs together, no bob. Use it whenever a character is not moving.
- **Walking (frames 1 to 4, 150 ms each on the trail; callers pass `1 + step % 4`):** one leg lifted 2 pixels, legs a pixel apart each way, the other leg lifted, legs apart again. The body is a pixel lower when the legs are apart. The hand on the side opposite the lifted leg swings up a pixel, and anything at the hip (the satchel) moves with the legs. One lifted pixel alone looked stiff.
- **Men read as men:** no rosy cheeks, no long hair down the back unless the character has it, small hair flowers at the side. The body is a simple straight shape, with no bright patch or cinched waist on the chest.
- **Clothing:** a few clear details (a belt, a hem, a strap across the chest) rather than lots of shading.

## How to make a new room or scene

1. Write `paintXxxBG()` that builds the picture once: set `LIGHT_X`, fill big surfaces with `fillTex`, windows and skies with `paintSkyRect`, furniture with `drawParts`.
2. End it with `relight(...)`: put a light at each lamp, window or fire, pick an ambient level (bright rooms about 0.85, dark ones 0.6) and some corner darkening (`vig`).
3. In `drawXxx(c, t)`, set `LIGHT_X` again, draw the background, then anything that moves (flames, glows with `glowAt`, steam, people).

## Status

- **Everything is in the new style:** the desert expedition scene and all its event props, the home base, shop, bath house, alchemy lab, library, mine, the characters (automatic shading), item icons and portraits.
- **Could still be improved later:** the walk cycles and character sprites themselves (same shapes as before, now shaded), and the two wall maps, which are kept exactly as the owner's maps.
