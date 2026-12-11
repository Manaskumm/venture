import { NextResponse } from "next/server";
import { canUseLiveProviders } from "@/lib/live-provider-access";
import { searchGoogleFlights, searchGoogleHotels } from "@/lib/serpapi-travel";

export async function POST(req: Request) {
  if (!(await canUseLiveProviders())) {
    return NextResponse.json(
      { error: "Live search is unavailable in demo mode. Sign in to use live flights and stays when the provider is configured." },
      { status: 403 },
    );
  }
  try {
    const body = (await req.json()) as {
      type?: "flights" | "hotels";
      origin?: string;
      destination?: string;
      date?: string;
      returnDate?: string;
      adults?: number;
      travelClass?: string;
      currency?: string;
      location?: string;
      checkInDate?: string;
      checkOutDate?: string;
    };

    if (body.type === "hotels") {
      const location = (body.location || body.destination || "").trim();
      if (!location) return NextResponse.json({ error: "Enter a destination for the stay." }, { status: 400 });
      const result = await searchGoogleHotels({
        location,
        checkInDate: body.checkInDate || body.date || "",
        checkOutDate: body.checkOutDate || body.returnDate || "",
        adults: body.adults || 2,
        currency: body.currency || "USD",
      });
      return NextResponse.json(result);
    }

    const origin = (body.origin || "").trim().toUpperCase();
    const destination = (body.destination || "").trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination) || origin === destination) {
      return NextResponse.json({ error: "Enter two different three-letter airport codes." }, { status: 400 });
    }
    const result = await searchGoogleFlights({
      origin,
      destination,
      date: body.date || "",
      returnDate: body.returnDate,
      adults: body.adults || 2,
      travelClass: body.travelClass || "Economy",
      currency: body.currency || "USD",
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Travel search error:", error);
    const message = error instanceof Error ? error.message : "Live travel search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
