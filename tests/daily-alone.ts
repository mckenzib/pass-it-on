import { assemble } from '../src/daily/island';
import { BOX } from '../src/daily/sections';
import type { World } from '../src/sim/types';
import { cannotBeDoneAlone } from './alone';

/** Every version of every section in a world. Checkpoints cut sections off from each other, so this covers every island made from them. */
export function alone(world: World): void {
  for (const section of BOX.filter(s => s.world === world)) for (const need of section.needs) cannotBeDoneAlone({ ...assemble([{ section, need }], false), name: `${section.key} ${need}` });
}
