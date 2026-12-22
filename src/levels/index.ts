import type { Level } from '../sim/types';
import { firstSteps } from './01-first-steps';
import { pinsAndNeedles } from './02-pins-and-needles';
import { holdTheDoor } from './03-hold-the-door';
import { theBigWall } from './04-the-big-wall';
import { slipAndSlide } from './05-slip-and-slide';
import { thinIce } from './06-thin-ice';
import { windbreak } from './07-windbreak';
import { theFrozenPeak } from './08-the-frozen-peak';
import { updraft } from './09-updraft';
import { thunderhead } from './10-thunderhead';
import { inTheBalance } from './11-in-the-balance';
import { aboveTheClouds } from './12-above-the-clouds';
import { hotFeet } from './13-hot-feet';
import { crumble } from './14-crumble';
import { highTide } from './15-high-tide';
import { theVolcano } from './16-the-volcano';

export const LEVELS: Level[] = [
  firstSteps, pinsAndNeedles, holdTheDoor, theBigWall,
  slipAndSlide, thinIce, windbreak, theFrozenPeak,
  updraft, thunderhead, inTheBalance, aboveTheClouds,
  hotFeet, crumble, highTide, theVolcano,
];
