# Animating Soot

Soot is a small black bunny who stands upright: big round head, two long ears, big amber eyes,
round cotton tail, red scarf. His head, ear length, limb thickness and colours are fixed by
`rig.js`. An animation is only a list of poses, so he can never go off-model by accident.

## Files

- `anims/*.js`  each exports an array of animation definitions. Only edit the file you own.
- `rig.js`      pose to pixels. `BASE` lists every pose field with a comment. Do not edit.
- `head.js`     the head, eye and mouth drawings (`EYES`, `MOUTHS` list the names). Do not edit.
- `lib.js`      helpers: `bob` (move upper body, feet stay), `shift` (move everything),
                `spin(pose, k, cx, cy)` (turn k x 45 degrees for somersaults), `Fx` (effects canvas).
- `01_ground.js` idle and run: the quality benchmark. Read it first.

## Pose space

Pixels. Origin is the ground centre under him, x grows toward his face (he always faces right),
y grows down. A planted flat foot has ankle y = -4 and turn 0, which puts the sole outline on row
-1, exactly on the ground. Standing, his head is centred at (0, -18.5) and the ear tips reach -36.
Planted other feet: heel up / toe down (turn 1) sits on the ground at ankle y = -5; toe straight
down (turn 2) at about y = -7. `head` is a whole-pixel offset from standing.

- `spread: 1` = three-quarter front view (standing, hurt, victory). `spread: 0.3` = side view
  (running, jumping, kicking). Do not change it by more than about 0.4 between neighbouring frames.
- hip to chest is normally 3.1 long. Squash to about 2, stretch to about 4.4. The head never changes size.
- The scarf ring is drawn 6.5 below the head centre, so the chest should be about (head x, head y - 9).
- Legs: hip to ankle at most 9. Arms: shoulder to paw at most 7.6. `nknee`/`fknee`/`nelb`/`felb`
  bulge the joint; knees bend toward his front, elbows toward his back when the arm hangs
  (negative for the near arm at rest). `null` for a knee = automatic.
- `ears: [near angle, near bend, far angle, far bend]` in radians. 0 = up, negative = backward,
  positive = forward. These are targets: springs in `physics.js` add the follow-through, so give
  clear intentions (up when alert, flat back about -1.3 when scared, drooping about -1.9 / +1.9 with
  bend when sad, one up one flopped when curious) and let physics do the overlap.
- The scarf tail is fully simulated. `vel: [x, y]` (pixels per 1/60 s through the air) makes it and
  the ears stream; set it to match the action (run 2.1, rising jump y = -4, falling y = +4).
- `order: { narm: 30 }` draws the near arm in front of the head; `{ tail: 8 }` puts the tail in front
  of the near leg, and so on (defaults are in `rig.js`, `Z`).
- `touch: [[x, y, 'M'], ...]` on a frame repaints single body pixels, for final cleanup only.

## Animation definition

    { name, title, loop, ms (default frame time), ground (true if every frame is grounded),
      vel, speed (px/s for foot-slide checking of loops), power, headJump,
      frames: [ { ms, pose: {...}, ground, vel, fx: (back, front) => { ...; return { back, front }; } } ] }

`fx` receives two empty `Fx` canvases (behind and in front of Soot). Draw with palette characters
'1' (hottest / lightest) to '5' (darkest) which take on the power's colours, or 'S','L','s' for the
scarf colours. Effects must be designed pixel shapes (tapered arcs, tongues, shards, puffs with a
light side and a dark side), never random noise, soft blur or plain rectangles.

## See your work

    node tools/art/preview.js <name...> --scale 8 --cols 4 --out <your folder>/x.png
    node tools/art/dump.js <name> <frame>      exact pixels as text

Then open the PNG and really look at every frame on both backgrounds. The preview also runs
automatic checks; the result must be "problems: 0".

## What good looks like

1. Clear silhouette: you can name the action from the black shape alone.
2. Strong key poses, then breakdowns: anticipation, action, follow-through, settle. Timing sells
   weight: hold the key poses longer, make fast actions few and quick (30 to 60 ms).
3. Two ears, two arms, two legs, one tail in every frame, attached in sensible places and bending
   the right way. If the far limbs are hidden, that must be natural for the pose.
4. No popping: each frame flows into the next and the last flows into the first when looping.
5. Feet are planted exactly or clearly in the air. No sliding.
6. The face fits the action: use eye and mouth shapes with intent and keep them readable.
7. No muddle: if limbs melt into a dark lump, change the pose until each reads.

## Added after the first review

- `scarfover: 1` (frame or whole animation): the scarf tail is drawn across the cotton tail instead of behind it.
- `noscarf: 1`: no scarf tail at all (he is underground).
- `edge`: bright effect pixels get a one-pixel dark line on the back layer automatically (default `'5'`). `edge: false` turns it off.
- `fx: (back, front, scene) => ({ back, front, scene })`: `scene` is for props he touches (the vine). The game leaves it out.
- `loopFrom: n`: frames before index n play once as an intro, then the rest loops.
- Scarf glow is live: the lit side of its outline shines. It adds no pixels, so do not draw glow yourself.
- Leaf greens for scenery: `G` lit, `H` mid, `J` shade.
- A clip that ends a whole turn round (somersault) is fine: full turns are forgotten when the next animation starts.
