import React from 'react';
import {Composition, type CalculateMetadataFunction} from 'remotion';
import {Explainer} from './Explainer';
import {DEFAULT_FPS, sizeFor, type VideoSpec} from './types';
import video from './video.json';

const calculateMetadata: CalculateMetadataFunction<VideoSpec> = ({props}) => {
  const fps = props.fps ?? DEFAULT_FPS;
  const frames = props.scenes.reduce((sum, s) => sum + Math.round(s.seconds * fps), 0);
  return {fps, durationInFrames: Math.max(1, frames), ...sizeFor(props.format)};
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Explainer"
    component={Explainer}
    defaultProps={video as VideoSpec}
    calculateMetadata={calculateMetadata}
    fps={DEFAULT_FPS}
    width={1920}
    height={1080}
    durationInFrames={300}
  />
);
