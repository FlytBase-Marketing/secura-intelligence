"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { ActionForm, Button, Field, Input, Modal, Select, Selection, kitStyles as s, useToast } from "@/shared/kit";
import { V7_ACCOUNT_WORDS as W } from "@/shared/ui/words";
import { AddToOutreachButton } from "@/modules/outreach";
import { addAccountAction, assignOwnerAction, generateKundliAction } from "../server/v7-actions";

type Option = { value: string; label: string };

/** Accounts table + bulk bar (board V7_Accounts): Add to outreach (decision 32), Assign owner, Export CSV. */
export function AccountsSelection({ children, owners }: { children: ReactNode; owners: Option[] }) {
  return <Selection bulk={(ids, clear) => <BulkActions ids={ids} clear={clear} owners={owners} />}>{children}</Selection>;
}

function BulkActions({ ids, clear, owners }: { ids: string[]; clear: () => void; owners: Option[] }) {
  const [owner, setOwner] = useState("");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  return (
    <>
      <AddToOutreachButton accountIds={ids} today={today} />
      <Modal trigger={W.bulk.assignOwner} title={W.assignModal.title}>
        {(close) => (
          <ActionForm
            action={() => assignOwnerAction({ ids, ownerId: owner })}
            onDone={() => {
              close();
              clear();
            }}
            className={s.stack}
          >
            {(busy) => (
              <>
                <Field label={W.assignModal.owner}>
                  <Select name="owner" value={owner} onChange={(e) => setOwner(e.target.value)} options={owners} placeholder="Choose an owner" required />
                </Field>
                <div className={s.row}>
                  <button type="submit" className={s.primary} disabled={busy || owner === ""}>
                    {W.assignModal.ok}
                  </button>
                  <button type="button" className={s.btn} onClick={close}>
                    Cancel
                  </button>
                </div>
              </>
            )}
          </ActionForm>
        )}
      </Modal>
      <a className={s.btn} href={`/accounts/export?ids=${ids.join(",")}`} download>
        {W.bulk.exportCsv}
      </a>
    </>
  );
}

/** Add account (board V7_Accounts modal): the name goes to Match review first. */
export function AddAccountButton({ countries, defaultCountry }: { countries: Option[]; defaultCountry: string | null }) {
  return (
    <Modal trigger={W.addAccount} title={W.addModal.title} description={W.addModal.body}>
      {(close) => (
        <ActionForm action={addAccountAction} onDone={close} className={s.stack}>
          {(pending) => (
            <>
              <Field label={W.addModal.name}>
                <Input name="name" required minLength={2} maxLength={200} placeholder={W.addModal.namePlaceholder} />
              </Field>
              <Field label={W.addModal.country}>
                <Select name="country" required defaultValue={defaultCountry ?? ""} options={countries} placeholder="Choose a country" />
              </Field>
              <Field label={W.addModal.website}>
                <Input name="website" type="url" maxLength={300} placeholder="https://" />
              </Field>
              <div className={s.row}>
                <button type="submit" className={s.primary} disabled={pending}>
                  {W.addModal.ok}
                </button>
                <button type="button" className={s.btn} onClick={close}>
                  Cancel
                </button>
              </div>
            </>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

/** Generate (or Regenerate) the Kundli: today's research run with the `kundli` playbook. */
export function GenerateKundliButton({ accountId, label, variant = "secondary" }: { accountId: string; label: string; variant?: "secondary" | "primary" | "text" }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <Button
      variant={variant}
      disabled={pending}
      aria-busy={pending}
      title={pending ? W.generating : undefined}
      onClick={() =>
        start(async () => {
          toast(W.generating);
          const r = await generateKundliAction(accountId);
          if (r.ok) {
            if (r.message) toast(r.message);
            router.refresh();
          } else toast(r.error, "error");
        })
      }
    >
      {pending ? "Generating…" : label}
    </Button>
  );
}
