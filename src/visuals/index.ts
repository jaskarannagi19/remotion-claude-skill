import type React from 'react';
import type {Theme, VisualScene} from '../types';
import {NuclearReactor} from './NuclearReactor';
import {RocketLanding} from './RocketLanding';

// name in video.json → component. The name must match the file name in this folder.
export const visuals: Record<string, React.FC<{scene: VisualScene; theme: Theme}>> = {
  NuclearReactor,
  RocketLanding,
};
