import { randomUUID } from "crypto";

export function newId(): string {
  return randomUUID();
}

/** Last four characters of a UUID for compact table display. */
export function tableIdDisplay(id: string): string {
  return id.slice(-4);
}

/** Compact display form for UUIDs in headers and summaries. */
export function shortId(id: string): string {
  return id.slice(0, 8);
}
