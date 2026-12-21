import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, pop, sceneOpacity} from '../anim';
import {visuals} from '../visuals';
import type {
  BulletsScene,
  CompareScene,
  FlowScene,
  OutroScene,
  Scene,
  StatScene,
  Theme,
  TitleScene,
} from '../types';

type Props<S> = {scene: S; theme: Theme};

const useLayout = () => {
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const vertical = height > width;
  // Base unit scales text with the frame's short side
  const u = Math.min(width, height) / 1080;
  return {vertical, u, fps, durationInFrames, width, height};
};

const Frame: React.FC<{theme: Theme; children: React.ReactNode}> = ({theme, children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, u} = useLayout();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bg,
        color: theme.fg,
        fontFamily: theme.font,
        padding: 110 * u,
        justifyContent: 'center',
        opacity: sceneOpacity(frame, durationInFrames),
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const Heading: React.FC<{text: string; theme: Theme}> = ({text, theme}) => {
  const frame = useCurrentFrame();
  const {fps, u} = useLayout();
  return (
    <div style={{...enter(frame, fps, 0), fontSize: 78 * u, fontWeight: 800, marginBottom: 60 * u}}>
      {text}
      <div
        style={{
          height: 10 * u,
          width: `${interpolate(pop(frame, fps, 6), [0, 1], [0, 22])}%`,
          background: theme.accent,
          borderRadius: 6 * u,
          marginTop: 22 * u,
        }}
      />
    </div>
  );
};

const Title: React.FC<Props<TitleScene>> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, u} = useLayout();
  const s = pop(frame, fps, 0);
  return (
    <Frame theme={theme}>
      <div style={{textAlign: 'center'}}>
        <div
          style={{
            fontSize: 120 * u,
            fontWeight: 900,
            lineHeight: 1.05,
            transform: `scale(${interpolate(s, [0, 1], [0.8, 1])})`,
            opacity: s,
          }}
        >
          {scene.title}
        </div>
        {scene.subtitle ? (
          <div style={{...enter(frame, fps, 12), fontSize: 52 * u, color: theme.accent, marginTop: 40 * u, fontWeight: 600}}>
            {scene.subtitle}
          </div>
        ) : null}
      </div>
    </Frame>
  );
};

const Bullets: React.FC<Props<BulletsScene>> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, u, durationInFrames} = useLayout();
  // Spread bullets across the first ~60% of the scene
  const gap = Math.max(8, Math.floor((durationInFrames * 0.6) / Math.max(1, scene.items.length)));
  return (
    <Frame theme={theme}>
      <Heading text={scene.heading} theme={theme} />
      {scene.items.map((item, i) => (
        <div
          key={i}
          style={{
            ...enter(frame, fps, 10 + i * gap, 30),
            display: 'flex',
            alignItems: 'center',
            fontSize: 60 * u,
            marginBottom: 36 * u,
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: 28 * u,
              height: 28 * u,
              borderRadius: '50%',
              background: theme.accent,
              marginRight: 36 * u,
              flexShrink: 0,
            }}
          />
          {item}
        </div>
      ))}
    </Frame>
  );
};

const Stat: React.FC<Props<StatScene>> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, u, durationInFrames} = useLayout();
  const t = interpolate(frame, [0, durationInFrames * 0.5], [0, 1], {extrapolateRight: 'clamp'});
  const eased = 1 - Math.pow(1 - t, 3);
  const decimals = Number.isInteger(scene.value) ? 0 : 1;
  const shown = (scene.value * eased).toFixed(decimals);
  return (
    <Frame theme={theme}>
      <div style={{textAlign: 'center'}}>
        <div style={{fontSize: 260 * u, fontWeight: 900, color: theme.accent, lineHeight: 1}}>
          {scene.prefix ?? ''}
          {shown}
          {scene.suffix ?? ''}
        </div>
        <div style={{...enter(frame, fps, 10), fontSize: 60 * u, marginTop: 40 * u, fontWeight: 600}}>
          {scene.label}
        </div>
      </div>
    </Frame>
  );
};

