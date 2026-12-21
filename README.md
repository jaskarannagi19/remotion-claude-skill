# Claude Explainer Kit

Animated explainer videos from one prompt, with Claude Code + Remotion. No editing.

## Setup

```bash
npm install
npm run studio          # live preview in the browser
npm run render          # 16:9 → out/explainer.mp4
npm run render:vertical # 9:16 → out/explainer-vertical.mp4
```

Needs Node 18+.

## Make a video with Claude Code

Open Claude Code in this folder and ask:

> Make a 30 second explainer video on how a nuclear reactor makes electricity, then render it.

The skill in `.claude/skills/explainer-video/SKILL.md` tells Claude Code to write
`src/video.json`, validate it, check frames and render the MP4.

## How it works

- `src/video.json`: the whole video (scenes, timing, colours)
- `src/visuals/`: drawn, animated objects (example: `RocketLanding.tsx`, a booster flying its full return and landing)
- `src/scenes/Scenes.tsx`: text scene components (title, stat, flow, bullets, compare, outro)
- `scripts/validate.mjs`: catches mistakes before a render
