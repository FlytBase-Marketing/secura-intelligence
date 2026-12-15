import { describe, expect, it } from "vitest";
import { boardColumns } from "./board";

const pillar = (id: string, sortOrder: number, archivedAt: string | null = null) => ({ id, sortOrder, archivedAt });
const post = (id: string, pillarId: string, o: { date?: string; time?: string; created?: string; stage?: "idea" | "creative" | "posted" } = {}) => ({
  id,
  pillarId,
  postDate: o.date ?? null,
  postTime: o.time ?? null,
  createdAt: o.created ?? "2026-12-01T00:00:00Z",
  creativeMadeAt: o.stage && o.stage !== "idea" ? "2026-12-01T00:00:00Z" : null,
  postedAt: o.stage === "posted" ? "2026-12-02T00:00:00Z" : null,
});

describe("ideas by content pillar (S-local-124)", () => {
  it("one column per active pillar, in pillar order", () => {
    const cols = boardColumns([pillar("b", 2), pillar("a", 1), pillar("gone", 0, "2026-12-01T00:00:00Z")], []);
    expect(cols.map((c) => c.pillar.id)).toEqual(["a", "b"]);
  });

  it("open ideas: soonest date first, undated last, then oldest", () => {
    const cols = boardColumns(
      [pillar("p", 0)],
      [
        post("undated-new", "p", { created: "2026-12-10T00:00:00Z" }),
        post("later", "p", { date: "2026-12-22" }),
        post("undated-old", "p", { created: "2026-12-02T00:00:00Z" }),
        post("sooner", "p", { date: "2026-12-17", time: "12:00", stage: "creative" }),
        post("sooner-earlier", "p", { date: "2026-12-17", time: "09:00" }),
      ],
    );
    expect(cols[0]?.open.map((p) => p.id)).toEqual(["sooner-earlier", "sooner", "later", "undated-old", "undated-new"]);
  });

  it("posted ideas leave the open list and sit at the bottom, newest first", () => {
    const cols = boardColumns(
      [pillar("p", 0)],
      [post("old", "p", { date: "2026-12-02", stage: "posted" }), post("open", "p"), post("new", "p", { date: "2026-12-11", stage: "posted" })],
    );
    expect(cols[0]?.open.map((p) => p.id)).toEqual(["open"]);
    expect(cols[0]?.posted.map((p) => p.id)).toEqual(["new", "old"]);
  });
});
