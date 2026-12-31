# Animating Soot

Soot is a small black bunny and a BOY: messy hair with a swept-forward quiff, thick brows, big amber
eyes, a crooked grin with one tooth, khaki shorts, big rabbit feet, round cotton tail, red scarf.
He stands and jumps upright like a boy and runs on all fours like a real rabbit. Plucky, bouncy,
a bit cheeky, brave. Never cute-girly, never sly or evil.
His head, ear length, limb thickness and colours are fixed by `rig.js`. An animation is only a list
of poses, so he can never go off-model by accident.

## Files

- `anims/*.js`  each exports an array of animation definitions. Only edit the file you own.
- `rig.js`      pose to pixels. `BASE` lists every pose field with a comment. Do not edit.
- `src/art/soot/head.js`  both head views and every face part (`EYES`, `BROWS`, `MOUTHS`, `EXTRAS`, `FACES`). Do not edit.
- `lib.js`      helpers: `bob` (move everything but the planted feet), `breathe` (only chest, head, arms),
                `shift` (move everything), `spin(pose, k, cx, cy)` (turn k x 45 degrees for somersaults), `Fx`.
- `anims/01_ground.js` (idle, run) and `anims/03_air.js` (jump, climb): the quality benchmark. Read both first,
  and render them so you know the level you must match. `STAND` in 01_ground.js is his standing pose: start from it.

## Pose space

Pixels. Origin is the ground centre under him, x grows toward his face (he always faces right), y grows down.

- Standing: hips (0, -8), chest (0, -13), scarf ring around y = -15, head middle (0, -23), head about 19 wide and
  16 tall (so x -9 to 9, y -31 to -15), ear tips about y = -39.
- A planted flat foot has ankle y = -4 and turn 0: the sole outline is then on row -1, exactly on the ground.
  Toe down (turn 1) is on the ground at ankle y = -7. Turn 7 = toe up, 2 = toe straight down, 3 and 4 = trailing behind him.
- `head` is a whole-pixel offset from standing. The chest must follow it: standing, chest = (head x, head y - 13).
- `view: 'front'` is the three-quarter face (standing, jumping, falling, victory, feelings). `view: 'side'` is turned to
  where he is going (running, climbing, swimming, diving, dashing). Muzzle and nose lead. Do not flip between them inside
  a move without one frame that hides the change (a crouch, a blur of movement, a somersault).
- `neck`: 0 = scarf ring under his chin (standing), 1 = behind his jaw (on all fours, `side` view only), about 0.5 when climbing.
- `spread`: 1 = shoulders and hips seen from the front, 0.25 = from the side. `stand: 1` forces the hand-drawn upright
  torso (use it for jumps and every upright pose), `stand: 0` the curved spine with `arch`.
- Limits (checked): hip to chest 2.4 to 14.5, hip to ankle at most 15, shoulder to paw at most 19 (`reach` on the animation raises it).
- Knees and elbows: a number bulges the joint, or give the exact point `[x, y]`, which is much clearer for bent poses.
- His head is big, so paws must clear it: a raised arm needs its paw at x > 14 or x < -13, or above y = -36, or in front of
  him with `order: { narm: 30 }`. An arm drawn across his face is almost always wrong, unless he is wiping tears or covering his mouth.
- `narm`/`nfoot` (near, lighter) are on his back side (left) when he stands, `farm`/`ffoot` (far, darker) on his front side (right).
- `npaw`/`fpaw`: 'fist', 'flat', 'reach', 'open' (spread fingers), 'grip', 'back'.
- `nthigh`/`fthigh`: 2 standing, 2.6 bent, 3.4 to 3.8 for a gathered rabbit haunch.
- `tail`: one round cotton tail, visible in every frame, attached to his behind.
- `ears: [near angle, near bend, far angle, far bend]` in radians. 0 = up, negative = backward, positive = forward.
  They are targets: springs add the follow-through. Up when alert, back about -1.3 when speeding or cross, sideways and flat
  when scared, hanging (about -1.75 / +1.4 with bend -1.1 / +1.4) when sad, one up one flopped when curious. Keep both ears separate and readable.
- The scarf tail is simulated. `vel: [x, y]` (pixels per 1/60 s through the air) makes it and the ears stream: running 2.5,
  rising y = -4, falling y = +4. If the scarf hides behind him or covers the tail, change `vel` or `scarfover`.
- `order: { narm: 30 }` draws the near arm in front of the head, `{ narm: 14 }` just behind the scarf ring; defaults are `Z` in `rig.js`.
- `touch: [[x, y, 'M'], ...]` on a frame repaints single body pixels, for final cleanup only.

## Faces

`face: 'name'` on a pose picks a face from `FACES`; or build one: `face: { brow: 'set', eye: 'firm', mouth: 'grin' }`.
Neutral ones for action: normal, bright, yell, effort, pain, asleep, blink, sniff. Feelings: happy, curious, scared, sad,
crying, angry, determined, shocked, tired, relieved, laughing. Tears, sweat and trembling lips move by themselves.
The face is stamped live on the finished frame, so any feeling can be switched on during any animation. For that to work,
custom `core` frames must keep the fields `hd` and `face` that `core()` returns (`{ ...c, rows }`).
Choose a face for every frame on purpose. His usual look is `normal` or `bright`: friendly and plucky.

## Animation definition

    { name, title, loop, ms (default frame time), ground (true if every frame is grounded),
      vel, speed (px/s for foot-slide checking of loops), power, headJump, reach, loopFrom,
      scarfover, edge, group ('emote' for the acted feelings),
      frames: [ { ms, pose: {...}, ground, vel, scarfover, noscarf, fx: (back, front, scene) => { ...; return { back, front }; } } ] }

`fx` receives empty `Fx` canvases (behind, in front of Soot, and props he touches). Draw with palette characters
'1' (hottest) to '5' (darkest) which take on the power's colours, 'S','L','s' for the scarf colours, 'G','H','J' leaf greens.
Effects must be designed pixel shapes (tapered arcs, tongues, shards, puffs with a light side and a dark side),
never random noise, blur or plain rectangles. Bright effect pixels get a dark line on the back layer (`edge: false` turns it off).
`loopFrom: n`: frames before index n play once, then the rest loops. The scarf's glow is live: do not draw it.

## See your work

    node tools/art/preview.js <name...> --scale 6 --cols 5 --out <your folder>/x.png
    node tools/art/dump.js <name> <frame>      exact pixels as text

Open the PNG and really look at every frame on both backgrounds and at normal size. The preview also runs automatic
checks; the result must be "problems: 0".

## What good looks like

1. Clear silhouette: you can name the action from the black shape alone.
2. Strong key poses, then breakdowns: anticipation, action, follow-through, settle. Timing sells weight: hold key poses
   longer, make fast actions few and quick (30 to 60 ms).
3. Two ears, two arms, two legs, one tail in every frame, attached in sensible places and bending the right way.
4. No popping: each frame flows into the next and the last flows into the first when looping. One-shot moves end in a pose
   the next move can start from (usually close to `STAND`).
5. Feet are planted exactly or clearly in the air. No sliding.
6. The face is readable and fits the action. Nothing covers it by accident.
7. No muddle: if limbs melt into a dark lump, spread the pose until each one reads. The shorts always look like shorts
   (waistband, legs, cuffs), never like a loose tan blob.
