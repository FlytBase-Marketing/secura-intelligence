"use client";

import { useState } from "react";
import { Button, ControlledModal, Field, Input, Select } from "@/shared/kit";
import { SOCIAL_WORDS as W } from "@/shared/ui/words";
import {
  createSocialSlotsAction,
  removeSocialSlotAction,
  updateSocialSlotAction,
} from "../server/actions";
import type { SocialPillarView, SocialSlotView } from "../server/types";
import { Message, useAction } from "./common";
import s from "./social.module.css";

/** Add one slot, or change or remove an open one (S-local-128). */
export function SlotDialog({
  slot,
  pillars,
  today,
  onClose,
}: {
  slot: SocialSlotView | null;
  pillars: SocialPillarView[];
  today: string;
  onClose: () => void;
}) {
  const [date, setDate] = useState(slot?.date ?? "");
  const [pillarId, setPillarId] = useState(
    slot?.pillarId ?? pillars[0]?.id ?? "",
  );
  const { run, pending, message } = useAction();
  const close = (r: { ok: boolean }) => r.ok && onClose();
  const save = () =>
    run(
      () =>
        slot
          ? updateSocialSlotAction({ id: slot.id, date, pillarId })
          : createSocialSlotsAction([{ date, pillarId }]),
      close,
    );
  return (
    <ControlledModal
      isOpen
      onDismiss={onClose}
      title={slot ? W.slots.edit : W.slots.add}
      footer={
        <div className={s.footSpread}>
          <div className={s.footRight}>
            {slot ? (
              <Button
                variant="text"
                danger
                disabled={pending}
                onClick={() =>
                  run(() => removeSocialSlotAction({ id: slot.id }), close)
                }
              >
                {W.slots.remove}
              </Button>
            ) : null}
          </div>
          <div className={s.footRight}>
            <Button onClick={onClose} disabled={pending}>
              {W.cancel}
            </Button>
            <Button
              variant="primary"
              onClick={save}
              disabled={pending || !date || !pillarId}
              aria-busy={pending}
            >
              {slot ? W.save : W.add}
            </Button>
          </div>
        </div>
      }
    >
      <div className={s.grid2}>
        <Field label={W.fields.date}>
          <Input
            type="date"
            min={today}
            value={date}
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label={W.fields.pillar}>
          <Select
            value={pillarId}
            onChange={(e) => setPillarId(e.target.value)}
            options={pillars.map((p) => ({ value: p.id, label: p.name }))}
          />
        </Field>
      </div>
      <Message m={message} />
    </ControlledModal>
  );
}
