import test from "node:test";
import assert from "node:assert/strict";
import { metrics, validSnapshot, PRESETS } from "../src/lib/lab.ts";
import { train, words, BOS, EOS, UNK, sample } from "../src/lib/ngram.ts";
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} ≠ ${b}`);
const t = (p) => ({ text: "x", p });
test("p = 1 has no information loss and PPL 1", () => {
  const m = metrics([t(1), t(1)]);
  near(m.bits, 0);
  near(m.ppl, 1);
});
test("uniform one-in-eight outcomes have exactly three bits/token", () => {
  const m = metrics(PRESETS[2].tokens);
  near(m.ppl, 8);
  near(m.bits, 3);
  near(m.geometricMean, 0.125);
});
test("worked example is a geometric, not arithmetic, mean", () => {
  const m = metrics([t(0.5), t(0.125)]);
  near(m.bits, 2);
  near(m.ppl, 4);
  near(m.totalBits, 4);
});
test("zero probability has infinite loss, including mixtures", () => {
  assert.equal(metrics([t(1), t(0)]).ppl, Infinity);
});
test("undefined or out-of-domain inputs are rejected", () => {
  for (const input of [[], [t(-0.1)], [t(1.1)], [t(NaN)]])
    assert.throws(() => metrics(input));
});
test("long products do not underflow", () =>
  near(metrics(Array.from({ length: 1000 }, () => t(0.01))).ppl, 100));
test("saved setups are bounded and validated", () => {
  assert.ok(validSnapshot({ mode: "manual", tokens: [t(0)] }));
  assert.equal(validSnapshot({ mode: "manual", tokens: [t(1.1)] }), false);
  assert.equal(validSnapshot({ mode: "manual", tokens: [] }), false);
  assert.equal(
    validSnapshot({
      mode: "ngram",
      corpus: "ok",
      order: 7,
      k: 0.1,
      sentence: "ok",
    }),
    false,
  );
});
test("word tokenization handles apostrophes, case and Unicode", () =>
  assert.deepEqual(words("It's CAFÉ — 2026!"), ["it's", "café", "2026"]));
test("bigram counts respect sentence boundaries", () => {
  const m = train("a b. a c.", 2);
  assert.equal(m.sentenceCount, 2);
  assert.equal(m.tokenCount, 6);
  near(m.probability([], "a", 0), 1);
  near(m.probability(["a"], "b", 0), 0.5);
  near(m.probability(["b"], EOS, 0), 1);
  near(m.probability(["b"], "a", 0), 0);
  assert.ok(!m.vocab.includes(BOS));
});
test("add-k formula uses all V possible targets", () => {
  const m = train("a b. a c.", 2);
  assert.equal(m.vocab.length, 5);
  near(m.probability(["a"], "b", 1), 2 / 7);
  near(m.probability(["a"], "unseen", 1), 1 / 7);
  near(m.probability(["unseen"], "b", 1), 1 / 5);
});
test("all supported smoothed contexts normalize to one for all orders", () => {
  for (const n of [1, 2, 3]) {
    const m = train("the cat sat. the dog sat.", n);
    for (const k of [0.01, 0.1, 1])
      for (const h of [[], ["the"], ["unknown"], ["the", "cat"]])
        near(
          m.distribution(h, k).reduce((s, c) => s + c.p, 0),
          1,
        );
  }
});
test("trigram uses two preceding words and pads the start", () => {
  const m = train("a b c. x b d.", 3);
  assert.equal(m.contextKey([]), `${BOS} ${BOS}`);
  assert.equal(m.contextKey(["a"]), `${BOS} a`);
  near(m.probability(["a", "b"], "c", 0), 1);
  near(m.probability(["x", "b"], "c", 0), 0);
});
test("word-level scoring includes end, never scores start", () => {
  const m = train("a b. a b.", 2),
    scores = m.score("a b", 0);
  assert.deepEqual(
    scores.map((x) => x.text),
    ["a", "b", EOS],
  );
  near(metrics(scores).ppl, 1);
});
test("unseen words map to one unknown bucket", () => {
  const m = train("hello world.", 2);
  near(
    m.probability(["hello"], "not-in-corpus", 0.5),
    m.probability(["hello"], UNK, 0.5),
  );
  assert.equal(metrics(m.score("a dragon", 0)).ppl, Infinity);
  assert.ok(Number.isFinite(metrics(m.score("a dragon", 0.1)).ppl));
});
test("sampling follows weighted intervals, and generation stops at end", () => {
  const d = [
    { text: "a", p: 0.8, count: 8 },
    { text: "b", p: 0.2, count: 2 },
  ];
  assert.equal(
    sample(d, () => 0.79),
    "a",
  );
  assert.equal(
    sample(d, () => 0.81),
    "b",
  );
  assert.equal(
    sample([], () => 0),
    null,
  );
  assert.equal(
    train("hello world.", 2).generate(0, () => 0.5),
    "hello world.",
  );
});
