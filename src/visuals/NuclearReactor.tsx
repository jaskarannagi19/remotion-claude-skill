import React from 'react';
import {AbsoluteFill, Easing, interpolate, interpolateColors, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Theme, VisualScene} from '../types';

// A boiling-water reactor power plant, drawn as a schematic and brought to life step by step:
// fission in the fuel rods → water boils → steam spins the turbine → generator makes power
// → condenser + cooling tower turn steam back to water → pump returns it to the reactor.
// Landscape uses a 1920x1080 world; vertical uses its own 1080x1920 layout so the whole plant stays visible.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = {...clamp, easing: Easing.inOut(Easing.cubic)};
const out = {...clamp, easing: Easing.out(Easing.cubic)};

const WATER = '#3BA7FF';
const STEAM = '#E8EEF8';
const POWER = '#FFD84A';
const PIPE = '#2A3247';

// Timeline (seconds from scene start). Keep in step with the captions in video.json.
const T = {
  rods: 3.0, // control rods lift, fission starts
  boil: 7.0, // water boils
  steam: 8.5, // steam reaches the pipe
  turbine: 10.5, // turbine spins up
  power: 14.0, // electricity flows out
  cool: 18.0, // condenser + cooling tower
  pump: 22.0, // water returns to reactor
};

const rand = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

// rotation angle (deg) of something that ramps linearly from 0 to w deg/s between t0 and t1, then holds
const spin = (t: number, t0: number, t1: number, w: number) => {
  if (t <= t0) return 0;
  const r = t1 - t0;
  if (t <= t1) return (w * (t - t0) ** 2) / (2 * r);
  return (w * r) / 2 + w * (t - t1);
};

type P = {x: number; y: number};
type Layout = {
  view: string;
  reactor: P;
  turbine: P;
  generator: P;
  bulb: P;
  condenser: P;
  tower: P;
  pump: P;
  steamPipe: string;
  exhaustPipe: string;
  wire: string;
  coolHot: string; // condenser → tower
  coolCold: string; // tower → condenser
  returnA: string; // condenser → pump
  returnB: string; // pump → reactor
  groundY: number;
};

const LANDSCAPE: Layout = {
  view: '0 0 1920 1080',
  reactor: {x: 380, y: 520},
  turbine: {x: 900, y: 400},
  generator: {x: 1230, y: 400},
  bulb: {x: 1700, y: 300},
  condenser: {x: 900, y: 680},
  tower: {x: 1480, y: 760},
  pump: {x: 660, y: 660},
  steamPipe: 'M 380 340 L 380 200 L 760 200 L 760 400 L 790 400',
  exhaustPipe: 'M 900 510 L 900 620',
  wire: 'M 1340 400 L 1600 400 L 1600 300 L 1650 300',
  coolHot: 'M 1050 650 L 1250 650 L 1250 540 L 1440 540 L 1440 640',
  coolCold: 'M 1440 880 L 1440 900 L 1200 900 L 1200 715 L 1050 715',
  returnA: 'M 750 700 L 720 700 L 720 660 L 698 660',
  returnB: 'M 622 660 L 515 660',
  groundY: 960,
};

const VERTICAL: Layout = {
  view: '0 0 1080 1920',
  reactor: {x: 250, y: 830},
  turbine: {x: 640, y: 680},
  generator: {x: 920, y: 680},
  bulb: {x: 920, y: 450},
  condenser: {x: 640, y: 1020},
  tower: {x: 760, y: 1540},
  pump: {x: 450, y: 1240},
  steamPipe: 'M 250 650 L 250 520 L 520 520 L 520 680 L 530 680',
  exhaustPipe: 'M 640 790 L 640 960',
  wire: 'M 920 595 L 920 525',
  coolHot: 'M 790 990 L 1000 990 L 1000 1300 L 760 1300 L 760 1400',
  coolCold: 'M 860 1650 L 1050 1650 L 1050 1050 L 790 1050',
  returnA: 'M 490 1050 L 450 1050 L 450 1202',
  returnB: 'M 412 1240 L 365 1240 L 365 990',
  groundY: 1780,
};

