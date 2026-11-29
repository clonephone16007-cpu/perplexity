"use client";
import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Braces,
  ChevronDown,
  Info,
  Sigma,
} from "lucide-react";
import { metrics, number, percent, type Token } from "@/lib/lab";
import Link from "next/link";

export function Sparkline({ values }: { values: number[] }) {
  const finite = values.filter(Number.isFinite),
    max = Math.max(1, ...finite) * 1.15;
  const points = values.map((v, i) => [
    3 + (i / Math.max(1, values.length - 1)) * 112,
    51 - (Math.min(v, max) / max) * 43,
  ]);
  // Monotone slopes avoid overshooting the range between observations.
  const path = points.reduce((d, [x, y], i) => {
    if (!i) return `M${x},${y}`;
    const [px, py] = points[i - 1];
    const mid = (x + px) / 2;
    return `${d} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, "");
  return (
    <svg
      viewBox="0 0 120 60"
      className="sparkline"
      role="img"
      aria-label="Surprisal in bits for each token"
    >
      <defs>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5375fa" stopOpacity=".2" />
          <stop offset="1" stopColor="#5375fa" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[17, 35, 52].map((y) => (
        <line
          key={y}
          x1="0"
          x2="120"
          y1={y}
          y2={y}
          stroke="currentColor"
          opacity=".17"
          strokeDasharray="2 3"
        />
      ))}
      <path
        d={`${path} L${points.at(-1)?.[0] || 3},59 L3,59 Z`}
        fill="url(#spark-fill)"
      />
      <path
        d={path}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {points
        .filter((_, i) => i === 0 || i === points.length - 1)
        .map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" fill="currentColor" />
        ))}
    </svg>
  );
}
export function MetricsPanel({
  tokens,
  source = "Manual probabilities",
}: {
  tokens: Token[];
  source?: string;
}) {
  const m = metrics(tokens),
    [info, setInfo] = useState(false);
  const condition =
    m.ppl <= 2
      ? "Low surprise"
      : m.ppl <= 10
        ? "Moderate surprise"
        : m.ppl < 100
          ? "High surprise"
          : "Very high surprise";
  return (
    <section className="card metrics-card">
      <div className="panel-heading">
        <div className="heading-group">
          <Activity size={20} />
          <h2>Live metrics</h2>
        </div>
        <span className="live-pill">
          <i />
          Live
        </span>
      </div>
      <div className="score-surface">
        <div className="score-label">
          PERPLEXITY
          <button
            className="plain-icon"
            onClick={() => setInfo(!info)}
            aria-label="Explain perplexity"
            aria-expanded={info}
          >
            <Info size={13} />
          </button>
        </div>
        <div className="score-display">
          <div>
            <output data-testid="ppl-score">{number(m.ppl)}</output>
            <span className="score-unit">PPL</span>
          </div>
          <Sparkline values={tokens.map((t) => -Math.log2(t.p))} />
        </div>
        <div className="score-caption">
          <span className="score-dot" />
          {condition}
        </div>
        {info && (
          <p className="score-info">
            The reciprocal geometric mean of the observed probabilities. Lower
            means less surprise. Descriptive bands (2, 10, 100 PPL) are teaching
            aids, not model-quality benchmarks.
          </p>
        )}
      </div>
      <div className="metrics-row">
        <div>
          <span>Cross-entropy</span>
          <strong>
            {number(m.bits)} <small>bits/token</small>
          </strong>
        </div>
        <div>
          <span>Token count</span>
          <strong>
            {m.count} <small>tokens</small>
          </strong>
        </div>
      </div>
      <div className="metric-source">
        <span className="small-dot" />
        {source}
        <span className="metric-source-right">
          {percent(m.geometricMean)} geom. mean
        </span>
      </div>
    </section>
  );
}
export function FormulaCard({ tokens }: { tokens: Token[] }) {
  const [open, setOpen] = useState(false),
    m = metrics(tokens);
  return (
    <section className="card formula-card">
      <div className="heading-group">
        <span className="formula-icon">
          <Sigma size={17} />
        </span>
        <h3>Behind the numbers</h3>
      </div>
      <div className="formula-display">
        <span>PPL</span>
        <span>=</span>
        <span>exp</span>
        <span className="big-paren">(</span>
        <span>−</span>
        <span className="fraction">
          <i>1</i>
          <i>N</i>
        </span>
        <span className="sum">∑</span>
        <span>
          ln <i>p</i>
          <sub>i</sub>
        </span>
        <span className="big-paren">)</span>
      </div>
      <p>
        Perplexity is the exponential of the average negative log probability.
      </p>
      <button
        className="formula-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <Braces size={14} /> {open ? "Hide calculation" : "Inspect calculation"}
        <ChevronDown size={14} className={open ? "rotate" : ""} />
      </button>
      {open && (
        <div className="calculation">
          <div className="micro-label">CURRENT SEQUENCE</div>
          <p>
            Scored tokens: <b>{m.count}</b>
          </p>
          <p>
            Sum of −ln(p): <b>{number(m.nats * m.count, 4)}</b>
          </p>
          <p>
            Mean loss: <b>{number(m.nats, 4)} nats</b>
          </p>
          <p>
            exp({number(m.nats, 4)}) = <b>{number(m.ppl, 4)}</b>
          </p>
          <Link href="/guide#perplexity">
            Read the derivation <ArrowUpRight size={12} />
          </Link>
        </div>
      )}
    </section>
  );
}
