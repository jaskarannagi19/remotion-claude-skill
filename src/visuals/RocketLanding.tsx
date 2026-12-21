import React from 'react';
import {AbsoluteFill, Easing, interpolate, interpolateColors, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Theme, VisualScene} from '../types';

// A generic orbital-class booster flying a propulsive return:
// separation → flip → boostback → grid fins → entry burn → steering → landing burn → touchdown.
// Everything is drawn in a 1920x1080 world; vertical renders crop the sides (slice).

const W = 44; // booster width
const L = 440; // booster length
const K = 0.85; // booster scale on screen
const LEG = 120;
const NOZZLE_Y = L / 2 + 18;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = {...clamp, easing: Easing.inOut(Easing.cubic)};
const out = {...clamp, easing: Easing.out(Easing.cubic)};

const rand = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

// Engine plume in booster-local coordinates (points along +y, out of the engines)
const Plume: React.FC<{t: number; power: number; id: string}> = ({t, power, id}) => {
  if (power <= 0.01) return null;
  const flicker = 1 + 0.08 * Math.sin(t * 50) + 0.05 * Math.sin(t * 83);
  const len = 280 * power * flicker;
  const y0 = NOZZLE_Y;
  return (
    <g opacity={Math.min(1, power * 1.5)}>
      <defs>
        <linearGradient id={`pl-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6D6" />
          <stop offset="0.25" stopColor="#FFC24A" />
          <stop offset="0.7" stopColor="#FF6A1A" stopOpacity="0.7" />
          <stop offset="1" stopColor="#FF3D00" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`M -20 ${y0} Q -38 ${y0 + len * 0.45} 0 ${y0 + len} Q 38 ${y0 + len * 0.45} 20 ${y0} Z`}
        fill={`url(#pl-${id})`}
      />
      <path
        d={`M -9 ${y0} Q -14 ${y0 + len * 0.25} 0 ${y0 + len * 0.45} Q 14 ${y0 + len * 0.25} 9 ${y0} Z`}
        fill="#FFFFFF"
        opacity={0.85}
      />
    </g>
  );
};

const Booster: React.FC<{t: number; fins: number; legs: number; soot: number}> = ({t, fins, legs, soot}) => {
  // leg angle: π = folded up along the body, 0.62 rad = deployed outward/down
  const a = interpolate(legs, [0, 1], [Math.PI, 0.62]);
  const pivotY = L / 2 - 12;
  const leg = (side: 1 | -1) => {
    const px = (side * W) / 2;
    const fx = px + side * Math.sin(a) * LEG;
    const fy = pivotY + Math.cos(a) * LEG;
    return (
      <g key={side}>
        <line x1={px} y1={pivotY} x2={fx} y2={fy} stroke="#2A2E38" strokeWidth={9} strokeLinecap="round" />
        <line x1={px} y1={pivotY - 70} x2={(px + fx) / 2} y2={(pivotY + fy) / 2} stroke="#3A3F4B" strokeWidth={4} />
        <rect x={fx - 12} y={fy - 3} width={24} height={6} rx={3} fill="#2A2E38" />
      </g>
    );
  };
  const finW = 30 * fins;
  return (
    <g>
      <defs>
        <linearGradient id="body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#E3E6EC" />
          <stop offset="1" stopColor="#B9BEC9" />
        </linearGradient>
        <linearGradient id="soot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stopColor="#1A1A1A" stopOpacity="0" />
          <stop offset="1" stopColor="#1A1A1A" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {/* legs behind body */}
      {leg(-1)}
      {leg(1)}
      {/* body */}
      <rect x={-W / 2} y={-L / 2} width={W} height={L} fill="url(#body)" />
      <rect x={-W / 2} y={-L / 2} width={W} height={L} fill="url(#soot)" opacity={soot} />
      {/* interstage */}
      <rect x={-W / 2} y={-L / 2} width={W} height={52} fill="#1C1F26" />
      {/* grid fins (fold out from the interstage) */}
      {fins > 0.02
        ? ([-1, 1] as const).map((s) => (
            <g key={s}>
              <rect
                x={s === 1 ? W / 2 : -W / 2 - finW}
                y={-L / 2 + 14}
                width={finW}
                height={24}
                fill="none"
                stroke="#4A505E"
                strokeWidth={3}
              />
              {[1, 2, 3].map((k) => (
                <line
                  key={k}
                  x1={s === 1 ? W / 2 + (finW * k) / 4 : -W / 2 - (finW * k) / 4}
                  y1={-L / 2 + 14}
                  x2={s === 1 ? W / 2 + (finW * k) / 4 : -W / 2 - (finW * k) / 4}
                  y2={-L / 2 + 38}
                  stroke="#4A505E"
                  strokeWidth={2}
                />
              ))}
            </g>
          ))
        : null}
      {/* engine section */}
      <path d={`M ${-W / 2} ${L / 2} L ${W / 2} ${L / 2} L ${W / 2 - 4} ${NOZZLE_Y - 6} L ${-W / 2 + 4} ${NOZZLE_Y - 6} Z`} fill="#2A2E38" />
      {[-13, 0, 13].map((x) => (
        <path key={x} d={`M ${x - 5} ${NOZZLE_Y - 6} L ${x + 5} ${NOZZLE_Y - 6} L ${x + 7} ${NOZZLE_Y} L ${x - 7} ${NOZZLE_Y} Z`} fill="#555B68" />
      ))}
    </g>
  );
};

const SecondStage: React.FC = () => (
  <g>
    <rect x={-W / 2} y={-150} width={W} height={150} fill="#EEF0F4" />
    <path d={`M ${-W / 2} -150 Q ${-W / 2} -235 0 -255 Q ${W / 2} -235 ${W / 2} -150 Z`} fill="#F7F8FA" />
    <rect x={-6} y={0} width={12} height={14} fill="#555B68" />
  </g>
);

export const RocketLanding: React.FC<{scene: VisualScene; theme: Theme}> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const vertical = height > width;
  const u = Math.min(width, height) / 1080;
  const t = frame / fps;

  // --- booster state over time ---
  const steer = interpolate(t, [12, 13, 16, 17], [0, 1, 1, 0], clamp) * 4 * Math.sin((t - 12) * 2.2);
  const angle =
    interpolate(t, [0, 3, 4.6, 6.2, 7.6], [30, 30, -90, -90, 0], io) + steer;
  // vertical crops the sides: slide the sideways booster so body + flame stay in frame
  const bx =
    960 +
    (vertical
      ? interpolate(t, [3.5, 4.6, 6.2, 7.6], [0, -140, -140, 0], io)
      : interpolate(t, [0, 3, 6.2, 9], [0, 0, 40, 0], io));
  const START_Y = 620; // low enough to clear the title
  const by =
    t < 16
      ? interpolate(t, [3, 6], [START_Y, 470], io)
      : interpolate(t, [16, 20], [470, 900 - K * (L / 2 - 12 + Math.cos(0.62) * LEG)], out);
  const fins = interpolate(t, [7.6, 8.6], [0, 1], out);
  const legs = interpolate(t, [18, 19], [0, 1], out);
  const soot = interpolate(t, [9, 12], [0, 0.55], clamp);

  const boostback = interpolate(t, [4.6, 4.9, 6.0, 6.2], [0, 1, 1, 0], clamp);
  const entry = interpolate(t, [9, 9.3, 11.7, 12], [0, 1, 1, 0], clamp);
  const landing = interpolate(t, [16, 16.3, 19.9, 20.15], [0, 1, 0.75, 0], clamp);
  const power = Math.max(boostback * 0.8, entry, landing);
  const heat = interpolate(t, [9, 10.5, 12, 13], [0, 1, 1, 0], clamp);

  // --- second stage ---
  const sep = interpolate(t, [1, 3.2], [0, 1500], {...clamp, easing: Easing.in(Easing.quad)});
  const rad30 = (30 * Math.PI) / 180;
  const ssDist = L / 2 + 6 + sep;
  const ssX = 960 + Math.sin(rad30) * ssDist * K;
  const ssY = START_Y - Math.cos(rad30) * ssDist * K;
  const ssPlume = interpolate(t, [1.6, 1.9], [0, 0.8], clamp);

  // --- world ---
  const sky = interpolateColors(t, [0, 8, 12, 16, 20], ['#03050C', '#05091A', '#1B3B6F', '#5FA3E0', '#A9D3F5']);
  const starsOpacity = interpolate(t, [8, 12], [1, 0], clamp);
  const starDX = interpolate(t, [0, 3, 6], [0, -220, -260], io);
  const starDY = interpolate(t, [0, 3, 6, 10], [0, 160, 190, 120], io);
  const cloudShift = interpolate(t, [10, 16, 20], [0, -2700, -3050], out);
  const groundY = interpolate(t, [14, 20], [1600, 900], out);

  // cold-gas puffs during the flip
  const puffs = t > 3 && t < 4.8
    ? [0, 1, 2, 3, 4].map((i) => {
        const p = ((t - 3) * 3 + i * 0.2) % 1;
        return {p, side: i % 2 ? 1 : -1};
      })
    : [];

  // touchdown dust
  const dust = t > 19.6 ? interpolate(t, [19.6, 23], [0, 1], clamp) : 0;

  // captions
  const caps = scene.captions ?? [];
  let ci = -1;
  caps.forEach((c, i) => {
    if (t >= c.at) ci = i;
  });
  const cap = ci >= 0 ? caps[ci] : null;
  const capIn = cap ? interpolate(t, [cap.at, cap.at + 0.35], [0, 1], out) : 0;

  return (
    <AbsoluteFill style={{backgroundColor: sky, fontFamily: theme.font}}>
      <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{width: '100%', height: '100%'}}>
        {/* stars */}
        <g opacity={starsOpacity}>
          {Array.from({length: 140}).map((_, i) => {
            const x = ((rand(i) * 2400 + starDX) % 2400 + 2400) % 2400 - 240;
            const y = ((rand(i + 500) * 1400 + starDY) % 1400 + 1400) % 1400 - 160;
            return <circle key={i} cx={x} cy={y} r={rand(i + 900) * 1.8 + 0.6} fill="#FFFFFF" opacity={0.4 + rand(i + 77) * 0.6} />;
          })}
        </g>
        {/* earth limb during the high-altitude part */}
        <ellipse cx={960} cy={interpolate(t, [0, 10], [2350, 2900], clamp)} rx={2600} ry={1300} fill="#1E5AA8" opacity={starsOpacity * 0.55} />
        {/* clouds rushing up as it falls */}
        <g opacity={interpolate(t, [9.5, 11], [0, 1], clamp)}>
          {Array.from({length: 16}).map((_, i) => {
            const cx = rand(i + 40) * 1920;
            const cy = 1250 + i * 170 + cloudShift;
            const r = 70 + rand(i + 3) * 90;
            return (
              <g key={i} opacity={0.85}>
                <ellipse cx={cx} cy={cy} rx={r * 2.2} ry={r * 0.55} fill="#FFFFFF" />
                <ellipse cx={cx + r * 0.6} cy={cy - r * 0.3} rx={r} ry={r * 0.5} fill="#FFFFFF" />
              </g>
            );
          })}
        </g>

        {/* second stage flying away */}
        {t < 4.5 ? (
          <g transform={`translate(${ssX} ${ssY}) rotate(30) scale(${K})`}>
            <Plume t={t + 1.7} power={ssPlume} id="ss" />
            <SecondStage />
          </g>
        ) : null}
        {/* booster */}
        <g transform={`translate(${bx} ${by}) rotate(${angle}) scale(${K})`}>
          {heat > 0 ? (
            <g>
              <defs>
                <radialGradient id="heat">
                  <stop offset="0" stopColor="#FFB347" stopOpacity="0.9" />
                  <stop offset="1" stopColor="#FF5A00" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx={0} cy={NOZZLE_Y + 20} rx={150} ry={110} fill="url(#heat)" opacity={heat * 0.8} />
            </g>
          ) : null}
          <Plume t={t} power={power} id="bo" />
          <Booster t={t} fins={fins} legs={legs} soot={soot} />
          {puffs.map((pf, i) => (
            <circle
              key={i}
              cx={pf.side * (W / 2 + pf.p * 60)}
              cy={-L / 2 + 60}
              r={6 + pf.p * 18}
              fill="#FFFFFF"
              opacity={(1 - pf.p) * 0.8}
            />
          ))}
        </g>
        {/* ground drawn over the booster so the plume stops at the surface */}
        <rect x={-200} y={groundY} width={2400} height={900} fill="#2E6B4F" />
        <rect x={-200} y={groundY} width={2400} height={14} fill="#3F8A66" />
        <ellipse cx={960} cy={groundY + 4} rx={230} ry={22} fill="#C9CDD4" />
        <ellipse cx={960} cy={groundY + 4} rx={150} ry={13} fill="none" stroke="#F2F3F5" strokeWidth={6} />
        {/* flame spreading over the pad */}
        <ellipse cx={960} cy={groundY - 4} rx={60 + 160 * landing * interpolate(groundY, [900, 1100], [1, 0], clamp)} ry={14} fill="#FFB347" opacity={landing * interpolate(groundY, [900, 1100], [0.9, 0], clamp)} />
        {/* touchdown dust */}
        {dust > 0
          ? [-1, 1].map((s) =>
              [0, 1, 2].map((k) => (
                <ellipse
                  key={`${s}${k}`}
                  cx={960 + s * (80 + dust * (180 + k * 90))}
                  cy={900 - 10 - k * 8}
                  rx={40 + dust * (60 + k * 30)}
                  ry={18 + dust * 22}
                  fill="#D8D2C4"
                  opacity={(1 - dust) * 0.8}
                />
              ))
            )
          : null}
      </svg>

      {/* phase tracker */}
      <div style={{position: 'absolute', top: 60 * u, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 16 * u}}>
        {caps.map((_, i) => (
          <div
            key={i}
            style={{
              width: (i === ci ? 54 : 16) * u,
              height: 16 * u,
              borderRadius: 999,
              background: i <= ci ? theme.accent : 'rgba(255,255,255,0.35)',
            }}
          />
        ))}
      </div>

      {/* title (first seconds) */}
      {scene.title ? (
        <div
          style={{
            position: 'absolute',
            top: 110 * u,
            width: '100%',
            textAlign: 'center',
            color: '#FFFFFF',
            fontSize: (vertical ? 76 : 84) * u,
            fontWeight: 900,
            opacity: interpolate(t, [0.2, 0.6, 2.6, 3], [0, 1, 1, 0], clamp),
            textShadow: '0 4px 24px rgba(0,0,0,0.6)',
            padding: `0 ${60 * u}px`,
          }}
        >
          {scene.title}
        </div>
      ) : null}

      {/* caption */}
      {cap ? (
        <div
          style={{
            position: 'absolute',
            left: vertical ? 50 * u : 90 * u,
            right: vertical ? 50 * u : undefined,
            ...(vertical ? {top: 130 * u} : {bottom: 90 * u}),
            opacity: capIn,
            transform: `translateY(${interpolate(capIn, [0, 1], [30, 0])}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 26 * u,
            background: 'rgba(8,12,24,0.78)',
            borderLeft: `${10 * u}px solid ${theme.accent}`,
            borderRadius: 18 * u,
            padding: `${24 * u}px ${36 * u}px`,
            color: '#FFFFFF',
            maxWidth: vertical ? undefined : 860 * u,
          }}
        >
          <div style={{fontSize: 64 * u, fontWeight: 900, color: theme.accent}}>{ci + 1}</div>
          <div style={{fontSize: 44 * u, fontWeight: 700, lineHeight: 1.2}}>{cap.text}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
