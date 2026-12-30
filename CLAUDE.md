# Headless guitar builder

A website that shows a custom headless guitar in 3D: Strandberg Boden and Sälen bodies, with the options of Kiesel's builder and more. Live at https://giorgoschr.github.io/headless-guitar-builder/.

GitHub Pages serves the root of `main`, so **a push to `main` publishes the site**. Plain ES modules: no build step, no framework, no packages. three.js r188 is in `vendor/`.

## Commands

| Command | What it does |
| --- | --- |
| `node test.mjs` | Links, scale lengths, and overlapping parts in about 500 builds. 6 seconds, needs Node 22.15 or newer. Run it after every change. |
| `node .claude/skills/look/shot.mjs '[{"view":"front"},{"s":"+top=flamed-maple","view":"body"}]'` | Pictures of any build from any side on one sheet. Look at them after every visible change. |
| `node .claude/skills/look/sweep.mjs top finish` | Builds every option of these groups. Without names all of them, on both bodies (1,400 builds, a minute). |
| `node .claude/skills/look/page-test.mjs` | Uses the page like a visitor: links, dragging, touch, export. |
| `python3 -m http.server` | Opens the site locally. Modules don't load from `file://`. |

The details are in three skills: `look` (pictures and tests), `edit-guitar` (options, woods, finishes, parts, measurements and their sources) and `publish` (commit, push, check the live site, release).

## What the owner decided

Settled while the first version was built. Keep to it unless the owner says otherwise.

**What it is for**
- A visual reference for custom guitars: for looking at a build, not ordering one. An option stays only if it changes how the guitar looks. Removed for that reason: string and fret specs, chambering, strap pin choices.
- As realistic as possible: real proportions and colours, nothing overlapping or floating. No logos anywhere on the guitar.
- No ray tracing. There was a ray-traced photo mode; the owner had it removed.
- Headless only.
- Extra custom-shop features: suggest them first, then add only what the owner picks.

**The guitar**
- The body blank is 1, 2 or 3 pieces.
- Woods are only these. Body: alder, basswood, swamp ash, ash, mahogany, poplar. Tops: flamed, quilted, spalted, flamed spalted and plain maple, poplar burl. Necks: maple with the pinstriped walnut stripe, maple, walnut, mahogany, roasted maple, and the 5 and 7-piece mixes of maple, walnut and mahogany. Fretboards: ebony (also with less colour variation), royal and pale moon ebony, rosewood, and maple, birdseye and flamed maple, each also roasted.
- Five neck profiles: rounded C, rounded D, EndurNeck style, asymmetric C and asymmetric V. The last three follow the same slope, from the bass side at the nut to the treble side at the body, but they are different shapes: a thumb flat with two edges, a round belly and a ridge.
- 22 or 24 frets, always steel: no choice of colour. Scale 25.5", 26.5" or 27"; multiscale only in pairs of these.
- Fretboard radius 7.25" to 20", or compound, rounder at the nut: 10"–16", 12"–16", 16"–20". The default is 20", because older links were made with it.
- On a fixed scale the wood ends in a straight edge behind the bridge, like the Boden Essential; on a multiscale the edge is slanted. The tuner knobs hang behind the wood, never over it.
- Strandberg's sculpted heel, with visible bolts on bolt-on necks.
- The jack is on the back like the Kiesel Kyber's, not Strandberg's own, and points diagonally **up** when the guitar is played. The only other choice is the side.
- The rear control cover has Strandberg's standard shape: black, wood, or cut from the body with matching grain.
- Strap pins sit in fixed places. The f-hole is only for the Sälen.
- The Strandberg head is a slab of fretboard wood lying on the neck wood and ending in a wave. Its face can also match the body top or be any of the top woods. The other heads are Mini Kyber style and flush.
- The truss rod is reached through the end of the head like Strandberg's, or at a spoke wheel above the neck pickup.

**Hardware, pickups and finish**
- Only Hipshot hardware for now, after Hipshot's own drawings: the Solo, fixed and tremolo bridges, and the Traditional and LowPro headpieces. The LowPro is screwed to the end of the neck, so it needs the flush head. The hardware colour applies to all metal parts.
- Pickups are passive, active, Fishman style or single coils. Covers, coils, pole screws and rings: only what Bare Knuckle and Seymour Duncan sell, and double rails (two blades per coil, four in a humbucker), which the owner asked for.
- Active and Fishman pickups come only in the sets and colours their makers sell for that number of strings (`SETS`, `sealed` and `fish` in data.js); any other layout turns into the nearest one sold. With 8 or 9 strings they are long soapbars.
- Humbuckers in the size of a single coil can replace the single coils (`rods`), on 6 strings only.
- A single knob sits midway between where volume and tone would be.
- The black burst goes over the California burst, so both can be used together.
- Relic in three levels, light, medium and heavy, wears the whole guitar: finish, neck, fretboard, metal and plastic. Gloss lacquer cracks with it. Medium and heavy also switch the pickups to aged. Strings and frets stay new. "Cracked lacquer only" is just those cracks on a guitar that is otherwise new; it needs a gloss top coat.
- Cracked finish (crackle paint) is only for opaque colours: on the front, the back and sides, or both, with a second colour under the cracks.

