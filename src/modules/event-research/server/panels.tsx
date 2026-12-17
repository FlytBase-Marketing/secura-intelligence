import "server-only";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/shared/auth/session";
import {
  Breadcrumb,
  Button,
  DataTable,
  DetailList,
  EmptyState,
  Input,
  NameCell,
  PageHeader,
  Pager,
  QuickViews,
  Section,
  Small,
  Stack,
  Tabs,
  TextLink,
  Timeline,
  type Column,
  type TimelineEntry,
} from "@/shared/kit";
import { displayValue, formatDateTime, sourceWord, type FieldDef } from "../rules/fields";
import { AddFieldButton, AddRecordButton, DeleteRecordButton } from "../ui/controls";
import { EditableCell } from "../ui/editable-cell";
import s from "../ui/event-research.module.css";
import { eventsDbConfigured } from "./client";
import { describeEventsDb, getRecordPage, listRecords, type ListFilter } from "./queries";
import type { ActivityRow, ObjectDef, RecordRow } from "./types";

const BASE = "/event-research";
const PAGE_SIZE = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Params = { object?: string; view?: string; q?: string; sort?: string; dir?: string; page?: string; rel?: string };
/** Table links always carry the object, which is what keeps the home page on its Table tab. */
function href(p: Params): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) qs.set(k, v);
  const text = qs.toString();
  return text ? `${BASE}?${text}` : BASE;
}

function NotSetUp() {
  return (
    <EmptyState title="The events database is not set up on this server.">
      <Small>Add EVENTS_DB_URL and EVENTS_DB_KEY to the server&apos;s environment.</Small>
    </EmptyState>
  );
}

const cellOf = (row: RecordRow, field: string): unknown => (row as Record<string, unknown>)[field];

/**
 * The list page: one table for any object of the events database (Twenty's table view). Objects are tabs, saved
 * views are quick views, every cell edits in place, and "+ Add field" adds a real column.
 */
