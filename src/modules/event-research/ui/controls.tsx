"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, ControlledModal, Field, Input, Select, useToast } from "@/shared/kit";
import { FIELD_TYPES, FIELD_TYPE_WORDS, type FieldType } from "../rules/fields";
import { createFieldAction, createRecordAction, deleteRecordAction } from "../server/actions";
import s from "./event-research.module.css";

/** "+ Add field" at the end of the table header: a new field is a real column and shows in this view at once. */
export function AddFieldButton({ object, view, objects }: { object: string; view: string | null; objects: Array<{ name: string; label: string }> }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FieldType>("TEXT");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  function submit(form: FormData) {
    start(async () => {
      const res = await createFieldAction({
        object,
        label: String(form.get("label") ?? ""),
        type,
        options: String(form.get("options") ?? ""),
        relationObject: String(form.get("relation") ?? "") || undefined,
        description: String(form.get("description") ?? "") || undefined,
        view: view ?? undefined,
      });
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      toast("Field added.");
      setOpen(false);
      setType("TEXT");
      router.refresh();
    });
  }
  return (
    <>
      <button type="button" className={s.addField} onClick={() => setOpen(true)}>
        + Add field
      </button>
      <ControlledModal isOpen={open} onDismiss={() => setOpen(false)} title="Add field" description="A new field is added to every record of this list. Its values start empty.">
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          <Field label="Name">
            <Input name="label" required maxLength={60} autoFocus />
          </Field>
          <Field label="Type">
            <Select name="type" value={type} onChange={(e) => setType(e.target.value as FieldType)} options={FIELD_TYPES.map((t) => ({ value: t, label: FIELD_TYPE_WORDS[t] }))} />
          </Field>
          {type === "SELECT" || type === "MULTI_SELECT" ? (
            <Field label="Options" hint="Separate the options with commas. More can be added later.">
              <Input name="options" required placeholder="Option one, Option two" />
            </Field>
          ) : null}
          {type === "RELATION" ? (
            <Field label="Links to">
              <Select name="relation" required options={objects.map((o) => ({ value: o.name, label: o.label }))} placeholder="Choose" />
            </Field>
          ) : null}
          <Field label="Description" hint="Optional. What this field holds, for the team and the AI agents.">
            <Input name="description" maxLength={300} />
          </Field>
          <div className={s.editRow}>
            <Button type="submit" variant="primary" disabled={pending}>
              Add field
            </Button>
            <Button variant="text" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </ControlledModal>
    </>
  );
}

/** The one primary button of the list: adds a record and opens it. */
export function AddRecordButton({ object, singular }: { object: string; singular: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  function submit(form: FormData) {
    start(async () => {
      const res = await createRecordAction({ object, name: String(form.get("name") ?? "") });
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      setOpen(false);
      if (res.id) router.push(`/event-research/${object}/${res.id}`);
      else router.refresh();
    });
  }
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        New {singular.toLowerCase()}
      </Button>
      <ControlledModal isOpen={open} onDismiss={() => setOpen(false)} title={`New ${singular.toLowerCase()}`} description="Give it a name. You fill in the other fields on its page.">
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          <Field label="Name">
            <Input name="name" required maxLength={300} autoFocus />
          </Field>
          <div className={s.editRow}>
            <Button type="submit" variant="primary" disabled={pending}>
              Add
            </Button>
            <Button variant="text" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </ControlledModal>
    </>
  );
}

/** Delete on the record page. The record leaves every list; its activity keeps it and it can be restored. */
export function DeleteRecordButton({ object, id, listHref }: { object: string; id: string; listHref: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <>
      <Button variant="text" danger onClick={() => setOpen(true)}>
        Delete
      </Button>
      <ControlledModal isOpen={open} onDismiss={() => setOpen(false)} title="Delete this record?" description="It leaves every list. The change is logged and the record can be restored from the database.">
        <div className={s.editRow}>
          <Button
            danger
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await deleteRecordAction({ object, id });
                if (!res.ok) {
                  toast(res.error, "error");
                  return;
                }
                router.push(listHref);
              })
            }
          >
            Delete
          </Button>
          <Button variant="text" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </ControlledModal>
    </>
  );
}
