"use client";

import { useState, type ReactNode } from "react";
import { ActionForm, Field, Input, Modal, Select, TextArea, kitStyles as s, type ActionResult } from "@/shared/kit";
import { OUTREACH_WORDS as W } from "@/shared/ui/words-outreach";
import {
  addToOutreachAction,
  closeOutreachAccountAction,
  endRouteAction,
  finishNextStepAction,
  logActivityAction,
  markRepliesDoneAction,
  removeFromOutreachAction,
  reopenOutreachAccountAction,
  saveNextStepAction,
  saveRouteAction,
  voidActivityAction,
} from "../server/actions";
import { CLOSE_REASONS, ROUTE_TYPES, TOUCH_CHANNELS, TOUCH_OUTCOMES } from "../rules/vocab";

/**
 * Outreach buttons and dialogs (S-local-121): each opens a kit Modal with one ActionForm that calls one server action,
 * toasts its message and refreshes the page. Words from words-outreach.ts.
 */
type Option = { value: string; label: string };
type Variant = "secondary" | "primary" | "text";

function Buttons({ pending, ok, close }: { pending: boolean; ok: string; close: () => void }) {
  return (
    <div className={s.row}>
      <button type="submit" className={s.primary} disabled={pending}>
        {ok}
      </button>
      <button type="button" className={s.btn} onClick={close}>
        {W.actions.cancel}
      </button>
    </div>
  );
}