// a pipe with a moving dashed flow on top
const Pipe: React.FC<{d: string; color: string; flow: number; t: number; speed?: number; w?: number; glow?: boolean}> = ({
  d,
  color,
  flow,
  t,
  speed = 160,
  w = 22,
  glow,
}) => (
  <g>
    <path d={d} fill="none" stroke={PIPE} strokeWidth={w + 10} strokeLinejoin="round" strokeLinecap="round" />
    <path d={d} fill="none" stroke={color} strokeOpacity={0.18 + 0.35 * flow} strokeWidth={w} strokeLinejoin="round" />
    {flow > 0.01 ? (
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={w * 0.45}
        strokeLinecap="round"
        strokeDasharray="18 30"
        strokeDashoffset={-t * speed}
        opacity={flow}
        style={glow ? {filter: `drop-shadow(0 0 8px ${color})`} : undefined}
      />
    ) : null}
  </g>
);

const Label: React.FC<{x: number; y: number; text: string; active: boolean; accent: string}> = ({x, y, text, active, accent}) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fontSize={30}
    fontWeight={800}
    fill={active ? accent : '#AAB3CF'}
    style={{letterSpacing: 1}}
  >
    {text}
  </text>
);

// glowing ring/rect that marks the part being explained
const Focus: React.FC<{x: number; y: number; w: number; h: number; on: number; color: string; t: number}> = ({x, y, w, h, on, color, t}) =>
  on > 0.01 ? (
    <rect
      x={x - w / 2}
      y={y - h / 2}
      width={w}
      height={h}
      rx={28}
      fill="none"
      stroke={color}
      strokeWidth={5}
      opacity={on * (0.65 + 0.35 * Math.sin(t * 5))}
      style={{filter: `drop-shadow(0 0 12px ${color})`}}
    />
  ) : null;

const Reactor: React.FC<{t: number; rodsUp: number; heat: number; boil: number; steam: number}> = ({t, rodsUp, heat, boil, steam}) => {
  const VW = 260; // vessel width
  const VH = 380; // vessel height
  const top = -VH / 2;
  const waterTop = top + 120;
  const water = interpolateColors(boil, [0, 1], ['#1E5FA8', '#3B8FE0']);
  const flicker = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7);
  const rodColor = interpolateColors(heat, [0, 0.5, 1], ['#59627A', '#FF7A1A', '#FFD27A']);
  const rodXs = [-90, -45, 0, 45, 90];
  const ctrlXs = [-67, -22, 22, 67];
  return (
    <g>
      {/* containment building */}
      <path d="M -190 260 L -190 -150 Q -190 -300 0 -300 Q 190 -300 190 -150 L 190 260 Z" fill="#1A2236" stroke="#3A4664" strokeWidth={6} />
      {/* pressure vessel */}
      <rect x={-VW / 2} y={top} width={VW} height={VH} rx={60} fill="#0E1424" stroke="#8C97B5" strokeWidth={8} />
      <clipPath id="vessel">
        <rect x={-VW / 2 + 6} y={top + 6} width={VW - 12} height={VH - 12} rx={54} />
      </clipPath>
      <g clipPath="url(#vessel)">
        {/* steam space */}
        <rect x={-VW / 2} y={top} width={VW} height={waterTop - top} fill={STEAM} opacity={0.08 + 0.4 * steam} />
        {/* water */}
        <rect x={-VW / 2} y={waterTop} width={VW} height={VH} fill={water} />
        {/* heat glow around the core */}
        <ellipse cx={0} cy={60} rx={150} ry={130} fill="#FF7A1A" opacity={heat * 0.35 * flicker} />
        {/* fuel rods */}
        {rodXs.map((x) => (
          <rect
            key={x}
            x={x - 11}
            y={-30}
            width={22}
            height={190}
            rx={6}
            fill={rodColor}
            style={heat > 0.2 ? {filter: `drop-shadow(0 0 ${10 * heat}px #FF9A3A)`} : undefined}
          />
        ))}
        {/* control rods slide up out of the core */}
        {ctrlXs.map((x) => (
          <rect key={x} x={x - 7} y={-30 - rodsUp * 170} width={14} height={180} fill="#161A22" stroke="#4A5266" strokeWidth={2} />
        ))}
        {/* neutrons zipping between rods */}
        {heat > 0.05
          ? Array.from({length: 14}).map((_, i) => {
              const p = (t * 1.6 + rand(i)) % 1;
              const a = rodXs[i % 5];
              const b = rodXs[(i + 1 + (i % 3)) % 5];
              const y = -10 + rand(i + 20) * 160;
              const x = interpolate(p, [0, 1], [a, b]);
              return <circle key={i} cx={x} cy={y + Math.sin(p * 6 + i) * 20} r={5} fill="#FFFFFF" opacity={heat * (1 - Math.abs(p - 0.5) * 1.6)} />;
            })
          : null}
        {/* boiling bubbles */}
        {boil > 0.01
          ? Array.from({length: 26}).map((_, i) => {
              const p = (t * (0.7 + rand(i) * 0.6) + rand(i + 50)) % 1;
              const x = -VW / 2 + 25 + rand(i + 9) * (VW - 50);
              const y = interpolate(p, [0, 1], [VH / 2 - 20, waterTop + 6]);
              return <circle key={i} cx={x} cy={y} r={4 + p * 7} fill="none" stroke="#DDF0FF" strokeWidth={3} opacity={boil * (0.4 + 0.6 * p)} />;
            })
          : null}
        {/* steam swirl above the water */}
        {steam > 0.01
          ? Array.from({length: 8}).map((_, i) => {
              const p = (t * 0.6 + i / 8) % 1;
              const x = -80 + (i % 4) * 55 + Math.sin(t * 2 + i) * 10;
              const y = interpolate(p, [0, 1], [waterTop, top + 20]);
              return <circle key={i} cx={x} cy={y} r={14 + p * 14} fill={STEAM} opacity={steam * (1 - p) * 0.8} />;
            })
          : null}
      </g>
      {/* control rod drive housing */}
      <rect x={-60} y={top - 28} width={120} height={28} rx={8} fill="#4A5266" />
    </g>
  );
};

