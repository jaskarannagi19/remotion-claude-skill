---
name: explainer-video
description: Turn a topic or script into an animated explainer video (MP4) with Remotion, without manual editing. Use when the user asks to make, render or change an explainer, animated video, Short or motion-graphics video in this project.
---

# Explainer video from a prompt

This project renders animated explainers from one file: `src/video.json`.
You write that file; Remotion turns it into an MP4. Never edit video by hand.

## Steps

1. **Plan the story.** Hook first, one idea per scene, 25–60 s total unless the user gives a length.
   Facts must be correct; if unsure about a number, leave it out rather than guess.
2. **Write `src/video.json`** using only the scene types below. Keep text short:
   headings ≤ 6 words, bullets ≤ 8 words, flow steps ≤ 3 words.
3. **Validate:** `npm run validate`. Fix every error it prints before rendering.
4. **Check frames:** render one still from the middle of each scene, for example
   `npx remotion still Explainer out/check.png --frame=<N>` (N = frame number, 30 fps),
   and look at it. Fix overflow or crowding by shortening text or splitting the scene.
5. **Render:**
   - YouTube (16:9): `npm run render` → `out/explainer.mp4`
   - Shorts/Reels (9:16): `npm run render:vertical` → `out/explainer-vertical.mp4`
6. Tell the user the output path and total length.

## File format

```json
{
  "format": "landscape | vertical",
  "fps": 30,
  "theme": {"bg": "#0B1020", "fg": "#F5F7FF", "accent": "#FF7A1A", "muted": "#8A93B2", "font": "Inter, Helvetica, Arial, sans-serif"},
  "scenes": [ ... ]
}
```

Every scene has `"seconds"` (1.5–20). Scene types:

| type | fields | use for |
| --- | --- | --- |
| `title` | `title`, `subtitle?` | opening hook |
| `stat` | `value` (number), `prefix?`, `suffix?`, `label` | one big number that counts up |
| `flow` | `heading?`, `steps` (2–6) | a process, left→right (top→down in vertical) |
| `bullets` | `heading`, `items` (≤ 5) | reasons, tips, facts |
| `compare` | `heading`, `left`/`right` = `{label, points[]}` | before/after, A vs B (right side is highlighted) |
| `outro` | `title`, `cta?` | ending and call to action |
| `visual` | `name`, `title?`, `captions?` = `[{at, text}]` | the real object animated (see below) |

Timing guide: about 1.2 s per bullet or flow step, plus 1.5 s to read the heading.

## Show the thing itself, not text about it

When the topic is a physical object or process (a rocket, an engine, a reactor, the heart),
the main scene must be a `visual`: the object drawn in SVG and animated step by step,
with short captions. Text scenes are only for the opening or the outro.

To make a new visual:

1. Create `src/visuals/<Name>.tsx`. Copy the structure of `RocketLanding.tsx`:
   - draw in a 1920x1080 world `<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">`
   - work out every part's state from `t = frame / fps` with `interpolate` and easing
     (angles, positions, flames, moving parts, colours of the background)
   - keep the main object near the centre so vertical (9:16) renders still show it
   - read captions from `scene.captions` and show the current one
2. Register it in `src/visuals/index.ts` under the same name as the file.
3. In `video.json`, use `{"type": "visual", "name": "<Name>", "seconds": N, "captions": [...]}`.
   Each caption's `at` is seconds from the start of that scene, and must match when that step happens in the animation.
4. Run `npx tsc -p .` and `npm run validate`, then check stills at every caption time in both formats
   (`--props='{"format":"vertical"}'`). Fix anything cut off, overlapping or mistimed before rendering.

## Changing the look

- Colours and font: edit `theme` only.
- A new scene type: add its type in `src/types.ts`, a component in `src/scenes/Scenes.tsx`,
  a case in `SceneView`, and a check in `scripts/validate.mjs`. Then update the table above.
