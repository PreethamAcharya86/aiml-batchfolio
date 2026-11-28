/** Dates typed as DD/MM/YYYY, the order students already know from their login. */
export type DayDate = { day: number; month: number; year: number };

export const FIRST_YEAR = 1980;

/** Keeps digits only and inserts the slashes as the person types. */
export function maskDate(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
}

/** A real, past calendar date, or null. */
export function parseDate(text: string): DayDate | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(year, month, day);
  const real = date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
  return real && year >= FIRST_YEAR && date <= new Date() ? { day, month, year } : null;
}

export function formatDate({ day, month, year }: DayDate): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(day)}/${pad(month + 1)}/${year}`;
}

/** The YYYY-MM-DD form the API stores. */
export function toIso({ day, month, year }: DayDate): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}
