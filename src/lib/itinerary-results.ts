import type { Activity, TripData } from "@/context/TripContext";
import type { VerifiedPlace } from "@/lib/serpapi-travel";

type DraftActivity = Activity & { placeId?: string };
const mealHours = { breakfast: [6, 11], lunch: [11, 16], dinner: [17, 24] } as const;
export type Meal = keyof typeof mealHours;
type MealChoice = { placeId: string; time: string; note: string; estimatedCost: number };

export function mealSlotKey(day: number, meal: Meal): string {
  return `day${day}_${meal}`;
}

export function requestedDailyMeals(request: string): Meal[] {
  if (!/\b(?:every day|each day|all (?:trip )?days|daily)\b/i.test(request) ||
      /\b(?:remove|drop|skip|delete|without)\b/i.test(request)) return [];
  return (Object.keys(mealHours) as Meal[]).filter(meal => new RegExp(`\\b${meal}\\b`, "i").test(request));
}

export function missingDailyMeals(trip: TripData, meals: Meal[]): string[] {
  return trip.itinerary.flatMap(day => {
    const used = new Set<string>();
    return meals.flatMap(meal => {
      const [start, end] = mealHours[meal];
      const stop = day.activities.find(activity => {
        const hour = Number(activity.time?.split(":", 1)[0]);
        return activity.type === "restaurant" && hour >= start && hour < end && !used.has(venueKey(activity.name));
      });
      if (!stop) return [`Day ${day.day} ${meal}`];
      used.add(venueKey(stop.name));
      return [];
    });
  });
}

export function applyDailyMealChoices(trip: TripData, meals: Meal[], restaurants: VerifiedPlace[], choices: Record<string, MealChoice>): TripData | null {
  const byId = new Map(restaurants.map(place => [place.id, place]));
  const itinerary = [];
  for (const day of trip.itinerary) {
    const activities = [...day.activities];
    const used = new Set<string>();
    for (const meal of meals) {
      const selection = choices[mealSlotKey(day.day, meal)];
      const place = byId.get(selection?.placeId);
      if (!place || used.has(venueKey(place.name)) || typeof selection.note !== "string") return null;
      used.add(venueKey(place.name));
      const [start, end] = mealHours[meal];
      const replaced = activities.findIndex(activity => {
        const hour = Number(activity.time?.split(":", 1)[0]);
        return activity.type === "restaurant" && hour >= start && hour < end;
      });
      const hour = Number(selection.time?.split(":", 1)[0]);
      const validChoiceTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(selection.time) && hour >= start && hour < end;
      const availableTime = validChoiceTime && !activities.some((activity, i) => i !== replaced && activity.time === selection.time);
      const time = availableTime ? selection.time : activities[replaced]?.time || `${String(start + 1).padStart(2, "0")}:30`;
      const locationQuery = `${place.name}, ${place.address}`;
      const stop: Activity = {
        time,
        name: place.name,
        description: `${meal[0].toUpperCase()}${meal.slice(1)}. ${selection.note.trim()}`.trim(),
        type: "restaurant",
        locationQuery,
        lat: place.lat,
        lng: place.lng,
        rating: place.rating,
        bookingUrl: mapsLink(locationQuery),
        estimatedCost: Number.isFinite(selection.estimatedCost) ? Math.max(0, Math.round(selection.estimatedCost)) : 0,
      };
      if (replaced >= 0) activities[replaced] = stop;
      else activities.push(stop);
    }
    itinerary.push({ ...day, activities: activities.sort((a, b) => a.time.localeCompare(b.time)) });
  }
  return { ...trip, itinerary, totalEstimatedCost: itinerary.flatMap(day => day.activities).reduce((sum, stop) => sum + (stop.estimatedCost || 0), 0) };
}

export function alignTripDates(trip: TripData, startDate: string): TripData {
  const date = new Date(`${startDate}T00:00:00Z`);
  return {
    ...trip,
    startDate,
    itinerary: trip.itinerary.map((day, index) => ({
      ...day,
      day: index + 1,
      date: new Date(date.getTime() + index * 86400000).toISOString().slice(0, 10),
    })),
  };
}