const Turbine: React.FC<{angle: number; speed: number}> = ({angle, speed}) => (
  <g>
    <rect x={-115} y={-115} width={230} height={230} rx={40} fill="#1A2236" stroke="#8C97B5" strokeWidth={6} />
    <circle r={90} fill="#0E1424" />
    {/* motion blur ring when fast */}
    <circle r={78} fill="none" stroke={STEAM} strokeWidth={30} opacity={0.12 * speed} />
    <g transform={`rotate(${angle})`}>
      {Array.from({length: 10}).map((_, i) => (
        <path key={i} transform={`rotate(${i * 36})`} d="M 0 -14 C 30 -40 40 -70 18 -86 L 4 -86 C 16 -60 8 -36 -6 -14 Z" fill="#C9D2E8" />
      ))}
      <circle r={20} fill="#8C97B5" />
      <circle r={8} fill="#1A2236" />
    </g>
  </g>
);

const Generator: React.FC<{angle: number; charge: number; t: number}> = ({angle, charge, t}) => (
  <g>
    <rect x={-110} y={-85} width={220} height={170} rx={30} fill="#1A2236" stroke="#8C97B5" strokeWidth={6} />
    {/* copper coils */}
    {[-1, 1].map((s) => (
      <g key={s}>
        {[0, 1, 2, 3, 4].map((k) => (
          <rect key={k} x={s * 62 - 14} y={-52 + k * 22} width={28} height={14} rx={5} fill="#C8742E" />
        ))}
      </g>
    ))}
    {/* spinning magnet */}
    <g transform={`rotate(${angle})`}>
      <rect x={-12} y={-45} width={24} height={45} fill="#E5484D" />
      <rect x={-12} y={0} width={24} height={45} fill="#3B82F6" />
      <text x={0} y={-16} textAnchor="middle" fontSize={20} fontWeight={900} fill="#FFFFFF">
        N
      </text>
      <text x={0} y={34} textAnchor="middle" fontSize={20} fontWeight={900} fill="#FFFFFF">
        S
      </text>
    </g>
    {/* coil glow + sparks */}
    {charge > 0.01 ? (
      <g opacity={charge}>
        <rect x={-110} y={-85} width={220} height={170} rx={30} fill={POWER} opacity={0.08 + 0.06 * Math.sin(t * 20)} />
        {[0, 1, 2].map((k) => {
          const a = t * 9 + k * 2.1;
          const x = Math.cos(a) * 70;
          const y = Math.sin(a * 1.3) * 50;
          return <path key={k} d={`M ${x} ${y} l 10 -14 l -4 12 l 12 -4 l -14 18 l 4 -12 Z`} fill={POWER} />;
        })}
      </g>
    ) : null}
  </g>
);

