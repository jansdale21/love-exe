// Scramble notation generator for a real 3×3 cube (WCA-style: no repeated
// face, no three moves on the same axis in a row).

type FaceKey = "U" | "D" | "L" | "R" | "F" | "B";
const AXIS_OF: Record<FaceKey, 0 | 1 | 2> = { U: 1, D: 1, L: 0, R: 0, F: 2, B: 2 };
const FACES: FaceKey[] = ["U", "D", "L", "R", "F", "B"];

export function generateScrambleNotation(len = 20): string {
  const tokens: string[] = [];
  let prev: FaceKey | null = null;
  let prev2: FaceKey | null = null;
  while (tokens.length < len) {
    const face = FACES[Math.floor(Math.random() * 6)];
    if (face === prev) continue;
    if (prev && prev2 && AXIS_OF[face] === AXIS_OF[prev] && AXIS_OF[face] === AXIS_OF[prev2]) continue;
    const r = Math.random();
    tokens.push(face + (r < 0.34 ? "" : r < 0.67 ? "'" : "2"));
    prev2 = prev;
    prev = face;
  }
  return tokens.join(" ");
}
