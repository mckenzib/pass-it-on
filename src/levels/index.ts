import type { Level } from '../sim/types';
import { firstSteps } from './01-first-steps';
import { pinsAndNeedles } from './02-pins-and-needles';
import { holdTheDoor } from './03-hold-the-door';
import { theBigWall } from './04-the-big-wall';
import { slipAndSlide } from './05-slip-and-slide';
import { thinIce } from './06-thin-ice';
import { windbreak } from './07-windbreak';
import { theFrozenPeak } from './08-the-frozen-peak';
import { hotFeet } from './09-hot-feet';
import { crumble } from './10-crumble';
import { highTide } from './11-high-tide';
import { theVolcano } from './12-the-volcano';

export const LEVELS: Level[] = [
  firstSteps, pinsAndNeedles, holdTheDoor, theBigWall,
  slipAndSlide, thinIce, windbreak, theFrozenPeak,
  hotFeet, crumble, highTide, theVolcano,
];
