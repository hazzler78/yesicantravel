import { NextRequest, NextResponse } from "next/server";
import { resolveRequestCurrency } from "@/lib/currency";
import { httpStatusForFlightSearch, searchFlights } from "@/lib/flights/search";
import type { FlightSearchInput } from "@/lib/flights/types";

export const maxDuration = 60;

function inputFromSearchParams(request: NextRequest): FlightSearchInput {
  const params = request.nextUrl.searchParams;
  return {
    origin: params.get("origin") ?? params.get("from"),
    destination: params.get("destination") ?? params.get("to"),
    departDate: params.get("departDate") ?? params.get("depart"),
    returnDate: params.get("returnDate") ?? params.get("return"),
    adults: params.get("adults"),
    currency:
      params.get("currency") ??
      resolveRequestCurrency({ cookieHeader: request.headers.get("cookie") }),
  };
}

async function inputFromBody(request: NextRequest): Promise<FlightSearchInput | null> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    return {
      origin: typeof body.origin === "string" ? body.origin : typeof body.from === "string" ? body.from : null,
      destination:
        typeof body.destination === "string"
          ? body.destination
          : typeof body.to === "string"
            ? body.to
            : null,
      departDate:
        typeof body.departDate === "string"
          ? body.departDate
          : typeof body.depart === "string"
            ? body.depart
            : null,
      returnDate:
        typeof body.returnDate === "string"
          ? body.returnDate
          : typeof body.return === "string"
            ? body.return
            : null,
      adults:
        typeof body.adults === "number" || typeof body.adults === "string" ? body.adults : null,
      currency:
        typeof body.currency === "string"
          ? body.currency
          : resolveRequestCurrency({ cookieHeader: request.headers.get("cookie") }),
    };
  } catch {
    return null;
  }
}

async function runSearch(input: FlightSearchInput) {
  const result = await searchFlights(input);
  return NextResponse.json(result, { status: httpStatusForFlightSearch(result) });
}

export async function GET(request: NextRequest) {
  return runSearch(inputFromSearchParams(request));
}

export async function POST(request: NextRequest) {
  const input = await inputFromBody(request);
  if (!input) {
    return NextResponse.json(
      {
        ok: false,
        error: "validation_error",
        message: "Send a JSON body with origin, destination, and departure date.",
        offers: [],
      },
      { status: 400 },
    );
  }
  return runSearch(input);
}