**The page**
- Dark for everyone, whatever the visitor's system is set to. The Light button lasts for that visit.
- It opens with the owner's own build, `START` in `js/data.js`. `preview.jpg` in the README shows the same one. One of the light panels (`BOXES` in scene.js) is there so that the forearm facet shows in the opening view.
- Dragging sideways turns the guitar. Dragging up or down tilts it, or moves along it once zoomed in.
- Export gives any set of views, on one picture or as separate files. The build sheet is optional.

## How it works

All sizes are in mm, seen from the front of a right-handed guitar: X from bass (−) to treble (+), Y up towards the nut, Z towards the viewer. z = 0 is the top of the body, −42 its back, 10 the surface of the fretboard. Left-handed mirrors the finished model.

A build is an object of option ids: `{ shape: 'boden', top: 'flamed-maple', … }`. The address holds, after `#`, only what differs from each option group's `def`. An empty one means `START`.

On every change `guitar.js` calls `layout(s)` (where everything sits), `bodySurface(s, L)` (heights of top and back), then `build(s, L, surf)` of each part that has a changed option in its `deps`.

| File | Contents |
| --- | --- |
| `js/data.js` | Every option and wood, which options apply when, links, `START`, scale geometry |
| `js/layout.js` | Position of every part: body outline, cover, controls, pickups, jack, bolts, strap pins |
| `js/shapes.js`, `js/head.js` | Traced outlines of the bodies and heads |
| `js/surface.js`, `js/body.js` | The carving (edges, forearm, belly, heel), and the body mesh with its holes |
| `js/neck.js` | Neck, head, fretboard, frets, nut, inlays, truss rod access |
| `js/hardware.js` | Bridges, headpieces, strings, bolts, strap pins |
| `js/electronics.js` | Pickups, knobs, switches, jack, rear covers, pickguard |
| `js/woods.js`, `js/wood-photos.js` | Wood grain drawn by a shader; the three photographed woods |
| `js/finish.js` | Body finish in two passes: the bare wood, then everything sprayed on it |
| `js/relic.js` | Wear: on the body (shader used by finish.js), on necks, heads and fretboards (`wornPart`), on metal and plastic (`PARTS_GLSL`) |
| `js/bake.js`, `js/materials.js`, `js/parts.js` | Shader to texture; metals and plastics; geometry helpers |
| `js/scene.js` | Lights, reflections (bright metal has its own, or chrome looks grey from the front; both are mirrored for left-handed guitars), camera, mouse and touch, stills. Its first lines document the viewer |
| `js/app.js` | The page: option panel, search, undo, automatic camera, export |

## Rules and traps

- **Never change a group's `def`, and never rename or reuse an option id.** Links people saved hold only the differences from `def`, so they would turn into other guitars. Removing an option is fine: old links fall back to one that exists. To change the build the site opens with, replace `START`.
- Black dots on the page mean invalid pixels, usually from points without a normal. `mend` in parts.js repairs those in every part after it is built. Stills from shot.mjs hide such dots, so look at the live page too.
- An option that does nothing is usually missing from the `deps` of its part, or from `FINISH_KEYS` in finish.js.
- Never dispose materials from `woodMaterial`, `paintMaterial`, `metal` or `plastic`: they are shared and cached. `trim` in bake.js frees the wood, paint and wear textures once they are off the guitar; a new cache of textures should go through `keep` as well, or phones run out of memory.
- Uvs of wooden parts are positions in mm (u = x, v = Y), so the grain runs on from part to part.
- Everything that cuts into the body reports its hole in `routes()` of hardware.js or electronics.js. test.mjs checks those for overlaps.
- test.mjs loads layout.js, hardware.js and electronics.js in Node, so loading them must not touch the page or the graphics card.
- Stay on three.js r188: `patchChunks` in scene.js rewrites three's shaders.
- No new dependencies in the site. Third-party material needs an entry in `CREDITS.md`.
- The repo is public. Reference photos, drawings and web pages are for looking and measuring only and never go in it, and neither do personal details, photo metadata or local paths.

## Known limits

- Tested only in Chrome on a Mac, including its phone emulation. Never in Safari or Firefox, on Windows, or on a real phone.
- Bodies for 7, 8 and 9 strings are the 6-string outline widened by a formula (`bodyOutline` in layout.js), not measured on real ones.
- The repo has no licence, so nobody else may reuse the code or the photos.
