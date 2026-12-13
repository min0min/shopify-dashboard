/** Shared validation for values coming into the fixed-cost APIs. */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isDate = (value: unknown): value is string => typeof value === "string" && DATE_RE.test(value);

export const isMonth = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

export const isMoney = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

export type CommonCostInput = {
  name: string;
  amount: number;
  quantity: number;
  startDate: string;
  endDate: string | null;
};

export function parseCommonCost(body: Record<string, unknown>): CommonCostInput | null {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const { amount, quantity, startDate } = body;
  const endDate = body.endDate || null;
  if (!name || !isMoney(amount) || !isDate(startDate)) return null;
  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) return null;
  if (endDate !== null && (!isDate(endDate) || endDate < startDate)) return null;
  return { name, amount, quantity, startDate, endDate };
}
