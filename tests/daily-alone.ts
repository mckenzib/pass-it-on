import { assemble } from '../src/daily/island';
import { BOX } from '../src/daily/sections';
import type { World } from '../src/sim/types';
import { cannotBeDoneAlone } from './alone';

/** Every version of every other section in a world, so that the two halves run side by side. Checkpoints cut sections off from each other, so this covers every island made from them. */
export function alone(world: World, half: 0 | 1): void {
  for (const section of BOX.filter(s => s.world === world).filter((_, i) => i % 2 === half)) for (const need of section.needs) cannotBeDoneAlone({ ...assemble([{ section, need }], false), name: `${section.key} ${need}` });
}
