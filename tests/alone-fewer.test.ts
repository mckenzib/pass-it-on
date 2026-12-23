import { expect, test } from 'vitest';
import { updraft } from '../src/levels/09-updraft';
import { withFewer } from './fewer';

// Falling a long way used to carry people past the first column of air and into the second, so one was enough.
test('the gap in Updraft needs somebody in each column of air', () => { expect(withFewer(updraft, 2, 1)).toBeNull(); }, 600_000);