function Hidden({ values }: { values: Record<string, string> }) {
  return (
    <>
      {Object.entries(values).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
    </>
  );
}

/** One button that submits at once (no dialog). */
function OneClick({ action, values, label, variant = "secondary" }: { action: (fd: FormData) => Promise<ActionResult>; values: Record<string, string>; label: string; variant?: Variant }) {
  const cls = variant === "primary" ? s.primary : variant === "text" ? s.textBtn : s.btn;
  return (
    <ActionForm action={action}>
      {(pending) => (
        <>
          <Hidden values={values} />
          <button type="submit" className={cls} disabled={pending}>
            {label}
          </button>
        </>
      )}
    </ActionForm>
  );
}

/** A dialog that asks for a reason (Remove, Void, End route). */
function ReasonDialog({
  trigger,
  title,
  body,
  label,
  ok,
  action,
  values,
  variant = "text",
}: {
  trigger: string;
  title: string;
  body: string;
  label: string;
  ok: string;
  action: (fd: FormData) => Promise<ActionResult>;
  values: Record<string, string>;
  variant?: Variant;
}) {
  return (
    <Modal trigger={trigger} triggerVariant={variant} title={title} description={body}>
      {(close) => (
        <ActionForm action={action} onDone={close} className={s.stack}>
          {(pending) => (
            <>
              <Hidden values={values} />
              <Field label={label}>
                <Input name="reason" required maxLength={500} />
              </Field>
              <Buttons pending={pending} ok={ok} close={close} />
            </>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

// --- Accounts -------------------------------------------------------------------------------------------------

/** Add to outreach for one account or a selection (ids joined by commas). */
export function AddToOutreachButton({ accountIds, today, variant = "secondary", label = W.actions.addToOutreach }: { accountIds: string[]; today: string; variant?: Variant; label?: string }) {
  return (
    <Modal trigger={label} triggerVariant={variant} title={W.dialogs.add.title} description={W.dialogs.add.body}>
      {(close) => (
        <ActionForm action={addToOutreachAction} onDone={close} className={s.stack}>
          {(pending) => (
            <>
              <Hidden values={{ accountId: accountIds.join(",") }} />
              <Field label={W.dialogs.add.qualifiedOn}>
                <Input name="qualifiedOn" type="date" defaultValue={today} max={today} required />
              </Field>
              <Buttons pending={pending} ok={W.dialogs.add.ok} close={close} />
            </>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

export function CloseOutreachButton({ accountId, variant = "text" }: { accountId: string; variant?: Variant }) {
  const [reason, setReason] = useState("");
  return (
    <Modal trigger={W.actions.close} triggerVariant={variant} title={W.dialogs.close.title} description={W.dialogs.close.body}>
      {(close) => (
        <ActionForm action={closeOutreachAccountAction} onDone={close} className={s.stack}>
          {(pending) => (
            <>
              <Hidden values={{ accountId }} />
              <Field label={W.dialogs.close.reason}>
                <Select name="reason" required value={reason} onChange={(e) => setReason(e.target.value)} options={CLOSE_REASONS.map((r) => ({ value: r, label: W.closeReason[r] }))} placeholder="Choose a reason" />
              </Field>
              <Field label={W.dialogs.close.note} hint={W.dialogs.close.noteHint}>
                <TextArea name="note" rows={3} maxLength={500} required={reason === "other"} />
              </Field>
              <Buttons pending={pending} ok={W.dialogs.close.ok} close={close} />
            </>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

export function ReopenOutreachButton({ accountId }: { accountId: string }) {
  return <OneClick action={reopenOutreachAccountAction} values={{ accountId }} label={W.actions.reopen} />;
}

export function RemoveFromOutreachButton({ accountId }: { accountId: string }) {
  return (
    <ReasonDialog
      trigger={W.actions.remove}
      title={W.dialogs.remove.title}
      body={W.dialogs.remove.body}
      label={W.dialogs.remove.reason}
      ok={W.dialogs.remove.ok}
      action={removeFromOutreachAction}
      values={{ accountId }}
    />
  );
}

// --- Activities -----------------------------------------------------------------------------------------------

/** Log activity. `contacts` are the account's people; `partners` the accounts that may now handle it. */
export function LogActivityButton({
  accountId,
  today,
  contacts,
  partners,
  label = W.actions.logActivity,
  variant = "secondary",
  defaultPersonId,
  defaultChannel = "email",
}: {
  accountId: string;
  today: string;
  contacts: Option[];
  partners: Option[];
  label?: string;
  variant?: Variant;
  defaultPersonId?: string | null;
  defaultChannel?: string | null;
}) {
  const [channel, setChannel] = useState(defaultChannel ?? "email");
  const [direction, setDirection] = useState("out");
  const [outcome, setOutcome] = useState("no_reply");
  return (
    <Modal trigger={label} triggerVariant={variant} title={W.dialogs.log.title} description={W.dialogs.log.body}>
      {(close) => (
        <ActionForm action={logActivityAction} onDone={close} className={s.stack}>
          {(pending) => (
            <>
              <Hidden values={{ accountId }} />
              <div className={s.row}>
                <Field label={W.dialogs.log.date}>
                  <Input name="touchedOn" type="date" defaultValue={today} max={today} required />
                </Field>
                <Field label={W.dialogs.log.channel}>
                  <Select name="channel" value={channel} onChange={(e) => setChannel(e.target.value)} options={TOUCH_CHANNELS.map((c) => ({ value: c, label: W.channel[c] }))} />
                </Field>
              </div>
              <div className={s.row}>
                <Field label={W.dialogs.log.direction}>
                  <Select
                    name="direction"
                    value={direction}
                    onChange={(e) => {
                      setDirection(e.target.value);
                      if (e.target.value === "in" && outcome === "no_reply") setOutcome("replied");
                    }}
                    options={[
                      { value: "out", label: W.direction.out },
                      { value: "in", label: W.direction.in },
                    ]}
                  />
                </Field>
                <Field label={W.dialogs.log.outcome}>
                  <Select name="outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)} options={TOUCH_OUTCOMES.map((o) => ({ value: o, label: W.outcome[o] }))} />
                </Field>
              </div>
              <Field label={W.dialogs.log.contact}>
                <Select name="personId" defaultValue={defaultPersonId ?? ""} options={contacts} placeholder={W.dialogs.log.noContact} />
              </Field>
              {channel === "event" ? (
                <Field label={W.dialogs.log.eventName}>
                  <Input name="eventName" maxLength={200} />
                </Field>
              ) : null}
              {direction === "out" ? (
                <Field label={W.dialogs.log.nextFollowup} hint={W.dialogs.log.nextFollowupHint}>
                  <Input name="nextFollowup" type="date" min={today} />
                </Field>
              ) : null}
              <Field label={W.dialogs.log.notes}>
                <TextArea name="notes" rows={3} maxLength={2000} />
              </Field>
              <Field label={W.dialogs.log.doneBy} hint={W.dialogs.log.doneByHint}>
                <Input name="doneByName" maxLength={80} />
              </Field>
              {partners.length ? (
                <Field label={W.dialogs.log.via}>
                  <Select name="viaAccountId" defaultValue="" options={partners} placeholder={W.dialogs.log.viaNone} />
                </Field>
              ) : null}
              <Buttons pending={pending} ok={W.dialogs.log.ok} close={close} />
            </>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

export function MarkRepliesDoneButton({ accountId }: { accountId: string }) {
  return <OneClick action={markRepliesDoneAction} values={{ accountId }} label={W.actions.markDone} />;
}

export function VoidActivityButton({ touchId, accountId }: { touchId: string; accountId: string }) {
  return (
    <ReasonDialog
      trigger={W.actions.void}
      title={W.dialogs.void.title}
      body={W.dialogs.void.body}
      label={W.dialogs.void.reason}
      ok={W.dialogs.void.ok}
      action={voidActivityAction}
      values={{ touchId, accountId }}
    />
  );
}

// --- Next steps -----------------------------------------------------------------------------------------------

export function NextStepButton({
  accountId,
  today,
  owners,
  current,
  variant = "secondary",
}: {
  accountId: string;
  today: string;
  owners: Option[];
  current?: { action: string; dueOn: string; ownerUserId: string | null } | null;
  variant?: Variant;
}) {
  return (
    <Modal trigger={W.actions.setNextStep} triggerVariant={variant} title={W.dialogs.step.title} description={W.dialogs.step.body}>
      {(close) => (
        <ActionForm action={saveNextStepAction} onDone={close} className={s.stack}>
          {(pending) => (
            <>
              <Hidden values={{ accountId }} />
              <Field label={W.dialogs.step.action}>
                <Input name="action" required maxLength={300} defaultValue={current?.action ?? ""} />
              </Field>
              <div className={s.row}>
                <Field label={W.dialogs.step.due}>
                  <Input name="dueOn" type="date" required defaultValue={current?.dueOn ?? today} />
                </Field>
                <Field label={W.dialogs.step.owner}>
                  <Select name="ownerUserId" defaultValue={current?.ownerUserId ?? ""} options={owners} placeholder={W.dialogs.step.ownerYou} />
                </Field>
              </div>
              <Buttons pending={pending} ok={W.dialogs.step.ok} close={close} />
            </>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

export function FinishStepButtons({ accountId }: { accountId: string }) {
  return (
    <div className={s.row}>
      <OneClick action={finishNextStepAction} values={{ accountId, mode: "done" }} label={W.actions.stepDone} />
      <OneClick action={finishNextStepAction} values={{ accountId, mode: "clear" }} label={W.actions.clearStep} variant="text" />
    </div>
  );
}

// --- Routes ---------------------------------------------------------------------------------------------------

export function AddRouteButton({ accountId, candidates }: { accountId: string; candidates: Option[] }) {
  return (
    <Modal trigger={W.actions.addRoute} triggerVariant="text" title={W.dialogs.route.title} description={W.dialogs.route.body}>
      {(close) => (
        <ActionForm action={saveRouteAction} onDone={close} className={s.stack}>
          {(pending) => (
            <>
              <Hidden values={{ toAccountId: accountId }} />
              <Field label={W.dialogs.route.from}>
                <Select name="fromAccountId" required defaultValue="" options={candidates.filter((c) => c.value !== accountId)} placeholder="Choose an account" />
              </Field>
              <Field label={W.dialogs.route.type}>
                <Select name="routeType" defaultValue="works_with" options={ROUTE_TYPES.map((t) => ({ value: t, label: W.routeType[t] }))} />
              </Field>
              <Field label={W.dialogs.route.note} hint={W.dialogs.route.noteHint}>
                <Input name="note" maxLength={500} />
              </Field>
              <Buttons pending={pending} ok={W.dialogs.route.ok} close={close} />
            </>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

export function EndRouteButton({ routeId, accountId }: { routeId: string; accountId: string }) {
  return (
    <ReasonDialog trigger={W.actions.endRoute} title="End this route" body="The partner no longer counts as a way to this account." label="Reason" ok={W.actions.endRoute} action={endRouteAction} values={{ routeId, accountId }} />
  );
}

/** Wraps children in a row of buttons (keeps table cells tidy). */
export function ActionRow({ children }: { children: ReactNode }) {
  return <div className={s.row}>{children}</div>;
}
