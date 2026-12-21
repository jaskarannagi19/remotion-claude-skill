export type Theme = {
  bg: string;
  fg: string;
  accent: string;
  muted: string;
  font: string;
};

type Base = {seconds: number};

export type TitleScene = Base & {type: 'title'; title: string; subtitle?: string};
export type BulletsScene = Base & {type: 'bullets'; heading: string; items: string[]};
export type StatScene = Base & {
  type: 'stat';
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
};
export type FlowScene = Base & {type: 'flow'; heading?: string; steps: string[]};
export type CompareScene = Base & {
  type: 'compare';
  heading: string;
  left: {label: string; points: string[]};
  right: {label: string; points: string[]};
};
export type OutroScene = Base & {type: 'outro'; title: string; cta?: string};
// A drawn, animated visual from src/visuals (the real object, not text)
export type VisualScene = Base & {
  type: 'visual';
  name: string;
  title?: string;
  captions?: {at: number; text: string}[];
};

export type Scene =
  | TitleScene
  | BulletsScene
  | StatScene
  | FlowScene
  | CompareScene
  | OutroScene
  | VisualScene;

export type VideoSpec = {
  format: 'landscape' | 'vertical';
  fps?: number;
  theme: Theme;
  scenes: Scene[];
};

export const DEFAULT_FPS = 30;

export const sizeFor = (format: VideoSpec['format']) =>
  format === 'vertical' ? {width: 1080, height: 1920} : {width: 1920, height: 1080};
