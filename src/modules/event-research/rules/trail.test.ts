import { describe, expect, it } from "vitest";
import { nextTrail, readTrail } from "./trail";

const list = { label: "List view · Priority", href: "/event-research?q=sweden" };
const fallback = { label: "List view", href: "/event-research" };
const ev = { label: "Sectech Sweden", href: "/event-research/event/1" };
const org = { label: "Genetec", href: "/event-research/org/9" };

describe("nextTrail", () => {
  it("a view starts the trail", () => expect(nextTrail([ev, org], list, "view", fallback)).toEqual([list]));
  it("a page is added after where you came from", () => {
    expect(nextTrail([list], ev, "page", fallback)).toEqual([list, ev]);
    expect(nextTrail([list, ev], org, "page", fallback)).toEqual([list, ev, org]);
  });
  it("opening a page already on the trail cuts back to it, with its new address", () => {
    const again = { ...ev, href: "/event-research/event/1?ed=past" };
    expect(nextTrail([list, ev, org], again, "page", fallback)).toEqual([list, again]);
  });
  it("with no trail (a link opened straight away) it starts from the list view", () => expect(nextTrail([], ev, "page", fallback)).toEqual([fallback, ev]));
  it("keeps the view and the last five pages", () => {
    let t = [list];
    for (let i = 0; i < 9; i++) t = nextTrail(t, { label: `p${i}`, href: `/event-research/org/${i}` }, "page", fallback);
    expect(t).toHaveLength(6);
    expect(t[0]).toEqual(list);
    expect(t[5]?.label).toBe("p8");
  });
});

describe("readTrail", () => {
  it("drops bad data and other sections", () => {
    expect(readTrail("nope", "/event-research")).toEqual([]);
    expect(readTrail(JSON.stringify([list, { label: "x", href: "/accounts" }, { href: 3 }]), "/event-research")).toEqual([list]);
  });
});
