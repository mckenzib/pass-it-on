import type { Level } from '../sim/types';
import { draft, fireWall, flameGate, flood, floe, lowRock, rock, scales, storm, ventRow } from './colors';

const wall = fireWall(0, -15.5);

/** Cannons, a wall of fire and a float; crumbling stones and a very tall climb; a flooding road with flames from both sides; a lift that needs two steps; a long bridge in the sky; flames and scales; rising air in a storm; and the summit, with scales, lightning, flames from both sides and one last ride. */
export const theVolcano: Level = {
  id: 16, name: 'The Volcano', world: 'lava', time: 'night', needs: [2, 3, 3, 2, 3, 3, 4, 6],
  lands: [
    rock(0, 8, -11), rock(0, -11, -20, 2.5), rock(0, -28.5, -35.5), rock(7.1, -44.3, -51.5), lowRock(6.3, -51.5, -77.5), rock(7.1, -77.5, -84.5),
    ...wall.beams, rock(16.7, -88.5, -95.5), rock(16.7, -115.3, -131),
    rock(23.2, -135.6, -147), rock(31.2, -147, -175),
    rock(37.7, -179.6, -214), rock(42.9, -214, -230),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.4, -38.4), floe(1.2, -42.3)],
  ferries: [{ id: 'lift', box: { x0: -2, x1: 2, y0: 6.5, y1: 7.1, z0: -88.3, z1: -84.7 }, by: { x: 0, y: 4.4, z: 0 }, period: 600 }],
  cannons: [
    { x: -12, y: 0.55, z: -2, dir: 1, every: 72, speed: 9, range: 24 },
    { x: 12, y: 0.55, z: -7, dir: -1, every: 72, after: 36, speed: 9, range: 24 },
    { x: 12, y: 31.75, z: -159.7, dir: -1, every: 66, speed: 10, range: 24 },
  ],
  jets: [
    ...wall.jets, ...flameGate(1, 6.3, -60, [0.5, 1.65, 2.8]), ...flameGate(-1, 6.3, -69, [0.5, 1.65, 2.8]),
    ...flameGate(1, 16.7, -123.5), ...ventRow(31.2, -154.7, 5.5, 60, 80), ...flameGate(1, 31.2, -164.7),
    ...flameGate(1, 37.7, -198.5, [0.5, 1.65, 2.8]), ...flameGate(-1, 37.7, -205.5, [0.5, 1.65, 2.8]),
  ],
  tides: [flood(6.3, -51.5, -77.5, 340)],
  scales: [scales('last', -133.2, 16.7, 4.5, 4.5), scales('summit', -177.2, 31.2, 4.5, 4.5)],
  // Three strikes to each turn of the air, and none as it lets go of you at the top.
  // At the summit it strikes just before the air rises, and again a little after it gets to the top: over a second to get on, and to get off.
  drafts: [draft(0, -145.2, 23.2, 4.3, 3, 3, 390), draft(0, -212.2, 37.7, 3.2, 3, 3, 570)],
  storms: [storm(31.2, -147, -163.2, 130, 65), storm(31.2, -173.5, -214, 190, 145)],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -31.5 }, { x: 0, y: 7.1, z: -47.5 }, { x: 0, y: 7.1, z: -80 }, { x: 0, y: 16.7, z: -91 }, { x: 0, y: 16.7, z: -118.3 }, { x: 0, y: 23.2, z: -138.5 }, { x: 0, y: 31.2, z: -169.7 }],
  beacon: { x: 0, y: 42.9, z: -223 },
  tips: [
    { spot: 0, before: 'The volcano! Past the cannons, then somebody has to face the fire.', after: 'Through the gap they made, and over the lava.' },
    { spot: 1, before: 'Crumbling stones and the tallest climb yet. Keep your steps in mid-air.', after: 'Climb on, and go again.' },
    { spot: 2, before: 'Rising lava, with flames from the left and then the right. Two shields, and somebody to stand on.', after: 'Wait on the island between the flames until the lava drains.' },
    { spot: 3, before: 'You know this lift, but now it stops much too low.', after: 'One step on top of another, then ride up.' },
    { spot: 4, before: 'A long bridge across the sky, with lava a long way down.', after: 'One more stretch of bridge.' },
    { spot: 5, before: 'Flames, and then scales. One to block, and two to weigh.', after: 'Over to the other side, and up.' },
    { spot: 6, before: 'Into the storm! Float up, and don’t be the highest for long.', after: 'Give the lightning somebody to strike, and the fire somebody to stop it.' },
    { spot: 7, before: 'The summit! Scales, lightning, fire and rising air. Everything your family has learned.', after: 'Ride the air just after a strike. The last beacon is up there. Pass it on!' },
  ],
  trees: [[-4.6, 0, 5, 1], [4.6, 0, 2, 0.9], [4.6, 0, -30.5, 0.9], [-4.6, 0, -33.5, 1], [-4.7, 7.1, -49.5, 0.9], [4.7, 7.1, -46.5, 1], [4.7, 7.1, -81.5, 0.9], [-4.7, 16.7, -93.5, 0.9], [4.7, 16.7, -90.5, 1], [-4.6, 16.7, -121.3, 1], [4.6, 16.7, -118.3, 0.8], [4.6, 23.2, -139, 0.9], [-4.6, 31.2, -150.7, 1], [4.6, 31.2, -168.7, 0.9], [-4.7, 31.2, -172.5, 1], [4.7, 37.7, -183, 0.9], [-4.7, 37.7, -201.5, 0.9], [-4.4, 42.9, -227.5, 1.2], [4.4, 42.9, -227.5, 1]],
};