const Bulb: React.FC<{on: number; t: number}> = ({on, t}) => (
  <g>
    {on > 0.01
      ? Array.from({length: 10}).map((_, i) => (
          <line
            key={i}
            transform={`rotate(${i * 36})`}
            x1={0}
            y1={-70}
            x2={0}
            y2={-70 - 22 * on * (0.85 + 0.15 * Math.sin(t * 8 + i))}
            stroke={POWER}
            strokeWidth={6}
            strokeLinecap="round"
            opacity={on}
          />
        ))
      : null}
    <circle r={50} fill={interpolateColors(on, [0, 1], ['#3A4256', POWER])} style={on > 0.1 ? {filter: `drop-shadow(0 0 ${30 * on}px ${POWER})`} : undefined} />
    <path d="M -14 10 L -6 -10 L 0 6 L 6 -10 L 14 10" fill="none" stroke={on > 0.5 ? '#FFF7D1' : '#5A6378'} strokeWidth={4} />
    <rect x={-24} y={44} width={48} height={30} rx={6} fill="#8C97B5" />
  </g>
);

const Condenser: React.FC<{t: number; cool: number; steamIn: number}> = ({t, cool, steamIn}) => (
  <g>
    <rect x={-150} y={-65} width={300} height={130} rx={24} fill="#1A2236" stroke="#8C97B5" strokeWidth={6} />
    <clipPath id="cond">
      <rect x={-144} y={-59} width={288} height={118} rx={20} />
    </clipPath>
    <g clipPath="url(#cond)">
      {/* steam haze */}
      <rect x={-150} y={-65} width={300} height={90} fill={STEAM} opacity={0.18 * steamIn} />
      {/* cold-water tubes */}
      <path
        d="M -130 -30 L 130 -30 Q 145 -30 145 -15 Q 145 0 130 0 L -130 0 Q -145 0 -145 15 Q -145 30 -130 30 L 130 30"
        fill="none"
        stroke={WATER}
        strokeWidth={10}
        opacity={0.35 + 0.65 * cool}
        strokeDasharray="14 14"
        strokeDashoffset={-t * 120 * cool}
      />
      {/* condensed water collecting */}
      <rect x={-150} y={interpolate(cool, [0, 1], [70, 38])} width={300} height={40} fill={WATER} opacity={0.85} />
      {/* droplets */}
      {cool > 0.01
        ? Array.from({length: 9}).map((_, i) => {
            const p = (t * 1.4 + rand(i + 3)) % 1;
            return <circle key={i} cx={-120 + i * 30} cy={-40 + p * 80} r={5} fill="#BFE3FF" opacity={cool * (1 - p)} />;
          })
        : null}
    </g>
  </g>
);

const Tower: React.FC<{t: number; plume: number}> = ({t, plume}) => (
  <g>
    {/* vapour plume */}
    {plume > 0.01
      ? Array.from({length: 12}).map((_, i) => {
          const p = (t * 0.35 + i / 12) % 1;
          return (
            <circle
              key={i}
              cx={Math.sin(i * 1.7) * 20 + p * 40}
              cy={-170 - p * 170}
              r={35 + p * 50}
              fill="#DCE4F2"
              opacity={plume * (1 - p) * 0.55}
            />
          );
        })
      : null}
    <path d="M -85 -150 Q -55 0 -150 150 L 150 150 Q 55 0 85 -150 Z" fill="#5C667E" stroke="#8C97B5" strokeWidth={6} />
    <path d="M -85 -150 L 85 -150" stroke="#C9D2E8" strokeWidth={6} />
    <path d="M -70 -90 Q 0 -80 70 -90" fill="none" stroke="#6E7892" strokeWidth={4} />
  </g>
);

