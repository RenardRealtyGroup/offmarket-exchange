export const money = (n: number | null | undefined) => (n == null || isNaN(Number(n)) ? "—" : "$" + Math.round(Number(n)).toLocaleString("en-US"));
export const short = (n: number) =>
  n >= 1e6 ? "$" + (n / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M" : "$" + Math.round(n / 1e3) + "K";
export const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(/[$,\s]/g, "");
  if (!s) return null;
  const n = Number(s);
  return isFinite(n) ? n : null;
};