const Flow: React.FC<Props<FlowScene>> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, u, vertical, durationInFrames} = useLayout();
  const n = scene.steps.length;
  const gap = Math.max(8, Math.floor((durationInFrames * 0.65) / Math.max(1, n)));
  return (
    <Frame theme={theme}>
      {scene.heading ? <Heading text={scene.heading} theme={theme} /> : null}
      <div
        style={{
          display: 'flex',
          flexDirection: vertical ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0,
        }}
      >
        {scene.steps.map((step, i) => {
          const p = pop(frame, fps, 8 + i * gap);
          const arrow = pop(frame, fps, 8 + i * gap + gap * 0.5);
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  opacity: p,
                  transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`,
                  border: `${5 * u}px solid ${theme.accent}`,
                  borderRadius: 24 * u,
                  padding: `${28 * u}px ${30 * u}px`,
                  fontSize: (vertical ? 52 : 50) * u,
                  fontWeight: 700,
                  textAlign: 'center',
                  width: vertical ? 720 * u : undefined,
                  flex: vertical ? undefined : 1,
                  background: 'rgba(255,255,255,0.04)',
                }}
              >
                <div style={{color: theme.muted, fontSize: (vertical ? 34 : 28) * u, marginBottom: 8 * u}}>
                  {i + 1}
                </div>
                {step}
              </div>
              {i < n - 1 ? (
                <div
                  style={{
                    opacity: arrow,
                    color: theme.accent,
                    fontSize: 64 * u,
                    fontWeight: 900,
                    margin: vertical ? `${10 * u}px 0` : `0 ${14 * u}px`,
                    transform: vertical ? 'rotate(90deg)' : undefined,
                  }}
                >
                  →
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </div>
    </Frame>
  );
};

const Compare: React.FC<Props<CompareScene>> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, u, vertical} = useLayout();
  const col = (side: CompareScene['left'], delay: number, highlight: boolean) => (
    <div
      style={{
        ...enter(frame, fps, delay),
        flex: 1,
        borderRadius: 28 * u,
        padding: 50 * u,
        background: highlight ? theme.accent : 'rgba(255,255,255,0.06)',
        color: highlight ? theme.bg : theme.fg,
      }}
    >
      <div style={{fontSize: 62 * u, fontWeight: 900, marginBottom: 30 * u}}>{side.label}</div>
      {side.points.map((pt, i) => (
        <div key={i} style={{...enter(frame, fps, delay + 8 + i * 8, 20), fontSize: 46 * u, marginBottom: 20 * u, fontWeight: 600}}>
          {pt}
        </div>
      ))}
    </div>
  );
  return (
    <Frame theme={theme}>
      <Heading text={scene.heading} theme={theme} />
      <div style={{display: 'flex', flexDirection: vertical ? 'column' : 'row', gap: 50 * u}}>
        {col(scene.left, 8, false)}
        {col(scene.right, 30, true)}
      </div>
    </Frame>
  );
};

const Outro: React.FC<Props<OutroScene>> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, u} = useLayout();
  return (
    <Frame theme={theme}>
      <div style={{textAlign: 'center'}}>
        <div style={{...enter(frame, fps, 0), fontSize: 96 * u, fontWeight: 900}}>{scene.title}</div>
        {scene.cta ? (
          <div
            style={{
              ...enter(frame, fps, 14),
              display: 'inline-block',
              marginTop: 50 * u,
              fontSize: 54 * u,
              fontWeight: 700,
              background: theme.accent,
              color: theme.bg,
              padding: `${24 * u}px ${48 * u}px`,
              borderRadius: 999,
            }}
          >
            {scene.cta}
          </div>
        ) : null}
      </div>
    </Frame>
  );
};

export const SceneView: React.FC<{scene: Scene; theme: Theme}> = ({scene, theme}) => {
  switch (scene.type) {
    case 'title':
      return <Title scene={scene} theme={theme} />;
    case 'bullets':
      return <Bullets scene={scene} theme={theme} />;
    case 'stat':
      return <Stat scene={scene} theme={theme} />;
    case 'flow':
      return <Flow scene={scene} theme={theme} />;
    case 'compare':
      return <Compare scene={scene} theme={theme} />;
    case 'outro':
      return <Outro scene={scene} theme={theme} />;
    case 'visual': {
      const V = visuals[scene.name];
      if (!V) throw new Error(`Unknown visual "${scene.name}". Add it to src/visuals/index.ts`);
      return <V scene={scene} theme={theme} />;
    }
  }
};
