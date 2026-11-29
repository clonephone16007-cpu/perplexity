"use client";
import { useState } from "react";
import {
  Network,
  Table2,
  ChartNoAxesColumnIncreasing,
  ArrowUpRight,
} from "lucide-react";
import { train, type Choice } from "@/lib/ngram";
import { percent } from "@/lib/lab";
export function Transitions({
  model,
  history,
  k,
  choose,
  ended,
}: {
  model: ReturnType<typeof train>;
  history: string[];
  k: number;
  choose: (s: string) => void;
  ended: boolean;
}) {
  const [view, setView] = useState<"next" | "map" | "graph">("next");
  const distribution = model.distribution(history, k),
    context = model.contextKey(history) || "all tokens";
  const rows = [...model.totals].sort((a, b) => b[1] - a[1]).slice(0, 6),
    cols = model.vocab.slice(0, 6);
  const choices = distribution.filter((t) => t.p > 0).slice(0, 6);
  return (
    <div className="transition-area">
      <div className="mini-tabs" aria-label="Transition visualization">
        {[
          {
            id: "next",
            label: "Next tokens",
            Icon: ChartNoAxesColumnIncreasing,
          },
          { id: "map", label: "Probability map", Icon: Table2 },
          { id: "graph", label: "Graph", Icon: Network },
        ].map(({ id, label, Icon }) => (
          <button
            aria-pressed={view === id}
            key={id}
            className={view === id ? "selected" : ""}
            onClick={() => setView(id as typeof view)}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>
      {view === "next" ? (
        <div className="next-choices">
          {ended ? (
            <p className="fine-print">
              Sentence complete. Start over to build a new sequence.
            </p>
          ) : choices.length ? (
            <>
              <p className="fine-print">
                Top continuations after <b>{context}</b>. Select one to append
                it.
              </p>
              {choices.map((t) => (
                <button
                  className="choice-row"
                  key={t.text}
                  onClick={() => choose(t.text)}
                >
                  <code>{t.text}</code>
                  <span className="bar-track">
                    <i style={{ width: `${(t.p / choices[0].p) * 100}%` }} />
                  </span>
                  <span>{percent(t.p)}</span>
                  <ArrowUpRight size={12} />
                </button>
              ))}
            </>
          ) : (
            <p className="fine-print">
              No observed continuation. Increase smoothing or start again.
            </p>
          )}
        </div>
      ) : view === "graph" ? (
        <>
          <Graph choices={choices} context={context} />
          <p className="fine-print">
            Edges show the most likely next tokens for the current context.
            Width encodes probability.
          </p>
        </>
      ) : (
        <div className="heatmap-wrap">
          <table className="heatmap">
            <caption>Conditional probability by context</caption>
            <thead>
              <tr>
                <th>Context ↓</th>
                {cols.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([context]) => (
                <tr key={context}>
                  <th>{context || "all"}</th>
                  {cols.map((c) => {
                    const p = model.probability(
                      context ? context.split(" ") : [],
                      c,
                      k,
                    );
                    return (
                      <td
                        key={c}
                        style={{
                          background: `rgba(85, 105, 246, ${0.04 + p * 0.65})`,
                        }}
                        title={`P(${c} | ${context || "all"}) = ${p.toPrecision(5)}`}
                      >
                        {percent(p)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fine-print">
            Up to six contexts and six vocabulary entries are shown. Omitted
            columns still contribute to the full distribution.
          </p>
        </div>
      )}
    </div>
  );
}
function Graph({ choices, context }: { choices: Choice[]; context: string }) {
  const height = Math.max(110, choices.length * 39),
    middle = height / 2;
  return (
    <svg
      className="transition-svg"
      viewBox={`0 0 440 ${height}`}
      role="img"
      aria-label={`Next-token transition graph from ${context}`}
    >
      <rect
        x="8"
        y={middle - 20}
        width="130"
        height="40"
        rx="7"
        className="graph-source"
      />
      <text x="73" y={middle + 4} textAnchor="middle">
        {context.slice(0, 17)}
      </text>
      {choices.map((c, i) => {
        const y = 19 + i * 39;
        return (
          <g key={c.text}>
            <path
              d={`M138 ${middle} C205 ${middle}, 240 ${y}, 305 ${y}`}
              fill="none"
              stroke="#8d9fe9"
              strokeWidth={1 + c.p * 6}
            />
            <circle cx="305" cy={y} r="3" fill="#4968eb" />
            <rect
              x="312"
              y={y - 14}
              width="124"
              height="28"
              rx="5"
              className="graph-target"
            />
            <text x="321" y={y + 4}>
              {c.text.slice(0, 10)}
            </text>
            <text x="428" y={y + 4} textAnchor="end" className="graph-p">
              {percent(c.p)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
