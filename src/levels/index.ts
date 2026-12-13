import type { Level } from '../sim/types';
import { firstSteps } from './01-first-steps';
import { pinsAndNeedles } from './02-pins-and-needles';
import { holdTheDoor } from './03-hold-the-door';
import { theBigWall } from './04-the-big-wall';

export const LEVELS: Level[] = [firstSteps, pinsAndNeedles, holdTheDoor, theBigWall];