export async function EventResearchListPanel({ sp, embedded }: { sp: Params; embedded?: boolean }) {
  await requireUser();
  if (!eventsDbConfigured()) return <NotSetUp />;
  const objects = await describeEventsDb();
  const obj = objects.find((o) => o.name === sp.object) ?? objects[0];
  if (!obj) return <EmptyState title="No lists yet." />;
  const view = obj.views.find((v) => v.id === sp.view) ?? obj.views[0] ?? null;
  const byName = new Map(obj.fields.map((f) => [f.name, f]));

  // Columns: the view's visible fields in its order; Name always first.
  const picked = (view ? view.fields.filter((f) => f.visible) : obj.fields.filter((f) => !f.is_system).map((f) => ({ name: f.name, width: 180 })))
    .map((f) => ({ def: byName.get(f.name), width: f.width }))
    .filter((f): f is { def: FieldDef; width: number } => f.def !== undefined && f.def.name !== "name");

  const sortField = sp.sort && byName.has(sp.sort) ? sp.sort : null;
  const dir = sp.dir === "desc" ? "desc" : "asc";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = sp.q?.trim() ?? "";

  // ?rel=<field>:<id>: only the records that point at one record (opened from that record's page)
  const relMatch = /^([a-z][a-z0-9_]*):(.+)$/.exec(sp.rel ?? "");
  const relField = relMatch?.[1] ? byName.get(relMatch[1]) : undefined;
  const relId = relMatch?.[2] && UUID.test(relMatch[2]) ? relMatch[2] : null;
  const filters: ListFilter[] = relField?.type === "RELATION" && relId ? [{ field: relField.name, operator: "eq", value: relId }] : [];

  const list = await listRecords({
    object: obj.name,
    view: view?.id ?? null,
    filters,
    sorts: sortField ? [{ field: sortField, direction: dir }] : [],
    search: q || null,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const keep: Params = { object: obj.name, view: view?.id, q: q || undefined, rel: filters.length ? sp.rel : undefined };
  const columns: Column<RecordRow>[] = [
    {
      key: "name",
      header: byName.get("name")?.label ?? "Name",
      frozen: true,
      width: "280px",
      cell: (row) => (
        <NameCell>
          <TextLink href={`${BASE}/${obj.name}/${row.id}`}>{row.name?.trim() || "No name"}</TextLink>
        </NameCell>
      ),
    },
    ...picked.map(
      ({ def, width }): Column<RecordRow> => ({
        key: def.name,
        header: def.label,
        help: def.description ?? undefined,
        width: `${width}px`,
        sortFirst: def.type === "NUMBER" || def.type === "DATE" || def.type === "DATE_TIME" ? "desc" : "asc",
        cell: (row) =>
          def.is_system ? (
            displayValue(def.type, cellOf(row, def.name))
          ) : (
            <EditableCell object={obj.name} id={row.id} field={def} value={cellOf(row, def.name)} relationLabel={row._labels[def.name]} suggestion={row._suggestions[def.name]} />
          ),
      }),
    ),
    {
      key: "_add",
      header: <AddFieldButton object={obj.name} view={view?.id ?? null} objects={objects.map((o) => ({ name: o.name, label: o.label_plural }))} />,
      sortable: false,
      width: "120px",
      cell: () => null,
    },
  ];
  const relLabel = filters.length && relField ? (list.rows[0]?._labels[relField.name] ?? "one record") : null;

  return (
    <Stack gap={4}>
      {embedded ? null : (
        <PageHeader
          title="Event research"
          description="The 2027 events data. Click any value to change it; every change is recorded in its record's activity."
          actions={<AddRecordButton object={obj.name} singular={obj.label_singular} />}
        />
      )}
      <Tabs label="Lists" active={href({ object: obj.name })} items={objects.map((o) => ({ label: o.label_plural, href: href({ object: o.name }), count: o.records }))} />
      {obj.views.length > 1 ? (
        <QuickViews items={obj.views.map((v) => ({ label: v.name, href: href({ object: obj.name, view: v.id }), active: v.id === view?.id }))} />
      ) : null}
      <form method="get" action={BASE} className={s.toolbar}>
        <input type="hidden" name="object" value={obj.name} />
        {view ? <input type="hidden" name="view" value={view.id} /> : null}
        {filters.length && sp.rel ? <input type="hidden" name="rel" value={sp.rel} /> : null}
        <Input className={s.search} type="search" name="q" defaultValue={q} placeholder={`Search ${obj.label_plural.toLowerCase()}`} aria-label={`Search ${obj.label_plural.toLowerCase()}`} />
        <Button type="submit">Search</Button>
        {embedded ? <span className={s.grow} /> : null}
        {embedded ? <AddRecordButton object={obj.name} singular={obj.label_singular} /> : null}
        {q || filters.length ? <TextLink href={href({ object: obj.name, view: view?.id })}>Clear</TextLink> : null}
      </form>
      {relLabel && relField ? (
        <Small>
          Only records where {relField.label} is {relLabel}.
        </Small>
      ) : null}
      <DataTable
        caption={`${obj.label_plural}: ${view?.name ?? "all records"}`}
        columns={columns}
        rows={list.rows}
        rowKey={(r) => r.id}
        minWidth={280 + 120 + picked.reduce((n, f) => n + f.width, 0)}
        sort={{ key: sortField ?? "", dir, href: (key, d) => href({ ...keep, sort: key, dir: d }) }}
        empty={<EmptyState title={q ? "Nothing matches this search." : `No ${obj.label_plural.toLowerCase()} in this view yet.`} />}
        foot={
          <Pager
            page={page}
            pageSize={PAGE_SIZE}
            total={list.total}
            hrefFor={(n) => href({ ...keep, sort: sortField ?? undefined, dir: sortField ? dir : undefined, page: n > 1 ? String(n) : undefined })}
            sortNote={sortField ? `sorted by ${byName.get(sortField)?.label ?? sortField}` : undefined}
          />
        }
      />
    </Stack>
  );
}

const VERBS: Record<string, string> = {
  created: "created this record",
  updated: "changed",
  deleted: "deleted this record",
  restored: "restored this record",
  suggestion: "suggested",
  suggestion_dismissed: "dismissed the suggestion",
};

function ActivityBody({ row, obj }: { row: ActivityRow; obj: ObjectDef }) {
  const kind = row.name.split(".")[1] ?? "updated";
  const fields = new Map(obj.fields.map((f) => [f.name, f]));
  const show = (name: string, v: unknown) => {
    const f = fields.get(name);
    if (f?.type === "RELATION") return v ? "a linked record" : "";
    return displayValue(f?.type ?? null, v);
  };
  const changes = kind === "created" ? [] : Object.entries(row.diff);
  return (
    <div className={s.activityLine}>
      <span>
        <strong>{row.actor_name}</strong> {VERBS[kind] ?? kind} <Small>({sourceWord(row.actor_source)})</Small>
      </span>
      {changes.map(([name, d]) => {
        const label = fields.get(name)?.label ?? name;
        const before = show(name, d.before);
        const after = show(name, "proposed" in d ? d.proposed : d.after);
        return (
          <span key={name} className={s.change}>
            {label}: {before ? <span className={s.before}>{before}</span> : null} {before ? "→ " : ""}
            {after || "Empty"}
          </span>
        );
      })}
      {row.note ? <Small>{row.note}</Small> : null}
    </div>
  );
}

/** The record page: every field editable, the related lists, and the activity (every change, newest first). */
export async function EventResearchRecordPanel({ object, id }: { object: string; id: string }) {
  await requireUser();
  if (!eventsDbConfigured()) return <NotSetUp />;
  const objects = await describeEventsDb();
  const obj = objects.find((o) => o.name === object);
  if (!obj || !UUID.test(id)) notFound();
  const page = await getRecordPage(obj.name, id);
  if (!page) notFound();
  const row = page.record;
  const title = row.name?.trim() || "No name";
  const updatedAt = cellOf(row, "updated_at");
  const updatedBy = cellOf(row, "updated_by_name");
  const updatedHow = cellOf(row, "updated_by_source");
  const deleted = cellOf(row, "deleted_at");
  const listHref = href({ object: obj.name });

  const entries: TimelineEntry[] = page.activity.map((a) => ({
    key: String(a.id),
    date: a.happened_at,
    dateLabel: formatDateTime(a.happened_at),
    body: <ActivityBody row={a} obj={obj} />,
  }));

  return (
    <Stack gap={4}>
      <Breadcrumb items={[{ label: "Event research", href: BASE }, { label: obj.label_plural, href: listHref }, { label: title }]} />
      <PageHeader
        title={title}
        description={
          <>
            {obj.label_singular}
            {deleted ? ", deleted" : ""}. Last update {typeof updatedAt === "string" ? formatDateTime(updatedAt) : ""} by {String(updatedBy ?? "")}
            {typeof updatedHow === "string" ? ` (${sourceWord(updatedHow)})` : ""}.
          </>
        }
        actions={deleted ? undefined : <DeleteRecordButton object={obj.name} id={row.id} listHref={listHref} />}
      />
      <Section title="Details" id="details">
        <DetailList
          rows={obj.fields
            .filter((f) => !f.is_system)
            .map((f) => ({
              label: f.label,
              help: f.description ?? undefined,
              value: <EditableCell object={obj.name} id={row.id} field={f} value={cellOf(row, f.name)} relationLabel={row._labels[f.name]} suggestion={row._suggestions[f.name]} full />,
            }))}
        />
      </Section>
      {page.related.length ? (
        <Section title="Related records" id="related">
          <DetailList
            rows={page.related.map((r) => ({
              label: r.label,
              value:
                r.count > 0 ? (
                  <Link href={href({ object: r.object, rel: `${r.field}:${row.id}` })}>{r.count.toLocaleString("en-GB")}</Link>
                ) : (
                  "None yet"
                ),
            }))}
          />
        </Section>
      ) : null}
      <Section title="Activity" id="activity" description="Every change to this record, newest first: who made it and how.">
        <Timeline entries={entries} layout="rows" empty={<EmptyState title="No changes recorded yet." />} />
      </Section>
    </Stack>
  );
}
