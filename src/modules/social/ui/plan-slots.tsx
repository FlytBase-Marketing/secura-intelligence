"use client";

import { useState } from "react";
import {
  Button,
  Checkbox,
  ControlledModal,
  Field,
  Input,
  Select,
} from "@/shared/kit";
import { SOCIAL_WORDS as W } from "@/shared/ui/words";
import {
  PLAN_MAX_PER_DAY,
  PLAN_MAX_WEEKS,
  isSkippedByDefault,
  planDays,
  planSlots,
  planStart,
} from "../rules/slots";
import { createSocialSlotsAction } from "../server/actions";
import type { SocialBoardData, SocialPillarView } from "../server/types";
import { Message, dayLabel, useAction } from "./common";
import s from "./social.module.css";

const numbers = (max: number) =>
  Array.from({ length: max }, (_, i) => ({
    value: String(i + 1),
    label: String(i + 1),
  }));

/** Plan slots (S-local-128): the app shares the pillars over the weekdays; a person changes or leaves out any before saving. */
export function PlanSlotsDialog({
  data,
  pillars,
  onClose,
}: {
  data: SocialBoardData;
  pillars: SocialPillarView[];
  onClose: () => void;
}) {
  const [start, setStart] = useState(() => planStart(data.slots, data.today));
  const [weeks, setWeeks] = useState(2);
  const [perDay, setPerDay] = useState(2);
  /** Days ticked or unticked by hand; the rest follow the default. */
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  /** Pillars picked by hand, by day and place in the day; "" = no slot. */
  const [picks, setPicks] = useState<Record<string, string>>({});
  const { run, pending, message } = useAction();

  const days = start >= data.today ? planDays(start, weeks) : [];
  const isOn = (d: string) => ticks[d] ?? !isSkippedByDefault(d);
  const proposed = planSlots({
    days: days.filter(isOn),
    perDay,
    today: data.today,
    pillars,
    slots: data.slots,
    posts: data.posts,
  });
  const rows = days.map((date) => ({
    date,
    on: isOn(date),
    slots: proposed
      .filter((x) => x.date === date)
      .map((x, i) => ({
        key: `${date}#${i}`,
        pillarId: picks[`${date}#${i}`] ?? x.pillarId,
      })),
  }));
  const chosen = rows.flatMap((r) =>
    r.slots
      .filter((x) => x.pillarId)
      .map((x) => ({ date: r.date, pillarId: x.pillarId })),
  );
  const pillarOptions = [
    ...pillars.map((p) => ({ value: p.id, label: p.name })),
    { value: "", label: W.slots.noSlot },
  ];

  return (
    <ControlledModal
      isOpen
      wide
      onDismiss={onClose}
      title={W.slots.plan}
      description={W.slots.planLead}
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            {W.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={() =>
              run(
                () => createSocialSlotsAction(chosen),
                (r) => r.ok && onClose(),
              )
            }
            disabled={pending || chosen.length === 0}
            aria-busy={pending}
          >
            {W.slots.addMany(chosen.length)}
          </Button>
        </>
      }
    >
      <div className={s.grid3}>
        <Field label={W.slots.startDate}>
          <Input
            type="date"
            min={data.today}
            value={start}
            required
            onChange={(e) => setStart(e.target.value)}
          />
        </Field>
        <Field label={W.slots.weeks}>
          <Select
            value={String(weeks)}
            onChange={(e) => setWeeks(Number(e.target.value))}
            options={numbers(PLAN_MAX_WEEKS)}
          />
        </Field>
        <Field label={W.slots.perDay}>
          <Select
            value={String(perDay)}
            onChange={(e) => setPerDay(Number(e.target.value))}
            options={numbers(PLAN_MAX_PER_DAY)}
          />
        </Field>
      </div>
      <ul className={s.planList}>
        {rows.map((r) => (
          <li key={r.date} className={s.planRow}>
            <Checkbox
              label={dayLabel(r.date)}
              checked={r.on}
              onChange={(e) =>
                setTicks({ ...ticks, [r.date]: e.target.checked })
              }
            />
            <div className={s.planSlots}>
              {r.slots.map((x, i) => (
                <Select
                  key={x.key}
                  aria-label={`${W.fields.pillar} ${i + 1}, ${dayLabel(r.date)}`}
                  value={x.pillarId}
                  onChange={(e) =>
                    setPicks({ ...picks, [x.key]: e.target.value })
                  }
                  options={pillarOptions}
                />
              ))}
              {r.slots.length === 0 ? (
                <span className={s.note}>
                  {r.on ? W.slots.dayFull : W.slots.dayOff}
                </span>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <Message m={message} />
    </ControlledModal>
  );
}
