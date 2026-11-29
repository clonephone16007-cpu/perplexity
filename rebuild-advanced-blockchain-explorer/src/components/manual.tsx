"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  SlidersHorizontal,
  Layers2,
  ChevronDown,
  RotateCcw,
  Plus,
  Trash2,
  MousePointer2,
  Check,
  Pencil,
  ListOrdered,
} from "lucide-react";
import { PRESETS, percent, metrics, number, type Token } from "@/lib/lab";
import { FormulaCard, MetricsPanel } from "./metrics";
import { LabNote, Modal, SaveButton } from "./ui";

function ProbabilityInput({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const formatted =
    value > 0 && value < 0.001
      ? value.toExponential(1)
      : value.toFixed(
          Math.abs(value * 100 - Math.round(value * 100)) > 0.0001 ? 3 : 2,
        );
  return (
    <input
      type="number"
      min="0"
      max="1"
      step="any"
      title={`Exact probability: ${value}`}
      aria-label={label}
      className="prob-number"
      value={draft ?? formatted}
      onFocus={(e) => {
        setDraft(String(value));
        const input = e.currentTarget;
        requestAnimationFrame(() => input.select());
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        const v = Number(e.target.value);
        if (e.target.value !== "" && Number.isFinite(v) && v >= 0 && v <= 1)
          onChange(v);
      }}
      onBlur={() => {
        if (draft !== null)
          onChange(Math.min(1, Math.max(0, Number(draft) || 0)));
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
export function Manual({
  tokens,
  change,
}: {
  tokens: Token[];
  change: (t: Token[]) => void;
}) {
  const [presets, setPresets] = useState(false),
    [editing, setEditing] = useState<number | "new" | null>(null),
    [word, setWord] = useState(""),
    [prob, setProb] = useState("0.5");
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!presets) return;
    const outside = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) setPresets(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresets(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [presets]);
  function update(i: number, p: number) {
    change(tokens.map((t, j) => (j === i ? { ...t, p } : t)));
  }
  function edit(i: number | "new") {
    setEditing(i);
    setWord(i === "new" ? "" : tokens[i].text);
    setProb(i === "new" ? "0.5" : String(tokens[i].p));
  }
  function commit(e: React.FormEvent) {
    e.preventDefault();
    const p = Number(prob);
    if (!word.trim() || prob === "" || !Number.isFinite(p) || p < 0 || p > 1)
      return;
    const item = { text: word.trim(), p };
    change(
      editing === "new"
        ? [...tokens, item]
        : tokens.map((t, i) => (i === editing ? item : t)),
    );
    setEditing(null);
  }
  return (
    <div className="workspace-grid">
      <section className="card playground-card">
        <div className="card-intro">
          <div className="panel-heading">
            <div className="heading-group">
              <span className="panel-icon blue">
                <SlidersHorizontal size={20} />
              </span>
              <h2>Token playground</h2>
            </div>
            <div className="preset-wrap" ref={menu}>
              <button
                className="button preset-button"
                onClick={() => setPresets(!presets)}
                aria-expanded={presets}
              >
                <Layers2 size={14} />
                Presets
                <ChevronDown size={13} />
              </button>
              {presets && (
                <div className="preset-menu">
                  <span className="micro-label">LOAD A PRESET</span>
                  {PRESETS.map((p) => (
                    <button
                      key={p.name}
                      onClick={() => {
                        change(p.tokens.map((t) => ({ ...t })));
                        setPresets(false);
                      }}
                    >
                      <span>
                        <strong>{p.name}</strong>
                        <small>{p.description}</small>
                      </span>
                      {JSON.stringify(p.tokens) === JSON.stringify(tokens) && (
                        <Check size={15} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <p className="panel-description">
            Adjust each token’s probability and watch the perplexity change.
          </p>
        </div>
        <div className="playground-body">
          <div className="sequence-box">
            <div className="label-line">
              <span className="micro-label">TOKEN SEQUENCE</span>
              <span className="token-counter">{tokens.length} tokens</span>
            </div>
            <div className="token-sequence">
              {tokens.map((t, i) => (
                <button
                  key={i}
                  className={`token-chip color-${i % 6}`}
                  title={`Edit ${t.text} · ${percent(t.p)} probability`}
                  aria-label={`Edit token ${i + 1}: ${t.text}`}
                  onClick={() => edit(i)}
                >
                  {t.text}
                </button>
              ))}
              <button
                className="add-token"
                onClick={() => edit("new")}
                disabled={tokens.length >= 20}
                aria-label="Add token"
                title="Add token"
              >
                <Plus size={17} />
              </button>
            </div>
          </div>
          <div className="prob-heading">
            <h3>Token probabilities</h3>
            <span className="drag-hint">
              <MousePointer2 size={12} />
              Drag to adjust
            </span>
            <span className="mobile-score">
              Live PPL <b>{number(metrics(tokens).ppl)}</b>
            </span>
          </div>
          <div className="slider-list">
            {tokens.map((t, i) => (
              <div className="slider-row" key={i}>
                <span className="token-index">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <button
                  className="row-token"
                  onClick={() => edit(i)}
                  title={`Edit ${t.text}`}
                >
                  <i className={`dot-color-${i % 6}`} />
                  <span>{t.text}</span>
                </button>
                <input
                  className="prob-slider"
                  type="range"
                  min="0"
                  max="1"
                  step="0.001"
                  value={t.p}
                  onChange={(e) => update(i, Number(e.target.value))}
                  style={{ "--fill": `${t.p * 100}%` } as CSSProperties}
                  aria-label={`Probability of ${t.text}, token ${i + 1}`}
                  aria-valuetext={percent(t.p)}
                />
                <ProbabilityInput
                  label={`Exact probability for token ${i + 1}`}
                  value={t.p}
                  onChange={(p) => update(i, p)}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="card-footer">
          <button
            className="text-button muted"
            onClick={() => change(PRESETS[0].tokens.map((t) => ({ ...t })))}
          >
            <RotateCcw size={14} />
            Reset
          </button>
          <SaveButton snapshot={{ mode: "manual", tokens }} />
        </div>
      </section>
      <div className="right-stack">
        <MetricsPanel tokens={tokens} />
        <FormulaCard tokens={tokens} />
        <LabNote>
          Try lowering just one token’s probability. Even a single unexpected
          token can lift the whole sequence’s perplexity.
        </LabNote>
      </div>
      {editing !== null && (
        <Modal
          title={editing === "new" ? "Add a token" : "Edit token"}
          close={() => setEditing(null)}
        >
          <p className="modal-description">
            A manual token is a word or text fragment with a probability you
            choose.
          </p>
          <form onSubmit={commit}>
            <div className="form-two">
              <label className="field-label">
                <span>
                  <Pencil size={13} />
                  Token text
                </span>
                <input
                  className="field"
                  autoFocus
                  required
                  maxLength={32}
                  placeholder="e.g. moon"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                />
              </label>
              <label className="field-label">
                <span>
                  <ListOrdered size={13} />
                  Probability
                </span>
                <input
                  className="field"
                  type="number"
                  min="0"
                  max="1"
                  step="any"
                  required
                  value={prob}
                  onChange={(e) => setProb(e.target.value)}
                />
              </label>
            </div>
            <div className="modal-actions">
              {typeof editing === "number" && (
                <button
                  className="button button-danger-ghost mr-auto"
                  disabled={tokens.length <= 1}
                  type="button"
                  onClick={() => {
                    change(tokens.filter((_, i) => i !== editing));
                    setEditing(null);
                  }}
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              )}
              <button
                type="button"
                className="button button-light"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button className="button button-primary" disabled={!word.trim()}>
                {editing === "new" ? "Add token" : "Apply changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
