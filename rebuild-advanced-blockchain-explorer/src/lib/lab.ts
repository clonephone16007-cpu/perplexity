export type Token = { text: string; p: number };
export type Mode = "manual" | "model" | "battle" | "ngram";
export type Snapshot =
  | { mode: "manual"; tokens: Token[] }
  | { mode: "model"; text: string }
  | { mode: "battle"; a: string; b: string }
  | {
      mode: "ngram";
      corpus: string;
      order: 1 | 2 | 3;
      k: number;
      sentence: string;
    };
export type SavedExperiment = {
  id: string;
  name: string;
  snapshot: Snapshot;
  createdAt: string;
};
export type Analysis = {
  tokens: Token[];
  next: Token[];
  model: string;
  elapsed: number;
};
export const MODE_NAMES: Record<Mode, string> = {
  manual: "Manual playground",
  model: "Model analyzer",
  battle: "Sentence battle",
  ngram: "N-gram studio",
};
export const PRESETS = [
  {
    name: "The classic sentence",
    description: "A familiar six-token starting point.",
    tokens: [
      { text: "The", p: 0.9 },
      { text: "cat", p: 0.6 },
      { text: "sat", p: 0.35 },
      { text: "on", p: 0.8 },
      { text: "the", p: 0.95 },
      { text: "mat", p: 0.25 },
    ],
  },
  {
    name: "One surprising token",
    description: "One unlikely ending changes the average.",
    tokens: [
      { text: "The", p: 0.9 },
      { text: "sky", p: 0.8 },
      { text: "is", p: 0.95 },
      { text: "velvet", p: 0.01 },
    ],
  },
  {
    name: "Equal uncertainty",
    description: "Eight equally likely choices at each step.",
    tokens: ["One", "step", "at", "a", "time"].map((text) => ({
      text,
      p: 0.125,
    })),
  },
  {
    name: "Perfect prediction",
    description: "Every observed token is certain.",
    tokens: ["Easy", "as", "one", "two", "three"].map((text) => ({
      text,
      p: 1,
    })),
  },
];
export function metrics(tokens: Token[]) {
  if (!tokens.length)
    throw new RangeError("A sequence needs at least one scored token.");
  let total = 0;
  for (const { p } of tokens) {
    if (!Number.isFinite(p) || p < 0 || p > 1)
      throw new RangeError("Probabilities must be between zero and one.");
    total -= Math.log(p);
  }
  const nats = total / tokens.length;
  return {
    ppl: Math.exp(nats),
    nats,
    bits: nats / Math.LN2,
    totalBits: total / Math.LN2,
    geometricMean: Math.exp(-nats),
    count: tokens.length,
  };
}
export function number(value: number, places = 2) {
  if (!Number.isFinite(value)) return "∞";
  if (value >= 100000) return value.toExponential(1);
  return value.toLocaleString("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
}
export const percent = (p: number) =>
  p > 0 && p < 0.0001
    ? "<0.01%"
    : `${Number((p * 100).toFixed(p < 0.1 ? 2 : 1))}%`;
export function validSnapshot(x: unknown): x is Snapshot {
  if (typeof x !== "object" || x === null || !("mode" in x)) return false;
  const v = x as Record<string, unknown>;
  const str = (s: unknown, n: number) =>
    typeof s === "string" && s.trim().length > 0 && s.length <= n;
  if (v.mode === "manual")
    return (
      Array.isArray(v.tokens) &&
      v.tokens.length > 0 &&
      v.tokens.length <= 20 &&
      v.tokens.every(
        (t) =>
          t &&
          str(t.text, 32) &&
          typeof t.p === "number" &&
          Number.isFinite(t.p) &&
          t.p >= 0 &&
          t.p <= 1,
      )
    );
  if (v.mode === "model") return str(v.text, 2000);
  if (v.mode === "battle") return str(v.a, 2000) && str(v.b, 2000);
  if (v.mode === "ngram")
    return (
      str(v.corpus, 12000) &&
      [1, 2, 3].includes(v.order as number) &&
      typeof v.k === "number" &&
      Number.isFinite(v.k) &&
      v.k >= 0 &&
      v.k <= 1 &&
      typeof v.sentence === "string" &&
      v.sentence.length <= 2000
    );
  return false;
}
export function describeSnapshot(s: Snapshot) {
  if (s.mode === "manual") return s.tokens.map((t) => t.text).join(" ");
  if (s.mode === "model") return s.text;
  if (s.mode === "battle") return `${s.a}  /  ${s.b}`;
  return s.corpus.split(/[.!?\n]/)[0];
}
export async function analyzeText(
  text: string,
  signal?: AbortSignal,
): Promise<Analysis> {
  const r = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal,
  });
  const data = await r.json();
  if (!r.ok)
    throw new Error(
      data.error || "The analysis could not be completed. Please retry.",
    );
  return data;
}
