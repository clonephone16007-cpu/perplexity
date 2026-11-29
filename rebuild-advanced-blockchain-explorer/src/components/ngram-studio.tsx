"use client";
import { useMemo, useState, type CSSProperties } from "react";
import {
  Network,
  ChevronDown,
  Dices,
  Undo2,
  RotateCcw,
  WandSparkles,
  Database,
  GitCompareArrows,
  LoaderCircle,
  ArrowRight,
} from "lucide-react";
import { CORPORA, EOS, train, sample, words, type Order } from "@/lib/ngram";
import { analyzeText, metrics, number, type Snapshot } from "@/lib/lab";
import { ErrorNotice, LabNote, SaveButton } from "./ui";
import { Transitions } from "./transitions";

type State = Extract<Snapshot, { mode: "ngram" }>;
export function NgramStudio({
  value,
  change,
}: {
  value: State;
  change: (s: State) => void;
}) {
  const { corpus, order, k, sentence } = value;
  const model = useMemo(() => train(corpus, order), [corpus, order]);
  const [history, setHistory] = useState<string[]>([]),
    [generated, setGenerated] = useState<string[]>([]),
    [neural, setNeural] = useState<{
      ppl: number;
      count: number;
      text: string;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const ended = history.at(-1) === EOS || history.length >= 30;
  function update(part: Partial<State>) {
    change({ ...value, ...part });
    if ("corpus" in part || "order" in part || "k" in part) {
      setHistory([]);
      setGenerated([]);
    }
    setError("");
  }
  function append(s: string) {
    if (!ended) setHistory((h) => [...h, s]);
  }
  const valid = model.sentenceCount > 0,
    scored = valid && words(sentence).length ? model.score(sentence, k) : null;
  const name = ["Unigram", "Bigram", "Trigram"][order - 1];
  async function compare() {
    setBusy(true);
    setError("");
    try {
      const result = await analyzeText(sentence),
        m = metrics(result.tokens);
      setNeural({ ppl: m.ppl, count: m.count, text: sentence });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not run neural comparison.",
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
              <span className="panel-icon mint">
                <Network size={20} />
              </span>
              <h2>N-gram studio</h2>
            </div>
            <div className="select-wrap">
              <select
                aria-label="Choose corpus preset"
                value=""
                onChange={(e) =>
                  update({ corpus: CORPORA[Number(e.target.value)].text })
                }
              >
                <option value="" disabled>
                  Corpus presets
                </option>
                {CORPORA.map((c, i) => (
                  <option value={i} key={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={12} />
            </div>
          </div>
          <p className="panel-description">
            Train a transparent language model from your own sentences.
          </p>
          <div className="label-line spaced">
            <label className="field-label" htmlFor="corpus">
              Training corpus
            </label>
            <span className="live-pill">
              <i />
              Trains live
            </span>
          </div>
          <textarea
            className="field corpus-input"
            id="corpus"
            rows={6}
            value={corpus}
            maxLength={12000}
            onChange={(e) => update({ corpus: e.target.value })}
          />
          <div className="input-hint">
            <span>New lines and . ! ? separate sentences.</span>
            <span>{corpus.length}/12000</span>
          </div>
          <div className="ngram-controls">
            <div>
              <span className="field-label">Model order</span>
              <div className="segmented">
                {[1, 2, 3].map((i) => (
                  <button
                    key={i}
                    className={i === order ? "selected" : ""}
                    aria-pressed={i === order}
                    onClick={() => update({ order: i as Order })}
                  >
                    {["Unigram", "Bigram", "Trigram"][i - 1]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="field-label label-line" htmlFor="smoothing">
                Add-k smoothing <code>k = {number(k, 2)}</code>
              </label>
              <input
                id="smoothing"
                type="range"
                className="prob-slider"
                min="0"
                max="1"
                step="0.01"
                value={k}
                style={{ "--fill": `${k * 100}%` } as CSSProperties}
                onChange={(e) => update({ k: Number(e.target.value) })}
              />
            </div>
          </div>
          {!valid && (
            <ErrorNotice>
              Add at least one word to train your model.
            </ErrorNotice>
          )}
          <div className="action-strip">
            <span className="training-status">
              <i />
              {valid ? `${name} model trained` : "Waiting for a corpus"}
            </span>
            {valid && <SaveButton snapshot={value} compact />}
          </div>
        </section>
        {valid && (
          <>
            <section className="card content-card">
              <div className="heading-group">
                <Network size={18} />
                <h3>Build a sequence</h3>
              </div>
              <p className="panel-description">
                Follow the learned transitions or sample the next token.
              </p>
              <div className="builder-text">
                <span className="boundary">‹start›</span>
                {history.map((s, i) => (
                  <span key={i} className={s === EOS ? "boundary" : ""}>
                    {s}
                  </span>
                ))}
                {!history.length && <i>Choose a continuation below…</i>}
              </div>
              <div className="button-row">
                <button
                  className="button button-light"
                  disabled={ended}
                  onClick={() => {
                    const s = sample(model.distribution(history, k));
                    if (s) append(s);
                  }}
                >
                  <Dices size={14} />
                  Sample next
                </button>
                <button
                  className="text-button"
                  disabled={!history.length}
                  onClick={() => setHistory(history.slice(0, -1))}
                >
                  <Undo2 size={13} />
                  Undo
                </button>
                <button
                  className="text-button"
                  disabled={!history.length}
                  onClick={() => setHistory([])}
                >
                  <RotateCcw size={13} />
                  Start over
                </button>
              </div>
              <Transitions
                model={model}
                history={history}
                k={k}
                ended={ended}
                choose={append}
              />
            </section>
            <section className="card content-card">
              <div className="panel-heading">
                <div className="heading-group">
                  <WandSparkles size={18} />
                  <h3>Sentence generator</h3>
                </div>
                <button
                  className="button button-light"
                  onClick={() =>
                    setGenerated(
                      Array.from({ length: 3 }, () => model.generate(k)),
                    )
                  }
                >
                  <Dices size={14} />
                  {generated.length ? "Regenerate" : "Generate 3"}
                </button>
              </div>
              <p className="panel-description">
                Sample from your model until an end token, or a 30-token limit.
              </p>
              {generated.length > 0 && (
                <ol className="generated-list">
                  {generated.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </div>
      <div className="right-stack">
        <section className="card content-card">
          <div className="heading-group">
            <Database size={18} />
            <h3>Corpus overview</h3>
          </div>
          <div className="corpus-stats">
            <div>
              <b>{model.sentenceCount}</b>
              <span>sentences</span>
            </div>
            <div>
              <b>{model.vocabulary.length}</b>
              <span>unique words</span>
            </div>
            <div>
              <b>{model.tokenCount}</b>
              <span>observations</span>
            </div>
          </div>
          <div className="small-formula">
            P(w | h) ={" "}
            <span className="fraction">
              <i>C(h, w) + k</i>
              <i>C(h) + kV</i>
            </span>
          </div>
          <p className="fine-print">
            Vocabulary size V = {model.vocab.length}, including end and unknown
            tokens. Start markers provide context only.
          </p>
        </section>
        {valid && (
          <section className="card content-card">
            <div className="heading-group">
              <GitCompareArrows size={18} />
              <h3>Score a sentence</h3>
            </div>
            <label className="field-label spaced" htmlFor="ngram-sentence">
              Test sequence
            </label>
            <textarea
              rows={2}
              id="ngram-sentence"
              className="field"
              maxLength={2000}
              value={sentence}
              disabled={busy}
              onChange={(e) => update({ sentence: e.target.value })}
            />
            {scored ? (
              <>
                <div className="ngram-score">
                  <span>{name} perplexity</span>
                  <strong>{number(metrics(scored).ppl)}</strong>
                </div>
                <p className="fine-print">
                  {scored.length} scored word tokens, including ‹end›.{" "}
                  {scored.some((t) => !t.p)
                    ? "An unseen event has zero probability. Increase k to smooth it."
                    : "Unknown words are mapped to ‹unk›."}
                </p>
                <button
                  className="inline-link"
                  onClick={compare}
                  disabled={busy}
                >
                  {busy ? (
                    <LoaderCircle size={14} className="spin" />
                  ) : (
                    <ArrowRight size={14} />
                  )}{" "}
                  {busy ? "Running inference…" : "Compare with DistilGPT-2"}
                </button>
                {neural && neural.text === sentence && (
                  <div className="comparison-note">
                    <b>DistilGPT-2: {number(neural.ppl)} PPL</b>
                    <p>
                      {neural.count} BPE tokens, no end token. Different
                      tokenizations mean the two scores are not directly
                      rankable.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="fine-print">
                Enter at least one word to see its perplexity.
              </p>
            )}
            {error && <ErrorNotice>{error}</ErrorNotice>}
          </section>
        )}
        <LabNote title="Why smoothing matters">
          With k = 0, an unseen transition has zero probability. Add-k smoothing
          reserves some probability for every vocabulary entry.
        </LabNote>
      </div>
    </div>
  );
}
