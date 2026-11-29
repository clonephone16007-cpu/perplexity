"use client";
import { useState, useEffect, useRef } from "react";
import {
  SlidersHorizontal,
  Cpu,
  Swords,
  Network,
  BookOpen,
  ArrowUpRight,
  Check,
  X,
} from "lucide-react";
import Link from "next/link";
import { Manual } from "./manual";
import { ModelAnalyzer, Battle } from "./scoring-labs";
import { NgramStudio } from "./ngram-studio";
import {
  MODE_NAMES,
  PRESETS,
  validSnapshot,
  type Mode,
  type Snapshot,
} from "@/lib/lab";
import { CORPORA } from "@/lib/ngram";
import { ErrorNotice } from "./ui";

type Drafts = { [K in Mode]: Extract<Snapshot, { mode: K }> };
const defaults: Drafts = {
  manual: { mode: "manual", tokens: PRESETS[0].tokens },
  model: { mode: "model", text: "The cat sat on the mat." },
  battle: {
    mode: "battle",
    a: "The cat sat on the mat.",
    b: "Mat the on sat cat the.",
  },
  ngram: {
    mode: "ngram",
    corpus: CORPORA[0].text,
    order: 2,
    k: 0.1,
    sentence: "The cat sat on the mat.",
  },
};
const modes: Mode[] = ["manual", "model", "battle", "ngram"];
const icons = {
  manual: SlidersHorizontal,
  model: Cpu,
  battle: Swords,
  ngram: Network,
};
export function Workspace() {
  const [mode, setMode] = useState<Mode>("manual"),
    [drafts, setDrafts] = useState<Drafts>(defaults),
    [ready, setReady] = useState(false),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]),
    region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function readNotebook() {
      const params = new URLSearchParams(window.location.search),
        selected = params.get("mode") as Mode;
      let mode: Mode = modes.includes(selected) ? selected : "manual",
        name = "",
        problem = "";
      const next: Drafts = { ...defaults };
      try {
        const stored = JSON.parse(
          localStorage.getItem("tokenlab-workspace-v1") || "{}",
        );
        for (const m of modes)
          if (validSnapshot(stored[m]) && stored[m].mode === m)
            Object.assign(next, { [m]: stored[m] });
      } catch {
        /* Browser storage can be disabled. */
      }
      const preset = params.get("preset");
      if (preset !== null && /^\d$/.test(preset) && PRESETS[Number(preset)]) {
        next.manual = {
          mode: "manual",
          tokens: PRESETS[Number(preset)].tokens.map((t) => ({ ...t })),
        };
        mode = "manual";
      }
      const id = params.get("experiment");
      if (id) {
        try {
          const response = await fetch(
            `/api/experiments?id=${encodeURIComponent(id)}`,
            { signal: controller.signal },
          );
          const data = await response.json();
          if (!response.ok || !validSnapshot(data.snapshot))
            throw new Error(
              data.error || "This saved setup could not be loaded.",
            );
          Object.assign(next, { [data.snapshot.mode]: data.snapshot });
          mode = data.snapshot.mode;
          name = data.name;
        } catch (e) {
          problem =
            e instanceof Error ? e.message : "Unable to load this experiment.";
        }
      }
      return { next, mode, name, problem };
    }
    void readNotebook().then((result) => {
      if (controller.signal.aborted) return;
      setDrafts(result.next);
      setMode(result.mode);
      setLoaded(result.name);
      setError(result.problem);
      setReady(true);
      if (result.name) {
        setRevision((n) => n + 1);
        window.history.replaceState({}, "", `/?mode=${result.mode}`);
      }
    });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem("tokenlab-workspace-v1", JSON.stringify(drafts));
      } catch {}
    }, 200);
    return () => clearTimeout(timer);
  }, [drafts, ready]);
  useEffect(() => {
    const update = () => {
      const m = new URLSearchParams(window.location.search).get("mode") as Mode;
      setMode(modes.includes(m) ? m : "manual");
    };
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  function select(m: Mode) {
    setMode(m);
    setLoaded("");
    window.history.pushState({}, "", m === "manual" ? "/" : `/?mode=${m}`);
  }
  function saveDraft(s: Snapshot) {
    setDrafts((prev) => ({ ...prev, [s.mode]: s }));
  }
  return (
    <div ref={region} className="workspace">
      <div className="workspace-toolbar">
        <div
          className="experiment-tabs"
          role="tablist"
          aria-label="Experiment modes"
        >
          {modes.map((m, i) => {
            const Icon = icons[m];
            return (
              <button
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                key={m}
                role="tab"
                id={`tab-${m}`}
                aria-controls={`panel-${m}`}
                aria-selected={m === mode}
                tabIndex={m === mode ? 0 : -1}
                onKeyDown={(e) => {
                  const n =
                    e.key === "ArrowRight"
                      ? (i + 1) % 4
                      : e.key === "ArrowLeft"
                        ? (i + 3) % 4
                        : e.key === "Home"
                          ? 0
                          : e.key === "End"
                            ? 3
                            : -1;
                  if (n >= 0) {
                    e.preventDefault();
                    select(modes[n]);
                    tabRefs.current[n]?.focus();
                  }
                }}
                className={
                  m === mode ? "experiment-tab selected" : "experiment-tab"
                }
                onClick={() => select(m)}
              >
                <Icon size={16} />
                <span>{MODE_NAMES[m]}</span>
              </button>
            );
          })}
        </div>
        <Link href="/guide" className="quick-guide">
          <BookOpen size={14} />
          Quick guide
          <ArrowUpRight size={12} />
        </Link>
      </div>
      {loaded && (
        <div className="restore-message" role="status">
          <Check size={15} />
          Loaded “{loaded}”
          <button
            aria-label="Dismiss loaded message"
            className="plain-icon"
            onClick={() => setLoaded("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <div key={revision} className="workspace-panels">
        <div
          role="tabpanel"
          id="panel-manual"
          aria-labelledby="tab-manual"
          hidden={mode !== "manual"}
        >
          <Manual
            tokens={drafts.manual.tokens}
            change={(tokens) => saveDraft({ mode: "manual", tokens })}
          />
        </div>
        <div
          role="tabpanel"
          id="panel-model"
          aria-labelledby="tab-model"
          hidden={mode !== "model"}
        >
          <ModelAnalyzer
            text={drafts.model.text}
            change={(text) => saveDraft({ mode: "model", text })}
            edit={(tokens) => {
              saveDraft({ mode: "manual", tokens });
              select("manual");
              region.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }}
          />
        </div>
        <div
          role="tabpanel"
          id="panel-battle"
          aria-labelledby="tab-battle"
          hidden={mode !== "battle"}
        >
          <Battle
            {...drafts.battle}
            change={(a, b) => saveDraft({ mode: "battle", a, b })}
          />
        </div>
        <div
          role="tabpanel"
          id="panel-ngram"
          aria-labelledby="tab-ngram"
          hidden={mode !== "ngram"}
        >
          <NgramStudio value={drafts.ngram} change={saveDraft} />
        </div>
      </div>
    </div>
  );
}
