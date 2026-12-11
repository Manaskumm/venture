import {
  GoogleGenerativeAI,
  SchemaType,
  type Content,
  type Part,
  type Tool,
} from "@google/generative-ai";
import { NextResponse } from "next/server";
import { canUseLiveProviders } from "@/lib/live-provider-access";
import { discoverTrip } from "@/lib/trip-discovery";
import {
  generateFallbackDiscoveryReply,
  generateFallbackItinerary,
} from "@/lib/fallback-ai";
import {
  searchGoogleFlights,
  searchGoogleHotels,
  type FlightOption,
  type HotelOption,
} from "@/lib/serpapi-travel";

type ChatHistoryMessage = {
  content: string;
  sender: "me" | "other";
};

type TravelerProfileInput = {
  name?: string;
  nationality?: string;
  mealPreference?: string;
  accessibilityNeeds?: string;
  seatPreference?: string;
  budgetTier?: string;
  autonomyLevel?: string;
};

type ChatMode = "auto" | "discover" | "plan" | "estimate";

type CachedPlanResponse = {
  payload: Record<string, unknown>;
  expiresAt: number;
};

const PLAN_CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHED_PLANS = 50;
const planCache = new Map<string, CachedPlanResponse>();

function asRecord(value: object): Record<string, unknown> {
  return value as Record<string, unknown>;
}

