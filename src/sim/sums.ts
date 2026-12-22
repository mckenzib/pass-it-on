// Sums that come out the same, to the last digit, in every browser. Math.hypot, sin and cos do not.

export const length = (x: number, y: number, z = 0): number => Math.sqrt(x * x + y * y + z * z);

/** Up from 0 to 1 and back down once a turn, slow at both ends. */
export function wave(turns: number): number {
  const u = turns - Math.floor(turns), a = Math.PI * (u < 0.5 ? u : 1 - u), q = a * a;
  let term = a, sine = a;
  for (let n = 2; n < 18; n += 2) { term *= -q / (n * (n + 1)); sine += term; }
  return sine * sine;
}
