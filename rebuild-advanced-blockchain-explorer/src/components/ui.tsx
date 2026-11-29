"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  X,
  BookmarkPlus,
  BookmarkCheck,
  Check,
  ArrowUpRight,
  LoaderCircle,
  Lightbulb,
  TriangleAlert,
} from "lucide-react";
import { describeSnapshot, type Snapshot } from "@/lib/lab";

export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const prev = document.activeElement as HTMLElement;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      prev?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const b = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom
          )
            close();
        }
      }}
    >
      <div className="modal-heading">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function SaveButton({
  snapshot,
  compact = false,
}: {
  snapshot: Snapshot;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false),
    [error, setError] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), snapshot }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setSaved(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to save. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={compact ? "text-button" : "button button-light"}
        onClick={() => {
          setName(describeSnapshot(snapshot).slice(0, 70));
          setOpen(true);
          setSaved(false);
          setError("");
        }}
      >
        <BookmarkPlus size={15} />
        Save experiment
      </button>
      {open && (
        <Modal
          title={saved ? "Experiment saved" : "Save experiment"}
          close={() => {
            if (!busy) setOpen(false);
          }}
        >
          {saved ? (
            <div className="saved-success">
              <span className="success-mark">
                <BookmarkCheck size={24} />
              </span>
              <p>
                <strong>{name}</strong> is now in your experiment library.
              </p>
              <div className="button-row">
                <button
                  className="button button-light"
                  onClick={() => setOpen(false)}
                >
                  Keep exploring
                </button>
                <Link className="button button-primary" href="/library">
                  Open library <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={save}>
              <p className="modal-description">
                Keep this setup and pick it up later, exactly as you left it.
              </p>
              <label className="field-label" htmlFor="experiment-name">
                Experiment name
              </label>
              <input
                className="field"
                id="experiment-name"
                autoFocus
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <p className="fine-print">
                Private to this browser. Only explicitly saved experiments are
                stored on the server.
              </p>
              {error && <ErrorNotice>{error}</ErrorNotice>}
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-light"
                  disabled={busy}
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="button button-primary"
                  disabled={busy || !name.trim()}
                >
                  {busy ? (
                    <LoaderCircle className="spin" size={15} />
                  ) : (
                    <Check size={15} />
                  )}
                  Save to library
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <div className="error-notice" role="alert">
      <TriangleAlert size={16} />
      <span>{children}</span>
    </div>
  );
}
export function LabNote({
  children,
  title = "Lab note",
}: {
  children: ReactNode;
  title?: string;
}) {
  return (
    <aside className="lab-note">
      <div className="note-heading">
        <Lightbulb size={16} />
        <span>{title}</span>
      </div>
      <p>{children}</p>
    </aside>
  );
}
