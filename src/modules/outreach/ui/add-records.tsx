"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, Input, Modal, Select, TextArea, kitStyles as s, useToast } from "@/shared/kit";
import { plainCaught } from "@/shared/db-errors";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import { addOutreachPersonAction, newOutreachAccountAction, type AddRecordResult } from "../server/add-records";

/**
 * Outreach › New account and Add person (owner decision 32). One form each; a close existing name comes back as a
 * question (give a reason, or use the existing record), keeping the same team note and name so nothing is saved twice.
 */
type Option = { value: string; label: string };

function useSubmit(call: (fd: FormData) => Promise<AddRecordResult>, close: () => void, go?: (r: Extract<AddRecordResult, { ok: true }>) => string | null) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [question, setQuestion] = useState<{ mentionId: string; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submit = (fd: FormData) =>
    start(async () => {
      try {
        if (question) fd.set("mentionId", question.mentionId);
        const r = await call(fd);
        if (r.ok) {
          toast(r.message);
          close();
          const href = go?.(r);
          if (href) router.push(href);
          else router.refresh();
        } else {
          setError(r.error);
          if (r.strongMatch) setQuestion(r.strongMatch);
        }
      } catch (err) {
        setError(plainCaught(err));
      }
    });
  return { pending, question, error, submit };
}

function NewAccountForm({ close, today, owners, countries, kinds, types, companyTypes }: NewAccountProps & { close: () => void }) {
  const [kind, setKind] = useState("agency");
  const { pending, question, error, submit } = useSubmit(newOutreachAccountAction, close, (r) => (r.accountId ? `/accounts/${r.accountId}/outreach` : null));
  const typeOptions = kind === "enterprise" ? companyTypes : kind === "agency" || kind === "parent_body" ? types : null;
  return (
    <form
      className={s.stack}
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
    >
      <Field label="Account name">
        <Input name="name" required minLength={2} maxLength={300} />
      </Field>
      <Field label="Native name" hint="As the account writes it, when different.">
        <Input name="nativeName" maxLength={300} />
      </Field>
      <div className={s.row}>
        <Field label="Account type">
          <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} options={kinds} />
        </Field>
        {typeOptions ? (
          <Field label={kind === "enterprise" ? "Company type" : "Agency type"}>
            <Select name="agencyType" required defaultValue="" options={typeOptions} placeholder="Choose a type" />
          </Field>
        ) : null}
      </div>
      <div className={s.row}>
        <Field label="Country">
          <Select name="country" required defaultValue="" options={countries} placeholder="Choose a country" />
        </Field>
        <Field label="Region or city">
          <Input name="region" maxLength={200} />
        </Field>
      </div>
      <Field label="Website">
        <Input name="website" type="url" maxLength={300} placeholder="https://" />
      </Field>
      <Field label="Source" hint="A page address, or what you or a colleague saw or heard. Saved as a signed team note.">
        <TextArea name="source" required minLength={5} maxLength={4000} rows={3} />
      </Field>
      <div className={s.row}>
        <Field label="Owner">
          <Select name="ownerId" defaultValue="" options={owners} placeholder="You, if the account has none" />
        </Field>
        <Field label={W.dialogs.add.qualifiedOn}>
          <Input name="qualifiedOn" type="date" required defaultValue={today} max={today} />
        </Field>
      </div>
      <Field label="Notes">
        <TextArea name="notes" maxLength={2000} rows={2} />
      </Field>
      {question ? (
        <Field label="Reason to add it anyway" hint={question.message}>
          <Input name="reason" required maxLength={500} />
        </Field>
      ) : null}
      {error ? <p className={s.errorText}>{error}</p> : null}
      <div className={s.row}>
        <button type="submit" className={s.primary} disabled={pending}>
          Add account
        </button>
        <button type="button" className={s.btn} onClick={close}>
          {W.actions.cancel}
        </button>
      </div>
    </form>
  );
}

type NewAccountProps = { today: string; owners: Option[]; countries: Option[]; kinds: Option[]; types: Option[]; companyTypes: Option[] };

/** Outreach › New account: creates the app account from a team note, then adds it to outreach. */
export function NewAccountButton(props: NewAccountProps) {
  return (
    <Modal trigger="New account" title="New account" description="For an account the app does not have yet. It goes on the board in Target list; research follows later.">
      {(close) => <NewAccountForm {...props} close={close} />}
    </Modal>
  );
}

function AddPersonForm({ accountId, close }: { accountId: string; close: () => void }) {
  const { pending, question, error, submit } = useSubmit(addOutreachPersonAction, close);
  return (
    <form
      className={s.stack}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("accountId", accountId);
        submit(fd);
      }}
    >
      <Field label="Name">
        <Input name="name" required minLength={2} maxLength={300} />
      </Field>
      <Field label="Job title">
        <Input name="title" maxLength={300} />
      </Field>
      <Field label="Work email" hint="Work details only, never a personal email.">
        <Input name="email" type="email" maxLength={320} />
      </Field>
      <Field label="LinkedIn URL">
        <Input name="linkedin" type="url" maxLength={500} placeholder="https://www.linkedin.com/in/" />
      </Field>
      <Field label="Work phone">
        <Input name="phone" maxLength={40} />
      </Field>
      <Field label="Notes">
        <TextArea name="notes" maxLength={2000} rows={2} />
      </Field>
      {question ? (
        <Field label="Reason to add them anyway" hint={question.message}>
          <Input name="reason" required maxLength={500} />
        </Field>
      ) : null}
      {error ? <p className={s.errorText}>{error}</p> : null}
      <div className={s.row}>
        <button type="submit" className={s.primary} disabled={pending}>
          Add person
        </button>
        <button type="button" className={s.btn} onClick={close}>
          {W.actions.cancel}
        </button>
      </div>
    </form>
  );
}

/** Add person at an account (the account's Outreach tab). */
export function AddPersonButton({ accountId, variant = "text" }: { accountId: string; variant?: "secondary" | "text" }) {
  return (
    <Modal trigger="Add person" triggerVariant={variant} title="Add person" description="A contact at this account. Saved from a signed team note; professional details only.">
      {(close) => <AddPersonForm accountId={accountId} close={close} />}
    </Modal>
  );
}
