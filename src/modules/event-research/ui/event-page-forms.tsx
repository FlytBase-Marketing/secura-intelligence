"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@/shared/kit";
import { addToEventAction, deleteRecordAction, uploadDeckAction } from "../server/actions";
import s from "./event-views.module.css";

type Result = { ok: true } | { ok: false; error: string };
function useSave() {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const save = (run: () => Promise<Result>, done?: () => void) =>
    start(async () => {
      const res = await run();
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      done?.();
      router.refresh();
    });
  return { pending, save };
}

/** Team notes: one shared box, Add note, newest first. */
export function AddNoteForm({ event }: { event: string }) {
  const [text, setText] = useState("");
  const { pending, save } = useSave();
  return (
    <form
      className={s.noteForm}
      onSubmit={(e) => {
        e.preventDefault();
        save(() => addToEventAction({ object: "team_note", event, name: text }), () => setText(""));
      }}
    >
      <textarea aria-label="Note" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Why in or out, what to check, who to meet…" maxLength={2000} />
      <Button type="submit" disabled={pending || text.trim() === ""}>
        Add note
      </Button>
    </form>
  );
}

/** Add a key signal: For, Against or Open question, and the line. */
export function AddSignalForm({ event }: { event: string }) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState("For");
  const { pending, save } = useSave();
  return (
    <form
      className={s.signalForm}
      onSubmit={(e) => {
        e.preventDefault();
        save(() => addToEventAction({ object: "key_signal", event, name: text, kind }), () => setText(""));
      }}
    >
      <select aria-label="Kind of signal" value={kind} onChange={(e) => setKind(e.target.value)}>
        <option>For</option>
        <option>Against</option>
        <option>Open question</option>
      </select>
      <input aria-label="Signal" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a signal" maxLength={500} />
      <button type="submit" disabled={pending || text.trim() === ""}>
        Add signal
      </button>
    </form>
  );
}

/** Add a source link under About the event. */
export function AddSourceForm({ event }: { event: string }) {
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const { pending, save } = useSave();
  return (
    <form
      className={s.inlineForm}
      onSubmit={(e) => {
        e.preventDefault();
        save(
          () => addToEventAction({ object: "event_source", event, name: title, link }),
          () => {
            setTitle("");
            setLink("");
          },
        );
      }}
    >
      <input aria-label="Source title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" maxLength={200} />
      <input aria-label="Source link" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" />
      <Button type="submit" disabled={pending || title.trim() === "" || link.trim() === ""}>
        Add source
      </Button>
    </form>
  );
}

/** Upload decks: PDF, PowerPoint or Keynote, up to 15 MB each. */
export function UploadDeck({ event }: { event: string }) {
  const input = useRef<HTMLInputElement>(null);
  const { pending, save } = useSave();
  return (
    <label className={s.upload}>
      <b>{pending ? "Uploading…" : "Upload a deck"}</b>
      PDF, PowerPoint or Keynote, up to 15 MB: sales deck, sponsor pack, prospectus
      <input
        ref={input}
        type="file"
        accept=".pdf,.ppt,.pptx,.key"
        disabled={pending}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const form = new FormData();
          form.set("event", event);
          form.set("file", file);
          save(() => uploadDeckAction(form), () => {
            if (input.current) input.current.value = "";
          });
        }}
      />
    </label>
  );
}

/** Remove a note, signal, source or deck from the event (it can be restored; the change is logged). */
export function RemoveButton({ object, id, label }: { object: string; id: string; label: string }) {
  const { pending, save } = useSave();
  return (
    <button type="button" className={s.remove} aria-label={label} title={label} disabled={pending} onClick={() => save(() => deleteRecordAction({ object, id }))}>
      ×
    </button>
  );
}
