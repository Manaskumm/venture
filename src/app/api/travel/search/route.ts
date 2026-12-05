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
      const result = await searchGoogleHotels({
        location: body.location || body.destination || "Tokyo",
        checkInDate: body.checkInDate || body.date || "",
        checkOutDate: body.checkOutDate || body.returnDate || "",
        adults: body.adults || 2,
        currency: body.currency || "USD",
      });
      return NextResponse.json(result);
    }

    const result = await searchGoogleFlights({
      origin: body.origin || "JFK",
      destination: body.destination || "HND",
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
