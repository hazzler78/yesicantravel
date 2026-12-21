type FlightSearchLogEntry = {
  at: string;
  event: string;
  detail?: Record<string, unknown>;
};

/**
 * Server-side flight-search logging. Never expose LiteAPI keys or other secrets
 * in the detail payload.
 */
export function logFlightSearch(event: string, detail?: Record<string, unknown>): void {
  const entry: FlightSearchLogEntry = {
    at: new Date().toISOString(),
    event,
    detail: detail ? redact(detail) : undefined,
  };
  console.info("[flights]", JSON.stringify(entry));
}

function redact(detail: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(detail)) {
    const lower = key.toLowerCase();
    if (
      lower.includes("key") ||
      lower.includes("token") ||
      lower.includes("secret") ||
      lower.includes("authorization")
    ) {
      out[key] = "[redacted]";
      continue;
    }
    if (typeof value === "string" && value.length > 500) {
      out[key] = `${value.slice(0, 500)}…`;
      continue;
    }
    out[key] = value;
  }
  return out;
}