function stringFrom(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function numberFrom(value: unknown, fallback = 1) {
  return typeof value === "number" ? value : Number(value) || fallback;
}

function hasValidItineraryJson(text: string): boolean {
  const match =
    text.match(/```(?:json)?\s*([\s\S]*?)```/i) || text.match(/\{[\s\S]*\}/);
  if (!match) return false;
  try {
    const parsed = JSON.parse((match[1] || match[0]).trim());
    return Boolean(parsed && Array.isArray(parsed.itinerary) && parsed.itinerary.length > 0);
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const {
      message,
      history = [],
      profile = {},
      mode = "auto",
      tripBrief,
    }: {
      message?: string;
      history?: ChatHistoryMessage[];
      profile?: TravelerProfileInput;
      mode?: ChatMode;
      tripBrief?: string;
    } = await req.json();

    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const lowerMessage = message.toLowerCase();
    const isRefinementMessage = message.includes("Current itinerary JSON:");

    const isPlanningRequest =
      isRefinementMessage ||
      lowerMessage.includes("plan it") ||
      lowerMessage.includes("generate itinerary") ||
      lowerMessage.includes("build my trip") ||
      lowerMessage.includes("ready to plan") ||
      lowerMessage.includes("show me the plan") ||
      (lowerMessage.includes("itinerary") &&
        (lowerMessage.includes("show") ||
          lowerMessage.includes("create") ||
          lowerMessage.includes("generate")));

    const shouldDiscover = mode === "discover" || (mode === "auto" && !isPlanningRequest);
    const brief = typeof tripBrief === "string" ? tripBrief.trim().slice(0, 2400) : "";
    const planningHistory: ChatHistoryMessage[] = brief && !isRefinementMessage
      ? [{ sender: "me", content: brief }, ...history]
      : history;

    if (shouldDiscover) {
      const groqKey = process.env.VENTURE_DEMO_MODE === "1" ? "" : process.env.GROQ_API_KEY?.trim();
      const collectedBrief = groqKey ? await discoverTrip(message, history, groqKey, brief) : null;
      const discovery = generateFallbackDiscoveryReply(message, collectedBrief
        ? [{ sender: "me", content: collectedBrief }, ...history]
        : planningHistory);
      return NextResponse.json({ ...discovery, tripBrief: collectedBrief || brief, source: collectedBrief ? "groq" : "demo" });
    }

    const liveEnabled = mode !== "estimate" && await canUseLiveProviders();
    const geminiKey = liveEnabled ? process.env.GEMINI_API_KEY?.trim() : "";

    // PHASE 2: PLANNING & REFINEMENT (Gemini Flash-Lite + Live SerpApi Google Flights & Google Hotels)
    const planCacheKey = JSON.stringify({
      message,
      history: planningHistory,
      profile,
    });
    const cachedPlan = liveEnabled ? planCache.get(planCacheKey) : undefined;
    if (cachedPlan && cachedPlan.expiresAt > Date.now()) {
      return NextResponse.json({ ...cachedPlan.payload, cached: true });
    }

    let capturedFlightOptions: FlightOption[] = [];
    let capturedHotelOptions: HotelOption[] = [];
    let capturedOriginCode = "";
    let capturedDestinationCode = "";

    if (geminiKey) {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const tools: Tool[] = [
        {
          functionDeclarations: [
            {
              name: "find_optimal_flights",
              description:
                "Search for real, live flight options on Google Flights to find optimal fares, schedules, airlines, and direct Google Flights booking URLs.",
              parameters: {
                type: SchemaType.OBJECT,
                properties: {
                  origin: {
                    type: SchemaType.STRING,
                    description: "IATA airport code for origin (e.g., JFK, BOS, LHR)",
                  },
                  destination: {
                    type: SchemaType.STRING,
                    description: "IATA airport code for destination (e.g., HND, CDG, DXB)",
                  },
                  date: {
                    type: SchemaType.STRING,
                    description: "Upcoming departure date in YYYY-MM-DD format (must be in the future)",
                  },
                  return_date: {
                    type: SchemaType.STRING,
                    description: "Optional return date in YYYY-MM-DD format for round-trip flights",
                  },
                  adults: {
                    type: SchemaType.INTEGER,
                    description: "Number of passengers traveling",
                  },
                  travel_class: {
                    type: SchemaType.STRING,
                    description:
                      "Flight class: 'Economy', 'Premium Economy', 'Business', or 'First'",
                  },
                  currency: {
                    type: SchemaType.STRING,
                    description: "Currency code (e.g., USD, EUR, GBP, AED)",
                  },
                },
                required: ["origin", "destination", "date", "adults"],
              },
            },
            {
              name: "find_optimal_hotel",
              description:
                "Search for real, live hotel properties, nightly/total rates, ratings, amenities, and GPS coordinates on Google Hotels.",
              parameters: {
                type: SchemaType.OBJECT,
                properties: {
                  location: {
                    type: SchemaType.STRING,
                    description: "City or specific neighborhood (e.g., 'Tokyo' or 'Le Marais, Paris')",
                  },
                  check_in_date: {
                    type: SchemaType.STRING,
                    description: "Upcoming check-in date YYYY-MM-DD (must be in the future)",
                  },
                  check_out_date: {
                    type: SchemaType.STRING,
                    description: "Check-out date YYYY-MM-DD",
                  },
                  adults: { type: SchemaType.INTEGER, description: "Number of guests" },
                  currency: { type: SchemaType.STRING, description: "Currency code (e.g., USD)" },
                },
                required: ["location", "check_in_date", "check_out_date", "adults"],
              },
            },
          ],
        },
      ];

      const currentDate = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      const systemPrompt = `You are VENTURE, an elite AI travel agent.
Current Date: ${currentDate}.

## TRAVELER PROFILE
- NAME: ${profile.name || "Guest"}
- NATIONALITY: ${profile.nationality || "Not specified"}
- DIETARY: ${profile.mealPreference || "None"}
- ACCESSIBILITY: ${profile.accessibilityNeeds || "None"}
- SEAT PREFERENCE: ${profile.seatPreference || "Window"}
- BUDGET: ${profile.budgetTier || "Boutique"}

## MISSION
Build a concise, realistic day-by-day travel plan.
1. For a new trip, call BOTH 'find_optimal_flights' and 'find_optimal_hotel' together in a SINGLE turn using future YYYY-MM-DD dates after ${currentDate}. Do not call tools when modifying an existing itinerary JSON unless the user explicitly asks for new flights/hotels.
2. Use the real airline, flight number, duration, price, and bookingUrl from 'find_optimal_flights', and the real hotel name, price, rating, GPS coordinates (lat, lng), and bookingUrl from 'find_optimal_hotel'.
3. Respond with a brief 1-2 sentence summary followed by a STRICT VALID JSON block. Keep activity descriptions concise (1 sentence each).
4. Include exact itinerary dates, day-specific weather estimates, and lat/lng coordinates on every activity.
5. Use the traveler's meal, transport, and budget preferences. Flag material assumptions and include practical alternatives in activity descriptions when the traveler raises a concern or when a stop depends on weather or availability.

## JSON STRUCTURE
{
  "destination": string,
  "duration": number,
  "startDate": "YYYY-MM-DD",
  "originCode": string,
  "destinationCode": string,
  "currencySymbol": string,
  "currencyCode": string,
  "totalEstimatedCost": number,
  "weatherSummary": string,
  "mapQuery": string,
  "itinerary": [
    {
      "day": number,
      "label": string,
      "date": "YYYY-MM-DD",
      "weather": { "summary": string, "temperatureC": number, "temperatureF": number, "precipitationChance": number },
      "activities": [
        { "time": "HH:MM", "name": string, "description": string, "type": "flight|hotel|restaurant|attraction|transport|other", "locationQuery": string, "lat": number, "lng": number, "estimatedCost": number, "bookingUrl": string, "rating": number }
      ]
    }
  ]
}`;

      // Use gemini-3.5-flash-lite as single primary model to preserve free-tier quota and reduce latency
      const modelName = "gemini-3.5-flash-lite";
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          tools,
          systemInstruction: systemPrompt,
        });

        const contents: Content[] = [
          ...planningHistory.map((msg) => ({
            role: msg.sender === "me" ? ("user" as const) : ("model" as const),
            parts: [{ text: msg.content }],
          })),
          { role: "user", parts: [{ text: message }] },
        ];

        const requestOptions = { timeout: 20_000 };
        let result = await model.generateContent({ contents }, requestOptions);
        let response = result.response;

        let callDepth = 0;
        while (response.functionCalls() && callDepth < 1) {
            callDepth++;
            const calls = response.functionCalls() || [];
            if (calls.length === 0) break;

            const modelContent = response.candidates?.[0]?.content;
            if (modelContent) {
              contents.push(modelContent);
            }

            const functionResponses: Part[] = [];

            for (const call of calls) {
              const args = asRecord(call.args);
              if (call.name === "find_optimal_flights") {
                const origin = stringFrom(args.origin, "JFK");
                const destination = stringFrom(args.destination, "LHR");
                capturedOriginCode = origin.toUpperCase().slice(0, 3);
                capturedDestinationCode = destination.toUpperCase().slice(0, 3);

                const flightRes = await searchGoogleFlights({
                  origin,
                  destination,
                  date: stringFrom(args.date),
                  returnDate: stringFrom(args.return_date) || undefined,
                  adults: numberFrom(args.adults, 1),
                  travelClass: stringFrom(args.travel_class, "Economy"),
                  currency: stringFrom(args.currency, "USD"),
                });
                if (flightRes.options.length > 0) {
                  capturedFlightOptions = flightRes.options;
                }
                functionResponses.push({
                  functionResponse: {
                    name: "find_optimal_flights",
                    response:
                      flightRes.options.length > 0
                        ? {
                            status: "success",
                            optimal_flight: flightRes.options[0],
                            alternatives_count: flightRes.options.length,
                            google_flights_url: flightRes.googleFlightsUrl,
                          }
                        : {
                            fallback: true,
                            note:
                              flightRes.error ||
                              "No live flights returned; estimate realistic route fare and include Google Flights URL.",
                            google_flights_url: flightRes.googleFlightsUrl,
                          },
                  },
                });
              } else if (call.name === "find_optimal_hotel") {
                const hotelRes = await searchGoogleHotels({
                  location: stringFrom(args.location),
                  checkInDate: stringFrom(args.check_in_date),
                  checkOutDate: stringFrom(args.check_out_date),
                  adults: numberFrom(args.adults, 2),
                  currency: stringFrom(args.currency, "USD"),
                });
                if (hotelRes.options.length > 0) {
                  capturedHotelOptions = hotelRes.options;
                }
                functionResponses.push({
                  functionResponse: {
                    name: "find_optimal_hotel",
                    response:
                      hotelRes.options.length > 0
                        ? {
                            status: "success",
                            optimal_hotel: hotelRes.options[0],
                            alternatives_count: hotelRes.options.length,
                            google_hotels_url: hotelRes.googleHotelsUrl,
                          }
                        : {
                            fallback: true,
                            note:
                              hotelRes.error ||
                              "No live hotels returned; recommend a realistic property with coordinates.",
                            google_hotels_url: hotelRes.googleHotelsUrl,
                          },
                  },
                });
              }
            }

            if (functionResponses.length === 0) break;
            contents.push({ role: "user", parts: functionResponses });
            result = await model.generateContent({ contents }, requestOptions);
            response = result.response;
          }

          const text = response.text();
          if (hasValidItineraryJson(text)) {
            const payload = {
              reply: text,
              source: modelName,
              flightOptions: capturedFlightOptions,
              hotelOptions: capturedHotelOptions,
              originCode: capturedOriginCode || undefined,
              destinationCode: capturedDestinationCode || undefined,
            };
            planCache.delete(planCacheKey);
            if (planCache.size >= MAX_CACHED_PLANS) {
              const oldestKey = planCache.keys().next().value;
              if (oldestKey !== undefined) planCache.delete(oldestKey);
            }
            planCache.set(planCacheKey, { payload, expiresAt: Date.now() + PLAN_CACHE_TTL_MS });
            return NextResponse.json(payload);
          }
          console.warn(`${modelName} did not return valid itinerary JSON, using fallback.`);
      } catch {
        console.warn(`Gemini (${modelName}) planning failed, using built-in fallback.`);
      }
    }

    const fallbackPlan = generateFallbackItinerary(message, planningHistory, profile);
    return NextResponse.json({
      reply: fallbackPlan,
      source: "demo",
      flightOptions: capturedFlightOptions,
      hotelOptions: capturedHotelOptions,
    });
  } catch (error: unknown) {
    console.error("AI Route Error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate response";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
