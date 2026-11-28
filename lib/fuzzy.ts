/** Tiny fuzzy name matcher (Dice coefficient on bigrams), good enough for handwritten names. */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
const bigrams = (s: string) => {
  const t = ` ${norm(s)} `;
  const out = new Map<string, number>();
  for (let i = 0; i < t.length - 1; i++) out.set(t.slice(i, i + 2), (out.get(t.slice(i, i + 2)) ?? 0) + 1);
  return out;
};
export function similarity(a: string, b: string) {
  const A = bigrams(a);
  const B = bigrams(b);
  let inter = 0;
  let total = 0;
  for (const [k, v] of A) {
    inter += Math.min(v, B.get(k) ?? 0);
    total += v;
  }
  for (const v of B.values()) total += v;
  const dice = total ? (2 * inter) / total : 0;
  // bonus when the first name matches exactly ("Sachini M." → "Sachini Mendis")
  const fa = norm(a).split(" ")[0];
  const fb = norm(b).split(" ")[0];
  return Math.min(1, dice + (fa && fa === fb ? 0.15 : 0));
}
export function bestMatch<T extends { name: string }>(name: string, list: T[]) {
  let best: T | null = null;
  let score = 0;
  for (const x of list) {
    const s = similarity(name, x.name);
    if (s > score) {
      score = s;
      best = x;
    }
  }
  return { match: best, score };
}
