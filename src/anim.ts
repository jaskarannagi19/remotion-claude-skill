import {interpolate, spring} from 'remotion';

// Pop-in used by every element: delay in frames, returns 0..1
export const pop = (frame: number, fps: number, delay = 0) =>
  spring({frame: frame - delay, fps, config: {damping: 14, stiffness: 120, mass: 0.6}});

// Slide + fade style for an element entering at `delay`
export const enter = (frame: number, fps: number, delay = 0, distance = 40) => {
  const p = pop(frame, fps, delay);
  return {
    opacity: p,
    transform: `translateY(${interpolate(p, [0, 1], [distance, 0])}px)`,
  } as const;
};

// Whole-scene fade out over the last `frames` frames
export const sceneOpacity = (frame: number, duration: number, frames = 8) =>
  interpolate(frame, [duration - frames, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
