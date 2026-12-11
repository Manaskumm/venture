export interface FlightOption {
  id: string;
  airline: string;
  airlineLogo?: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stops: number;
  layoverSummary?: string;
  price: number;
  currency: string;
  travelClass: string;
  bookingUrl: string;
}

export interface HotelOption {
  id: string;
  name: string;
  description?: string;
  ratePerNight: number;
  totalRate: number;
  currency: string;
  starRating?: number | string;
  userRating?: number;
  reviews?: number;
  amenities: string[];
  thumbnail?: string;
  lat?: number;
  lng?: number;
  bookingUrl: string;
}

export type PlaceCategory = "flight" | "hotel" | "restaurant" | "attraction";

export interface VerifiedPlace {
  id: string;
  category: PlaceCategory;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
}

const placeQueries: Record<PlaceCategory, string> = {
  flight: "commercial passenger airports near",
  hotel: "hotels in",
  restaurant: "local restaurants in",
  attraction: "visitor attractions in",
};

const placeCache = new Map<string, { places: VerifiedPlace[]; expiresAt: number }>();

export async function searchGooglePlaces(destination: string, category: PlaceCategory, venue?: string): Promise<VerifiedPlace[]> {
  const apiKey = process.env.SERPAPI_KEY?.trim();
  if (!apiKey || !destination) return [];
  const key = `${category}:${destination.toLowerCase()}:${venue?.toLowerCase() || ""}`;
  const cached = placeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.places;

  const query = new URLSearchParams({ engine: "google_maps", type: "search", q: venue ? `${venue} in ${destination}` : `${placeQueries[category]} ${destination}`, hl: "en", api_key: apiKey });
  try {
    const response = await fetch(`https://serpapi.com/search.json?${query}`, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return [];
    type MapResult = {
      title?: string;
      address?: string;
      type?: string;
      types?: string[];
      gps_coordinates?: { latitude?: number; longitude?: number };
      rating?: number;
    };
    const data: { local_results?: MapResult[]; place_results?: MapResult } = await response.json();
    const entries = data.local_results?.length ? data.local_results : data.place_results ? [data.place_results] : [];
    const places = entries.flatMap((entry, index) => {
      const lat = entry.gps_coordinates?.latitude;
      const lng = entry.gps_coordinates?.longitude;
      if (!entry.title || !entry.address || typeof lat !== "number" || typeof lng !== "number" ||
          !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return [];
      if (category === "flight" && ![entry.type, ...(entry.types || [])].some(type => /^(?:international |regional |domestic )?airport$/i.test(type || ""))) return [];
      return [{ id: `${category}-${index + 1}`, category, name: entry.title, address: entry.address, lat, lng, rating: entry.rating }];
    }).slice(0, venue ? 3 : category === "flight" ? 4 : 14);
    if (places.length) {
      if (placeCache.size >= 200) {
        const oldest = placeCache.keys().next().value;
        if (oldest !== undefined) placeCache.delete(oldest);
      }
      placeCache.set(key, { places, expiresAt: Date.now() + 60 * 60 * 1000 });
    }
    return places;
  } catch {
    return [];
  }
}

type SerpFlightLeg = {
  airline?: string;
  airline_logo?: string;
  flight_number?: string;
  departure_airport?: { id?: string; name?: string; time?: string };
  arrival_airport?: { id?: string; name?: string; time?: string };
  duration?: number;
};

type SerpFlightOption = {
  flights?: SerpFlightLeg[];
  layovers?: Array<{ name?: string; id?: string; duration?: number }>;
  price?: number | string;
  total_duration?: number;
  airline_logo?: string;
};

type SerpFlightsResponse = {
  error?: string;
  best_flights?: SerpFlightOption[];
  other_flights?: SerpFlightOption[];
  search_metadata?: { google_flights_url?: string };
};

type SerpHotelProperty = {
  name?: string;
  description?: string;
  total_rate?: { lowest?: string; extracted_lowest?: number };
  rate_per_night?: { lowest?: string; extracted_lowest?: number };
  extracted_hotel_class?: number;
  hotel_class?: string;
  overall_rating?: number;
  reviews?: number;
  amenities?: string[];
  images?: Array<{ thumbnail?: string; original_image?: string }>;
  gps_coordinates?: { latitude?: number; longitude?: number };
  link?: string;
};

type SerpHotelsResponse = {
  error?: string;
  properties?: SerpHotelProperty[];
  search_metadata?: { google_hotels_url?: string };
};

export function ensureFutureDate(dateStr: string, minDaysAhead = 14): string {
  const match = dateStr?.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const minDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + minDaysAhead);
  const maxDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 325);

  if (!match) {
    return toIsoDate(minDate);
  }

  let candidate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(candidate.getTime())) {
    return toIsoDate(minDate);
  }

  while (candidate < today) {
    candidate = new Date(candidate.getFullYear() + 1, candidate.getMonth(), candidate.getDate());
  }
  if (candidate > maxDate) {
    return toIsoDate(maxDate);
  }
  return toIsoDate(candidate);
}

