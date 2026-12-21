// Checks src/video.json against the scene schema and prints readable errors.
import {existsSync, readFileSync} from 'node:fs';

const path = new URL('../src/video.json', import.meta.url);
let spec;
try {
  spec = JSON.parse(readFileSync(path, 'utf8'));
} catch (e) {
  console.error(`video.json is not valid JSON: ${e.message}`);
  process.exit(1);
}

const errors = [];
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isStrArr = (v) => Array.isArray(v) && v.length > 0 && v.every(isStr);

if (!['landscape', 'vertical'].includes(spec.format)) errors.push('format must be "landscape" or "vertical"');
for (const k of ['bg', 'fg', 'accent', 'muted', 'font']) {
  if (!isStr(spec.theme?.[k])) errors.push(`theme.${k} is required`);
}
if (!Array.isArray(spec.scenes) || spec.scenes.length === 0) errors.push('scenes must be a non-empty array');

const limits = {flow: 6, bullets: 5};
(spec.scenes ?? []).forEach((s, i) => {
  const at = `scenes[${i}] (${s?.type})`;
  if (!(typeof s?.seconds === 'number' && s.seconds >= 1.5 && s.seconds <= 60)) errors.push(`${at}: seconds must be 1.5–60`);
  switch (s?.type) {
    case 'title':
      if (!isStr(s.title)) errors.push(`${at}: title required`);
      break;
    case 'bullets':
      if (!isStr(s.heading)) errors.push(`${at}: heading required`);
      if (!isStrArr(s.items)) errors.push(`${at}: items must be non-empty strings`);
      else if (s.items.length > limits.bullets) errors.push(`${at}: at most ${limits.bullets} items`);
      break;
    case 'stat':
      if (typeof s.value !== 'number') errors.push(`${at}: value must be a number`);
      if (!isStr(s.label)) errors.push(`${at}: label required`);
      break;
    case 'flow':
      if (!isStrArr(s.steps)) errors.push(`${at}: steps must be non-empty strings`);
      else if (s.steps.length < 2 || s.steps.length > limits.flow) errors.push(`${at}: 2–${limits.flow} steps`);
      break;
    case 'compare':
      if (!isStr(s.heading)) errors.push(`${at}: heading required`);
      for (const side of ['left', 'right']) {
        if (!isStr(s[side]?.label)) errors.push(`${at}: ${side}.label required`);
        if (!isStrArr(s[side]?.points)) errors.push(`${at}: ${side}.points must be non-empty strings`);
      }
      break;
    case 'outro':
      if (!isStr(s.title)) errors.push(`${at}: title required`);
      break;
    case 'visual':
      if (!isStr(s.name)) errors.push(`${at}: name required`);
      else if (!existsSync(new URL(`../src/visuals/${s.name}.tsx`, import.meta.url)))
        errors.push(`${at}: no file src/visuals/${s.name}.tsx`);
      (s.captions ?? []).forEach((c, k) => {
        if (typeof c?.at !== 'number' || c.at < 0 || c.at >= s.seconds) errors.push(`${at}: captions[${k}].at must be within the scene`);
        if (!isStr(c?.text)) errors.push(`${at}: captions[${k}].text required`);
      });
      break;
    default:
      errors.push(`${at}: unknown type; use title, bullets, stat, flow, compare, outro or visual`);
  }
});

if (errors.length) {
  console.error('video.json has problems:\n- ' + errors.join('\n- '));
  process.exit(1);
}
const total = spec.scenes.reduce((t, s) => t + s.seconds, 0);
console.log(`video.json OK: ${spec.scenes.length} scenes, ${total}s, ${spec.format}`);
