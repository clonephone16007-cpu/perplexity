import type { Token } from "./lab";

export const BOS = "‹start›",
  EOS = "‹end›",
  UNK = "‹unk›";
export const CORPORA = [
  {
    name: "Cats & dogs",
    text: "The cat sat on the mat.\nThe dog sat on the rug.\nThe cat likes the sun.\nThe dog likes the cat.\nThe cat sat in the sun.\nThe dog slept on the mat.",
  },
  {
    name: "Coffee break",
    text: "I like my coffee hot.\nI like my tea cold.\nThe coffee smells good.\nThe tea smells sweet.\nI drink coffee in the morning.\nI drink tea in the evening.",
  },
  {
    name: "Night sky",
    text: "The stars shine at night.\nThe moon lights the sky.\nThe stars light the sky.\nThe moon shines at night.\nWe watch the stars.\nWe watch the moon.",
  },
];
export type Order = 1 | 2 | 3;
export type Choice = { text: string; p: number; count: number };
export function words(s: string): string[] {
  return s.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
}
export function train(corpus: string, order: Order) {
  const sentences = corpus
    .split(/[.!?\n]+/)
    .map(words)
    .filter((s) => s.length);
  const vocabulary = Array.from(new Set(sentences.flat())).sort();
  const vocab = [...vocabulary, EOS, UNK];
  const known = new Set(vocab);
  const counts = new Map<string, Map<string, number>>();
  const totals = new Map<string, number>();
  const start = Array<string>(order - 1).fill(BOS);
  const contextKey = (history: string[]) => {
    if (order === 1) return "";
    const context = history
      .slice(-(order - 1))
      .map((w) => (w === BOS || known.has(w) ? w : UNK));
    return [...start.slice(0, order - 1 - context.length), ...context].join(
      " ",
    );
  };
  let tokenCount = 0;
  for (const sentence of sentences) {
    const history: string[] = [];
    for (const word of [...sentence, EOS]) {
      const key = contextKey(history);
      let row = counts.get(key);
      if (!row) {
        row = new Map();
        counts.set(key, row);
      }
      row.set(word, (row.get(word) || 0) + 1);
      totals.set(key, (totals.get(key) || 0) + 1);
      history.push(word);
      tokenCount++;
    }
  }
  function probability(history: string[], word: string, k: number) {
    const key = contextKey(history),
      w = known.has(word) ? word : UNK;
    const denom = (totals.get(key) || 0) + k * vocab.length;
    return denom ? ((counts.get(key)?.get(w) || 0) + k) / denom : 0;
  }
  function distribution(history: string[], k: number): Choice[] {
    const key = contextKey(history);
    return vocab
      .map((text) => ({
        text,
        p: probability(history, text, k),
        count: counts.get(key)?.get(text) || 0,
      }))
      .sort((a, b) => b.p - a.p || a.text.localeCompare(b.text));
  }
  function score(text: string, k: number): Token[] {
    const history: string[] = [];
    return [...words(text), EOS].map((text) => {
      const p = probability(history, text, k);
      history.push(text);
      return { text, p };
    });
  }
  function generate(k: number, random = Math.random) {
    const output: string[] = [];
    for (let i = 0; i < 30; i++) {
      const w = sample(distribution(output, k), random);
      if (!w || w === EOS)
        return output.length ? output.join(" ") + "." : "‹empty sentence›";
      output.push(w);
    }
    return output.join(" ") + " …";
  }
  return {
    vocab,
    vocabulary,
    counts,
    totals,
    tokenCount,
    sentenceCount: sentences.length,
    contextKey,
    probability,
    distribution,
    score,
    generate,
  };
}
export function sample(choices: Choice[], random = Math.random): string | null {
  const total = choices.reduce((s, c) => s + c.p, 0);
  if (total <= 0) return null;
  let threshold = random() * total;
  for (const choice of choices) {
    threshold -= choice.p;
    if (threshold < 0) return choice.text;
  }
  return choices.filter((c) => c.p > 0).at(-1)?.text || null;
}