export function ensureCheckoutAfterCheckin(checkInIso: string, checkOutIso: string): string {
  const inMatch = checkInIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const outMatch = checkOutIso?.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const inDate = inMatch
    ? new Date(Number(inMatch[1]), Number(inMatch[2]) - 1, Number(inMatch[3]))
    : new Date();

  if (outMatch) {
    const outDate = new Date(Number(outMatch[1]), Number(outMatch[2]) - 1, Number(outMatch[3]));
    if (outDate > inDate) {
      return toIsoDate(outDate);
    }
  }

  const fallback = new Date(inDate.getFullYear(), inDate.getMonth(), inDate.getDate() + 4);
  return toIsoDate(fallback);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parsePriceNumber(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return Math.round(val);
  const num = Number(String(val ?? "0").replace(/[^\d.]/g, ""));
  return Number.isFinite(num) ? Math.round(num) : 0;
}

type CachedResult<T> = { value: T; expiresAt: number };
const CACHE_TTL_MS = 15 * 60 * 1000;
const flightCache = new Map<string, CachedResult<{ options: FlightOption[]; googleFlightsUrl: string; error?: string }>>();
const hotelCache = new Map<string, CachedResult<{ options: HotelOption[]; googleHotelsUrl: string; error?: string }>>();

export async function searchGoogleFlights(params: {
  origin: string;
  destination: string;
  date: string;
  returnDate?: string;
  adults?: number;
  travelClass?: string;
  currency?: string;
}): Promise<{ options: FlightOption[]; googleFlightsUrl: string; error?: string }> {
  const origin = params.origin.trim().toUpperCase();
  const destination = params.destination.trim().toUpperCase();
  const outboundDate = ensureFutureDate(params.date, 21);
  const returnDate = params.returnDate
    ? ensureCheckoutAfterCheckin(outboundDate, params.returnDate)
    : undefined;
  const adults = Math.max(1, Number(params.adults) || 1);
  const currency = (params.currency || "USD").trim().toUpperCase();
  const travelClassLabel = params.travelClass || "Economy";

  const fallbackUrl = `https://www.google.com/travel/flights?q=${encodeURIComponent(
    `flights from ${origin} to ${destination} on ${outboundDate}`
  )}`;

  const apiKey = process.env.SERPAPI_KEY?.trim();
  if (!apiKey) {
    return { options: [], googleFlightsUrl: fallbackUrl, error: "SERPAPI_KEY is missing." };
  }

  const classMap: Record<string, number> = {
    Economy: 1,
    "Premium Economy": 2,
    Business: 3,
    First: 4,
  };
  const travelClassNum = classMap[travelClassLabel] || 1;
  const tripType = returnDate ? 1 : 2;
  const cacheKey = `${origin}|${destination}|${outboundDate}|${returnDate || ""}|${adults}|${travelClassLabel}|${currency}`;
  const cached = flightCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const query = new URLSearchParams({
      engine: "google_flights",
      departure_id: origin,
      arrival_id: destination,
      outbound_date: outboundDate,
      type: String(tripType),
      adults: String(adults),
      travel_class: String(travelClassNum),
      currency,
      hl: "en",
      api_key: apiKey,
    });
    if (returnDate) {
      query.set("return_date", returnDate);
    }

    const res = await fetch(`https://serpapi.com/search.json?${query.toString()}`, {
      signal: AbortSignal.timeout(18_000),
    });
    const data = (await res.json()) as SerpFlightsResponse;

    if (!res.ok || data.error) {
      if (tripType === 1 && data.error) {
        // Retry once as a one-way flight search if round-trip returned no results
        const oneWayQuery = new URLSearchParams(query);
        oneWayQuery.set("type", "2");
        oneWayQuery.delete("return_date");
        const retryRes = await fetch(`https://serpapi.com/search.json?${oneWayQuery.toString()}`, {
          signal: AbortSignal.timeout(15_000),
        });
        const retryData = (await retryRes.json()) as SerpFlightsResponse;
        if (retryRes.ok && !retryData.error && (retryData.best_flights?.length || retryData.other_flights?.length)) {
          data.best_flights = retryData.best_flights;
          data.other_flights = retryData.other_flights;
          data.search_metadata = retryData.search_metadata;
          delete data.error;
        }
      }
      if (!res.ok || data.error) {
        console.warn("SerpApi Google Flights error:", data.error || res.statusText);
        return {
          options: [],
          googleFlightsUrl: fallbackUrl,
          error: data.error || "No live flights found for this route and date.",
        };
      }
    }

    const googleFlightsUrl = data.search_metadata?.google_flights_url || fallbackUrl;
    const rawList = [...(data.best_flights || []), ...(data.other_flights || [])];

    const options: FlightOption[] = rawList
      .filter((item) => item.flights && item.flights.length > 0 && item.price)
      .slice(0, 6)
      .map((item, idx) => {
        const legs = item.flights || [];
        const firstLeg = legs[0];
        const lastLeg = legs[legs.length - 1];
        const stops = Math.max(0, legs.length - 1);
        const layoverSummary =
          item.layovers && item.layovers.length > 0
            ? item.layovers
                .map((l) => `${l.id || l.name || "Stop"} (${Math.round((l.duration || 0) / 60)}h)`)
                .join(", ")
            : undefined;

        return {
          id: `flight-${idx}-${firstLeg.flight_number || idx}`,
          airline: firstLeg.airline || "Airline",
          airlineLogo: item.airline_logo || firstLeg.airline_logo,
          flightNumber: legs.map((l) => l.flight_number).filter(Boolean).join(" / ") || "Scheduled",
          departureAirport: firstLeg.departure_airport?.id || origin,
          arrivalAirport: lastLeg.arrival_airport?.id || destination,
          departureTime: firstLeg.departure_airport?.time || outboundDate,
          arrivalTime: lastLeg.arrival_airport?.time || outboundDate,
          durationMinutes: Number(item.total_duration) || 0,
          stops,
          layoverSummary,
          price: parsePriceNumber(item.price),
          currency,
          travelClass: travelClassLabel,
          bookingUrl: googleFlightsUrl,
        };
      });

    const result = { options, googleFlightsUrl };
    if (options.length > 0) {
      flightCache.set(cacheKey, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return result;
  } catch {
    return {
      options: [],
      googleFlightsUrl: fallbackUrl,
      error: "Live flights are temporarily unavailable.",
    };
  }
}

export async function searchGoogleHotels(params: {
  location: string;
  checkInDate: string;
  checkOutDate: string;
  adults?: number;
  currency?: string;
}): Promise<{ options: HotelOption[]; googleHotelsUrl: string; error?: string }> {
  const location = params.location.trim();
  const checkInDate = ensureFutureDate(params.checkInDate, 21);
  const checkOutDate = ensureCheckoutAfterCheckin(checkInDate, params.checkOutDate);
  const adults = Math.max(1, Number(params.adults) || 2);
  const currency = (params.currency || "USD").trim().toUpperCase();

  const fallbackUrl = `https://www.google.com/travel/hotels/${encodeURIComponent(location)}`;
  const apiKey = process.env.SERPAPI_KEY?.trim();
  if (!apiKey) {
    return { options: [], googleHotelsUrl: fallbackUrl, error: "SERPAPI_KEY is missing." };
  }

  const cacheKey = `${location.toLowerCase()}|${checkInDate}|${checkOutDate}|${adults}|${currency}`;
  const cached = hotelCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const query = new URLSearchParams({
      engine: "google_hotels",
      q: location,
      check_in_date: checkInDate,
      check_out_date: checkOutDate,
      adults: String(adults),
      currency,
      hl: "en",
      api_key: apiKey,
    });

    const res = await fetch(`https://serpapi.com/search.json?${query.toString()}`, {
      signal: AbortSignal.timeout(12_000),
    });
    const data = (await res.json()) as SerpHotelsResponse;

    if (!res.ok || data.error) {
      return {
        options: [],
        googleHotelsUrl: fallbackUrl,
        error: "Live stays are temporarily unavailable.",
      };
    }

    const googleHotelsUrl = data.search_metadata?.google_hotels_url || fallbackUrl;
    const props = (data.properties || []).filter((p) => p.name);

    // Prefer properties with rates and higher user ratings
    const sorted = [...props].sort((a, b) => {
      const scoreA = (a.overall_rating || 0) * 10 + (a.total_rate?.extracted_lowest ? 5 : 0);
      const scoreB = (b.overall_rating || 0) * 10 + (b.total_rate?.extracted_lowest ? 5 : 0);
      return scoreB - scoreA;
    });

    const options: HotelOption[] = sorted.slice(0, 6).map((prop, idx) => {
      const perNight =
        prop.rate_per_night?.extracted_lowest ||
        parsePriceNumber(prop.rate_per_night?.lowest);
      const total =
        prop.total_rate?.extracted_lowest ||
        parsePriceNumber(prop.total_rate?.lowest) ||
        perNight;

      return {
        id: `hotel-${idx}-${(prop.name || "").slice(0, 12)}`,
        name: prop.name || "Hotel",
        description: prop.description,
        ratePerNight: perNight,
        totalRate: total,
        currency,
        starRating: prop.extracted_hotel_class || prop.hotel_class,
        userRating: typeof prop.overall_rating === "number" ? Number(prop.overall_rating.toFixed(1)) : undefined,
        reviews: prop.reviews,
        amenities: (prop.amenities || []).slice(0, 5),
        thumbnail: prop.images?.[0]?.thumbnail || prop.images?.[0]?.original_image,
        lat: prop.gps_coordinates?.latitude,
        lng: prop.gps_coordinates?.longitude,
        bookingUrl: prop.link || googleHotelsUrl,
      };
    });

    const result = { options, googleHotelsUrl };
    if (options.length > 0) {
      hotelCache.set(cacheKey, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return result;
  } catch {
    return {
      options: [],
      googleHotelsUrl: fallbackUrl,
      error: "Live stays are temporarily unavailable.",
    };
  }
}
