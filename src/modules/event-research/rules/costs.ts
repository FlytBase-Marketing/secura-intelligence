/** "Booth + slot": the sum of two prices typed as text ("EUR 4,000", "£1,200"). Null when neither holds a number. */
export function costTotal(booth: string | null | undefined, slot: string | null | undefined): string | null {
  const num = (t: string | null | undefined): number | null => {
    const m = /\d[\d,]*(\.\d+)?/.exec(t ?? "");
    return m ? Number(m[0].replace(/,/g, "")) : null;
  };
  const a = num(booth);
  const b = num(slot);
  if (a === null && b === null) return null;
  const currency = /^[^\d]*/.exec((a !== null ? booth : slot) ?? "")?.[0].trim() ?? "";
  return `${currency ? `${currency} ` : ""}${((a ?? 0) + (b ?? 0)).toLocaleString("en-GB")}`;
}
