"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Plus,
  ArrowUpRight,
  Trash2,
  Search,
  LoaderCircle,
  ChevronDown,
  Download,
  Layers2,
  SlidersHorizontal,
  Network,
  Cpu,
  Swords,
  BookMarked,
} from "lucide-react";
import {
  MODE_NAMES,
  describeSnapshot,
  metrics,
  number,
  type SavedExperiment,
  type Mode,
} from "@/lib/lab";
import { Modal, ErrorNotice } from "./ui";
const icons = {
  manual: SlidersHorizontal,
  model: Cpu,
  battle: Swords,
  ngram: Network,
};
export function ExperimentLibrary() {
  const [items, setItems] = useState<SavedExperiment[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState<"all" | Mode>("all"),
    [sort, setSort] = useState("recent"),
    [remove, setRemove] = useState<SavedExperiment | null>(null),
    [deleting, setDeleting] = useState(false);
  const fetchLibrary = useCallback((signal?: AbortSignal) => {
    return fetch("/api/experiments", { cache: "no-store", signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        return body as SavedExperiment[];
      })
      .then((experiments) => {
        if (signal?.aborted) return;
        setItems(experiments);
        setError("");
      })
      .catch((error: unknown) => {
        if (!signal?.aborted) setError(error instanceof Error ? error.message : "Your library could not be loaded.");
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void fetchLibrary(controller.signal);
    return () => controller.abort();
  }, [fetchLibrary]);
  function load() {
    setLoading(true);
    setError("");
    void fetchLibrary();
  }
  async function del() {
    if (!remove) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/experiments?id=${remove.id}`, {
        method: "DELETE",
      });
      if (!r.ok) throw new Error((await r.json()).error);
      setItems((all) => all.filter((s) => s.id !== remove.id));
      setRemove(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete experiment.");
      setRemove(null);
    } finally {
      setDeleting(false);
    }
  }
  function download() {
    const blob = new Blob(
      [JSON.stringify({ format: "tokenlab-v1", experiments: items }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tokenlab-experiments.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }
  const filtered = items
    .filter(
      (s) =>
        (filter === "all" || s.snapshot.mode === filter) &&
        (s.name + describeSnapshot(s.snapshot))
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : b.createdAt.localeCompare(a.createdAt),
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="section-kicker">
            <Bookmark size={13} />
            YOUR NOTEBOOK
          </span>
          <h1>
            Saved experiments<span>.</span>
          </h1>
          <p>
            Your setups, probabilities, and corpora. Ready to explore again.
          </p>
        </div>
        <Link href="/" className="button button-primary">
          <Plus size={16} />
          New experiment
        </Link>
      </div>
      <div className="library-heading">
        <h2>
          Your library <span>{items.length}</span>
        </h2>
        {items.length > 0 && (
          <button className="text-button" onClick={download}>
            <Download size={14} />
            Export JSON
          </button>
        )}
      </div>
      {error && (
        <>
          <ErrorNotice>{error}</ErrorNotice>
          <button className="button button-light mt-3" onClick={load}>
            Retry loading
          </button>
        </>
      )}
      {loading ? (
        <div className="empty-state" role="status">
          <LoaderCircle className="spin" />
          Loading your experiments…
        </div>
      ) : items.length ? (
        <>
          <div className="library-filters">
            <div className="search-field">
              <Search size={16} />
              <input
                aria-label="Search saved experiments"
                placeholder="Search experiments…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="select-wrap">
              <select
                aria-label="Filter by experiment mode"
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
              >
                <option value="all">All modes</option>
                {Object.entries(MODE_NAMES).map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} />
            </div>
            <div className="select-wrap">
              <select
                aria-label="Sort experiments"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="recent">Most recent</option>
                <option value="name">Name A–Z</option>
              </select>
              <ChevronDown size={13} />
            </div>
          </div>
          <div className="library-grid">
            {filtered.map((item) => {
              const Icon = icons[item.snapshot.mode];
              return (
                <article className="card saved-card" key={item.id}>
                  <div className="panel-heading">
                    <span className={`mode-tag tag-${item.snapshot.mode}`}>
                      <Icon size={13} />
                      {MODE_NAMES[item.snapshot.mode]}
                    </span>
                    <button
                      className="icon-button delete-button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => setRemove(item)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <h3>{item.name}</h3>
                  <p>{describeSnapshot(item.snapshot)}</p>
                  {item.snapshot.mode === "manual" && (
                    <div className="saved-metrics">
                      <b>{number(metrics(item.snapshot.tokens).ppl)} PPL</b>
                      <span>{item.snapshot.tokens.length} tokens</span>
                    </div>
                  )}
                  <div className="saved-bottom">
                    <time dateTime={item.createdAt}>
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </time>
                    <Link href={`/?experiment=${item.id}`}>
                      Open <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
          {!filtered.length && (
            <div className="empty-state small">
              <Search size={25} />
              <h3>No matching experiments</h3>
              <button
                className="text-button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </>
      ) : (
        !error && (
          <div className="empty-state">
            <div className="empty-illustration">
              <span />
              <span />
              <BookMarked size={29} />
            </div>
            <h2>No saved experiments yet</h2>
            <p>
              Choose <b>Save experiment</b> in any workspace to keep a copy
              here.
              <br />
              Your private library is linked to this browser.
            </p>
            <Link className="button button-primary" href="/">
              Open the playground <ArrowUpRight size={15} />
            </Link>
          </div>
        )
      )}
      <div className="starter-heading">
        <div className="heading-group">
          <Layers2 size={18} />
          <h2>Starting points</h2>
        </div>
        <p>Pick a ready-to-run experiment and make it your own.</p>
      </div>
      <div className="starter-grid">
        {[
          {
            n: "01",
            type: "manual",
            title: "The unexpected ending",
            desc: "See how one rare token changes a whole sequence.",
            href: "/?mode=manual&preset=1",
            bars: [0.9, 0.8, 0.95, 0.01],
          },
          {
            n: "02",
            type: "manual",
            title: "Equal uncertainty",
            desc: "Give each token a one-in-eight chance. Predict the score.",
            href: "/?mode=manual&preset=2",
            bars: [0.45, 0.45, 0.45, 0.45, 0.45],
          },
          {
            n: "03",
            type: "ngram",
            title: "A model of your own",
            desc: "Train a bigram model and follow its next-token choices.",
            href: "/?mode=ngram",
            bars: [0.3, 0.7, 0.44, 0.9, 0.55, 0.65],
          },
        ].map((x) => (
          <Link
            className={`starter-card starter-${x.n}`}
            href={x.href}
            key={x.n}
          >
            <div className="label-line">
              <span className="micro-label">EXPERIMENT {x.n}</span>
              <ArrowUpRight size={17} />
            </div>
            <div className="starter-bars" aria-hidden="true">
              {x.bars.map((v, i) => (
                <i key={i} style={{ height: `${12 + v * 35}px` }} />
              ))}
            </div>
            <h3>{x.title}</h3>
            <p>{x.desc}</p>
          </Link>
        ))}
      </div>
      {remove && (
        <Modal
          title="Delete experiment?"
          close={() => {
            if (!deleting) setRemove(null);
          }}
        >
          <p className="modal-description">
            “{remove.name}” will be permanently removed from your library. Your
            current workspace won’t change.
          </p>
          <div className="modal-actions">
            <button
              className="button button-light"
              disabled={deleting}
              onClick={() => setRemove(null)}
            >
              Keep experiment
            </button>
            <button
              className="button button-danger"
              disabled={deleting}
              onClick={del}
            >
              {deleting ? (
                <LoaderCircle className="spin" size={14} />
              ) : (
                <Trash2 size={14} />
              )}
              Delete experiment
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
