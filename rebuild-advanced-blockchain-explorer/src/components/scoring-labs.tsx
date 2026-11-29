"use client";
import { useState } from "react";
import {
  Cpu,
  Play,
  Sparkles,
  ArrowUpRight,
  LoaderCircle,
  Layers3,
  GitCompareArrows,
  Trophy,
  ArrowRight,
  CircleCheck,
  ScanText,
  Microscope,
} from "lucide-react";
import {
  analyzeText,
  metrics,
  number,
  percent,
  type Analysis,
  type Token,
} from "@/lib/lab";
import { MetricsPanel, FormulaCard } from "./metrics";
import { LabNote, SaveButton, ErrorNotice } from "./ui";

function ModelProfile() {
  return (
    <section className="card profile-card">
      <div className="panel-heading">
        <div className="heading-group">
          <Cpu size={18} />
          <h3>Model profile</h3>
        </div>
        <span className="live-pill">
          <i />
          Ready
        </span>
      </div>
      <div className="model-identity">
        <span className="model-glyph">
          <Layers3 size={27} />
        </span>
        <div>
          <h2>DistilGPT-2</h2>
          <p>Autoregressive language model</p>
        </div>
      </div>
      <dl className="spec-list">
        <div>
          <dt>Parameters</dt>
          <dd>82 million</dd>
        </div>
        <div>
          <dt>Tokenizer</dt>
          <dd>Byte-pair encoding</dd>
        </div>
        <div>
          <dt>Vocabulary</dt>
          <dd>50,257 tokens</dd>
        </div>
        <div>
          <dt>Runtime</dt>
          <dd>ONNX · INT8 · CPU</dd>
        </div>
        <div>
          <dt>Input limit</dt>
          <dd>128 BPE tokens</dd>
        </div>
      </dl>
      <p className="fine-print">
        Runs on this app’s server. No API key or model download needed. Analysis
        text is not saved automatically.
      </p>
    </section>
  );
}
function TokenInspector({
  result,
  edit,
}: {
  result: Analysis;
  edit: (t: Token[]) => void;
}) {
  const [index, setIndex] = useState(0),
    token = result.tokens[Math.min(index, result.tokens.length - 1)];
  return (
    <section className="card content-card">
      <div className="panel-heading">
        <div className="heading-group">
          <ScanText size={19} />
          <h3>Token inspector</h3>
        </div>
        <span className="subtle-tag">{result.tokens.length} BPE tokens</span>
      </div>
      <p className="panel-description">
        Select a token to inspect its next-token probability.
      </p>
      <div className="inspector-tokens">
        {result.tokens.map((t, i) => (
          <button
            key={i}
            aria-pressed={i === index}
            className={`inspect-token ${-Math.log2(t.p) < 3 ? "expected" : -Math.log2(t.p) < 8 ? "uncertain" : "surprising"} ${index === i ? "chosen" : ""}`}
            onClick={() => setIndex(i)}
            title={`${percent(t.p)} probability`}
          >
            {t.text.replace(/^ /, "·") || "␣"}
          </button>
        ))}
      </div>
      <div className="inspect-detail">
        <div>
          <span className="micro-label">TOKEN {index + 1}</span>
          <b>{JSON.stringify(token.text)}</b>
        </div>
        <div>
          <span className="micro-label">PROBABILITY</span>
          <b>{percent(token.p)}</b>
        </div>
        <div>
          <span className="micro-label">SURPRISAL</span>
          <b>{number(-Math.log2(token.p))} bits</b>
        </div>
      </div>
      <div className="legend">
        <span>
          <i className="expect-dot" />
          Expected
        </span>
        <span>
          <i className="uncertain-dot" />
          Less expected
        </span>
        <span>
          <i className="surprise-dot" />
          Surprising
        </span>
      </div>
      {result.tokens.length <= 20 && (
        <button className="inline-link" onClick={() => edit(result.tokens)}>
          Explore these probabilities by hand <ArrowUpRight size={14} />
        </button>
      )}
    </section>
  );
}
export function ModelAnalyzer({
  text,
  change,
  edit,
}: {
  text: string;
  change: (s: string) => void;
  edit: (t: Token[]) => void;
}) {
  const [result, setResult] = useState<Analysis | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  function update(s: string) {
    change(s);
    setResult(null);
    setError("");
  }
  async function run() {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      setResult(await analyzeText(text));
    } catch (e) {
      setResult(null);
      setError(
        e instanceof Error
          ? e.message
          : "The model is unavailable. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="workspace-grid">
      <div className="left-stack">
        <section className="card content-card">
          <div className="panel-heading">
            <div className="heading-group">
              <span className="panel-icon violet">
                <Cpu size={20} />
              </span>
              <h2>Model analyzer</h2>
            </div>
            <span className="subtle-tag mono">DistilGPT-2</span>
          </div>
          <p className="panel-description">
            Let a real neural network assign the probabilities.
          </p>
          <label className="field-label spaced" htmlFor="analyzer-text">
            Your sentence
          </label>
          <textarea
            id="analyzer-text"
            className="field sentence-input"
            rows={3}
            value={text}
            maxLength={2000}
            disabled={busy}
            onChange={(e) => update(e.target.value)}
          />
          <div className="input-hint">
            <span>English text · up to 128 BPE tokens</span>
            <span>{text.length}/2000</span>
          </div>
          <div className="example-row">
            <span>Try</span>
            {[
              { n: "Familiar phrase", s: "The cat sat on the mat." },
              { n: "Unexpected ending", s: "The cat sat on the orchestra." },
            ].map((ex) => (
              <button key={ex.n} disabled={busy} onClick={() => update(ex.s)}>
                {ex.n}
              </button>
            ))}
          </div>
          {error && <ErrorNotice>{error}</ErrorNotice>}
          <div className="action-strip">
            <button
              className="button button-primary"
              onClick={run}
              disabled={busy || !text.trim()}
            >
              {busy ? (
                <LoaderCircle size={15} className="spin" />
              ) : (
                <Play size={14} />
              )}{" "}
              {busy ? "Running inference…" : "Analyze sentence"}
            </button>
            {text.trim() && (
              <SaveButton snapshot={{ mode: "model", text }} compact />
            )}
          </div>
          <span className="sr-only" role="status">
            {busy ? "Analyzing text" : result ? "Analysis complete" : ""}
          </span>
        </section>
        {result ? (
          <>
            <TokenInspector
              key={result.elapsed + text}
              result={result}
              edit={edit}
            />
            <section className="card content-card">
              <div className="heading-group">
                <Sparkles size={18} />
                <h3>What comes next?</h3>
              </div>
              <p className="panel-description">
                The five most likely continuations after your full input.
              </p>
              <div className="prediction-list">
                {result.next.map((t, i) => (
                  <div className="prediction-row" key={i}>
                    <code>{JSON.stringify(t.text)}</code>
                    <div className="bar-track">
                      <i
                        style={{ width: `${(t.p / result.next[0].p) * 100}%` }}
                      />
                    </div>
                    <span>{percent(t.p)}</span>
                  </div>
                ))}
              </div>
              <p className="fine-print">
                Bars are relative to the top prediction. Percentages use the
                full vocabulary.
              </p>
            </section>
          </>
        ) : (
          <LabNote title="What to look for">
            Change just one word in a familiar sentence. Compare which tokens
            become more surprising, not only the final score.
          </LabNote>
        )}
      </div>
      <div className="right-stack">
        {result ? (
          <>
            <MetricsPanel
              tokens={result.tokens}
              source="DistilGPT-2 inference"
            />
            <FormulaCard tokens={result.tokens} />
            <div className="run-meta">
              <CircleCheck size={14} />
              Forward pass complete · {number(result.elapsed / 1000, 2)} s
            </div>
          </>
        ) : (
          <ModelProfile />
        )}
      </div>
    </div>
  );
}
const PAIRS = [
  {
    name: "Word order",
    a: "The cat sat on the mat.",
    b: "Mat the on sat cat the.",
  },
  {
    name: "Unexpected ending",
    a: "I poured a glass of water.",
    b: "I poured a glass of thunder.",
  },
  {
    name: "Grammar",
    a: "The flowers are blooming.",
    b: "The flowers is blooming.",
  },
];
export function Battle({
  a,
  b,
  change,
}: {
  a: string;
  b: string;
  change: (a: string, b: string) => void;
}) {
  const [results, setResults] = useState<[Analysis, Analysis] | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  function update(x: string, y: string) {
    change(x, y);
    setResults(null);
    setError("");
  }
  async function run() {
    setBusy(true);
    setError("");
    setResults(null);
    try {
      const ra = await analyzeText(a);
      const rb = await analyzeText(b);
      setResults([ra, rb]);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Comparison failed. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const scores = results?.map((r) => metrics(r.tokens));
  const tie = scores
    ? Math.abs(scores[0].nats - scores[1].nats) < 0.000001
    : false;
  const winner = scores && scores[0].ppl < scores[1].ppl ? 0 : 1;
  return (
    <div className="workspace-grid">
      <section className="card content-card">
        <div className="heading-group">
          <span className="panel-icon peach">
            <GitCompareArrows size={20} />
          </span>
          <h2>Sentence battle</h2>
        </div>
        <p className="panel-description">
          Two sentences. One model. Which sequence is less surprising?
        </p>
        <div className="example-row battle-examples">
          <span>Matchups</span>
          {PAIRS.map((pair) => (
            <button
              key={pair.name}
              disabled={busy}
              onClick={() => update(pair.a, pair.b)}
            >
              {pair.name}
            </button>
          ))}
        </div>
        <div className="battle-inputs">
          {[
            { label: "A", value: a },
            { label: "B", value: b },
          ].map(({ label, value }, i) => (
            <div className={`fighter fighter-${i}`} key={label}>
              <label htmlFor={`sentence-${label}`}>
                <span aria-hidden="true">{label}</span>Sentence {label}
              </label>
              <textarea
                id={`sentence-${label}`}
                rows={3}
                maxLength={2000}
                value={value}
                disabled={busy}
                onChange={(e) =>
                  i === 0
                    ? update(e.target.value, b)
                    : update(a, e.target.value)
                }
              />
              {scores && (
                <div className="fighter-score">
                  <strong>{number(scores[i].ppl)}</strong>
                  <small>PPL · {scores[i].count} tokens</small>
                </div>
              )}
            </div>
          ))}
        </div>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="action-strip">
          <button
            className="button button-primary"
            disabled={busy || !a.trim() || !b.trim()}
            onClick={run}
          >
            {busy ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <GitCompareArrows size={16} />
            )}{" "}
            {busy ? "Comparing sentences…" : "Compare sentences"}
          </button>
          {a.trim() && b.trim() && (
            <SaveButton compact snapshot={{ mode: "battle", a, b }} />
          )}
        </div>
        {scores && (
          <div className="battle-verdict" role="status">
            <Trophy size={24} />
            <div>
              <span className="micro-label">THE RESULT</span>
              <h3>
                {tie
                  ? "An even match"
                  : `Sentence ${winner === 0 ? "A" : "B"} is more predictable`}
              </h3>
              <p>
                {tie
                  ? "Both sequences have the same average negative log-likelihood."
                  : `Its perplexity is ${number(scores[1 - winner].ppl / scores[winner].ppl)}× lower under DistilGPT-2.`}
              </p>
            </div>
          </div>
        )}
      </section>
      <div className="right-stack">
        <section className="card content-card">
          <div className="heading-group">
            <Microscope size={19} />
            <h3>A fair comparison</h3>
          </div>
          <div className="protocol">
            <div>
              <span>01</span>
              <p>
                <b>Same language model</b>Both inputs use the same DistilGPT-2
                weights and byte-pair tokenizer.
              </p>
            </div>
            <div>
              <span>02</span>
              <p>
                <b>Same starting context</b>A document boundary provides context
                for the first token of each sentence.
              </p>
            </div>
            <div>
              <span>03</span>
              <p>
                <b>Length-normalized scores</b>Average loss is taken across
                every scored token, then exponentiated.
              </p>
            </div>
          </div>
          <div className="protocol-result">
            Lower perplexity <ArrowRight size={13} /> less surprise
          </div>
        </section>
        <LabNote>
          A lower score is not a fact check or a grammar verdict. It only says
          that this model found the wording more predictable.
        </LabNote>
      </div>
    </div>
  );
}