const Pump: React.FC<{angle: number}> = ({angle}) => (
  <g>
    <circle r={38} fill="#1A2236" stroke="#8C97B5" strokeWidth={6} />
    <g transform={`rotate(${angle})`}>
      {[0, 120, 240].map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M 0 0 C 8 -10 10 -22 4 -28 L -4 -28 C 0 -18 -2 -8 -6 -2 Z" fill="#C9D2E8" />
      ))}
      <circle r={6} fill="#8C97B5" />
    </g>
  </g>
);

export const NuclearReactor: React.FC<{scene: VisualScene; theme: Theme}> = ({scene, theme}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const vertical = height > width;
  const L = vertical ? VERTICAL : LANDSCAPE;
  const u = Math.min(width, height) / 1080;
  const t = frame / fps;

  // --- state over time ---
  const rodsUp = interpolate(t, [T.rods, T.rods + 1.5], [0, 1], io);
  const heat = interpolate(t, [T.rods + 0.8, T.rods + 3.2], [0, 1], out);
  const boil = interpolate(t, [T.boil, T.boil + 1.2], [0, 1], out);
  const steamV = interpolate(t, [T.boil + 0.6, T.steam], [0, 1], out);
  const steamFlow = interpolate(t, [T.steam, T.steam + 0.8], [0, 1], out);
  const turbSpeed = interpolate(t, [T.turbine, T.turbine + 2], [0, 1], io);
  const turbAngle = spin(t, T.turbine, T.turbine + 2, 900);
  const charge = interpolate(t, [T.power, T.power + 0.6], [0, 1], out);
  const bulbOn = interpolate(t, [T.power + 0.8, T.power + 1.6], [0, 1], out);
  const exhaust = interpolate(t, [T.turbine + 1, T.turbine + 2], [0, 1], out);
  const cool = interpolate(t, [T.cool, T.cool + 1], [0, 1], out);
  const plume = interpolate(t, [T.cool + 0.6, T.cool + 2], [0, 1], out);
  const ret = interpolate(t, [T.pump, T.pump + 0.8], [0, 1], out);
  const pumpAngle = spin(t, T.pump, T.pump + 1, 720);

  // which part is being explained
  const focusOn = (a: number, b: number) => interpolate(t, [a, a + 0.4, b - 0.3, b], [0, 1, 1, 0], clamp);
  const fReactor = focusOn(T.rods, T.turbine);
  const fTurbine = focusOn(T.turbine, T.power);
  const fGen = focusOn(T.power, T.cool);
  const fCool = focusOn(T.cool, T.pump);
  const fPump = focusOn(T.pump, 26);

  const bg = interpolateColors(heat, [0, 1], ['#070B16', '#0B1020']);

  // captions
  const caps = scene.captions ?? [];
  let ci = -1;
  caps.forEach((c, i) => {
    if (t >= c.at) ci = i;
  });
  const cap = ci >= 0 ? caps[ci] : null;
  const capIn = cap ? interpolate(t, [cap.at, cap.at + 0.35], [0, 1], out) : 0;
  const intro = interpolate(t, [0, 0.8], [0, 1], out);

  const {reactor: R, turbine: Tb, generator: G, bulb: B, condenser: C, tower: CT, pump: Pm} = L;

  return (
    <AbsoluteFill style={{backgroundColor: bg, fontFamily: theme.font}}>
      <svg viewBox={L.view} preserveAspectRatio="xMidYMid meet" style={{width: '100%', height: '100%'}}>
        <g opacity={intro}>
          {/* ground */}
          <rect x={-200} y={L.groundY} width={2400} height={600} fill="#111A2C" />
          <rect x={-200} y={L.groundY} width={2400} height={6} fill="#22304D" />

          {/* pipes (under the parts) */}
          <Pipe d={L.steamPipe} color={STEAM} flow={steamFlow} t={t} speed={220} />
          <Pipe d={L.exhaustPipe} color={STEAM} flow={exhaust} t={t} speed={140} />
          <Pipe d={L.coolHot} color={WATER} flow={cool} t={t} w={16} />
          <Pipe d={L.coolCold} color={WATER} flow={cool} t={t} w={16} />
          <Pipe d={L.returnA} color={WATER} flow={ret} t={t} />
          <Pipe d={L.returnB} color={WATER} flow={ret} t={t} />
          <Pipe d={L.wire} color={POWER} flow={charge} t={t} speed={420} w={8} glow />
          {/* shaft between turbine and generator */}
          <rect x={Tb.x + 110} y={Tb.y - 9} width={G.x - Tb.x - 210} height={18} fill="#8C97B5" />

          <g transform={`translate(${R.x} ${R.y})`}>
            <Reactor t={t} rodsUp={rodsUp} heat={heat} boil={boil} steam={steamV} />
          </g>
          <g transform={`translate(${Tb.x} ${Tb.y})`}>
            <Turbine angle={turbAngle} speed={turbSpeed} />
          </g>
          <g transform={`translate(${G.x} ${G.y})`}>
            <Generator angle={turbAngle} charge={charge} t={t} />
          </g>
          <g transform={`translate(${B.x} ${B.y})`}>
            <Bulb on={bulbOn} t={t} />
          </g>
          <g transform={`translate(${C.x} ${C.y})`}>
            <Condenser t={t} cool={cool} steamIn={exhaust} />
          </g>
          <g transform={`translate(${CT.x} ${CT.y})`}>
            <Tower t={t} plume={plume} />
          </g>
          <g transform={`translate(${Pm.x} ${Pm.y})`}>
            <Pump angle={pumpAngle} />
          </g>

          {/* focus highlights */}
          <Focus x={R.x} y={R.y - 30} w={420} h={600} on={fReactor} color={theme.accent} t={t} />
          <Focus x={Tb.x} y={Tb.y} w={270} h={270} on={fTurbine} color={theme.accent} t={t} />
          <Focus x={G.x} y={G.y} w={260} h={210} on={fGen} color={theme.accent} t={t} />
          <Focus x={C.x} y={C.y} w={340} h={170} on={fCool} color={theme.accent} t={t} />
          <Focus x={CT.x} y={CT.y} w={340} h={340} on={fCool} color={theme.accent} t={t} />
          <Focus x={Pm.x} y={Pm.y} w={110} h={110} on={fPump} color={theme.accent} t={t} />

          {/* labels */}
          <Label x={R.x} y={R.y + 315} text="REACTOR" active={fReactor > 0.5} accent={theme.accent} />
          <Label x={Tb.x} y={Tb.y - 140} text="TURBINE" active={fTurbine > 0.5} accent={theme.accent} />
          <Label x={G.x} y={G.y + 135} text="GENERATOR" active={fGen > 0.5} accent={theme.accent} />
          <Label x={C.x} y={C.y + 110} text="CONDENSER" active={fCool > 0.5} accent={theme.accent} />
          <Label x={CT.x} y={CT.y + 200} text="COOLING TOWER" active={fCool > 0.5} accent={theme.accent} />
          <Label x={Pm.x} y={Pm.y + 80} text="PUMP" active={fPump > 0.5} accent={theme.accent} />
        </g>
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
            ...(vertical ? {top: 130 * u} : {bottom: 70 * u}),
            opacity: capIn,
            transform: `translateY(${interpolate(capIn, [0, 1], [30, 0])}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 26 * u,
            background: 'rgba(8,12,24,0.82)',
            borderLeft: `${10 * u}px solid ${theme.accent}`,
            borderRadius: 18 * u,
            padding: `${24 * u}px ${36 * u}px`,
            color: '#FFFFFF',
            maxWidth: vertical ? undefined : 900 * u,
          }}
        >
          <div style={{fontSize: 64 * u, fontWeight: 900, color: theme.accent}}>{ci + 1}</div>
          <div style={{fontSize: 44 * u, fontWeight: 700, lineHeight: 1.2}}>{cap.text}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
