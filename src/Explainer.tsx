import React from 'react';
import {AbsoluteFill, Series, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {SceneView} from './scenes/Scenes';
import {DEFAULT_FPS, type VideoSpec} from './types';

export const Explainer: React.FC<VideoSpec> = ({scenes, theme, fps}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, width, height} = useVideoConfig();
  const rate = fps ?? DEFAULT_FPS;
  const u = Math.min(width, height) / 1080;
  return (
    <AbsoluteFill style={{backgroundColor: theme.bg}}>
      <Series>
        {scenes.map((scene, i) => null)}
      </Series>
      {/* progress bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          height: 10 * u,
          width: `${interpolate(frame, [0, durationInFrames - 1], [0, 100])}%`,
          background: theme.accent,
        }}
      />
    </AbsoluteFill>
  );
};