export function readItineraryReply(reply: string): { trip: TripData; summary: string } | null {
  const fenced = reply.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const json = fenced?.[1] ?? reply.trim();
  try {
    const { summary, ...trip } = JSON.parse(json) as TripData & { summary?: string };
    if (typeof trip.destination !== "string" || !trip.destination.trim() ||
        !Array.isArray(trip.itinerary) || !trip.itinerary.length ||
        !trip.itinerary.every(day => Array.isArray(day?.activities))) return null;
    return { trip, summary: fenced ? reply.slice(0, fenced.index).trim() : typeof summary === "string" ? summary.trim() : "" };
  } catch {
    return null;
  }
}

export function isLegacyEstimate(trip: TripData): boolean {
  return trip.legacyEstimate === true || trip.itinerary.some(day => day.activities.some(activity =>
    (activity.type === "flight" && /→\s*INTL\b/i.test(activity.name)) ||
    (activity.type === "hotel" && /^Casa Boutique /i.test(activity.name) && activity.lat === 41.3888 && activity.lng === 2.1699)
  ));
}

export function clearLegacyEstimatePins(trip: TripData): TripData {
  if (!isLegacyEstimate(trip)) return trip;
  return {
    ...trip,
    legacyEstimate: true,
    destinationCode: undefined,
    mapQuery: trip.destination,
    totalEstimatedCost: 0,
    weatherSummary: undefined,
    flightOptions: undefined,
    hotelOptions: undefined,
    itinerary: trip.itinerary.map(day => ({
      ...day,
      activities: [],
      weather: undefined,
    })),
  };
}

function venueKey(name: string) {
  return name.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function mapsLink(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function groundItinerary(trip: TripData, places: VerifiedPlace[], previous?: TripData): TripData | null {
  const existing = new Map<string, Activity>();
  if (previous && !isLegacyEstimate(previous)) {
    for (const activity of previous.itinerary.flatMap(day => day.activities)) {
      existing.set(`${activity.type}:${venueKey(activity.name)}`, activity);
    }
  }
  const venueById = new Map(places.map(place => [place.id, place]));
  const venueByName = new Map(places.map(place => [`${place.category}:${venueKey(place.name)}`, place]));
  const itinerary = trip.itinerary.map(day => ({
    ...day,
    activities: day.activities.flatMap((draft: DraftActivity): Activity[] => {
      if (typeof draft?.name !== "string" || !draft.name.trim()) return [];
      const { placeId, ...activity } = draft;
      const key = `${activity.type}:${venueKey(activity.name)}`;
      const saved = existing.get(key);
      const byId = placeId ? venueById.get(placeId) : undefined;
      const verified = (byId?.category === activity.type ? byId : undefined) || venueByName.get(key);
      if (!verified && !saved && activity.type !== "transport" && activity.type !== "other") return [];
      const locationQuery = verified ? `${verified.name}, ${verified.address}` : saved?.locationQuery || "";
      return [{
        ...activity,
        name: verified && activity.type !== "flight" ? verified.name : activity.name,
        locationQuery,
        lat: verified?.lat ?? saved?.lat,
        lng: verified?.lng ?? saved?.lng,
        rating: verified?.rating ?? saved?.rating,
        bookingUrl: saved?.bookingUrl || (activity.type === "flight"
          ? `https://www.google.com/travel/flights?q=${encodeURIComponent(`${activity.name} ${day.date || ""}`)}`
          : locationQuery ? mapsLink(locationQuery) : undefined),
        estimatedCost: Number.isFinite(activity.estimatedCost) ? Math.max(0, Math.round(activity.estimatedCost)) : 0,
      }];
    }),
  }));
  if (itinerary.some(day => !day.activities.length) || !itinerary.some(day => day.activities.some(activity =>
    activity.type === "attraction" || activity.type === "restaurant" || activity.type === "hotel"))) return null;

  return {
    ...trip,
    legacyEstimate: undefined,
    duration: itinerary.length,
    mapQuery: trip.destination,
    totalEstimatedCost: itinerary.flatMap(day => day.activities).reduce((sum, activity) => sum + activity.estimatedCost, 0),
    itinerary,
  };
}
