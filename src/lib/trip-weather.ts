import type { DayPlan, TripData } from "@/context/TripContext";

function condition(code: number | null | undefined) {
  if (code === 0) return "Clear";
  if (code === 1 || code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code != null && code >= 95) return "Thunderstorms";
  if (code != null && ((code >= 71 && code <= 77) || (code >= 85 && code <= 86))) return "Snow";
  if (code != null && code >= 51) return "Rain possible";
  return "Forecast";
}

export async function addTripWeather(trip: TripData): Promise<TripData> {
  const itinerary = trip.itinerary.map(day => ({ ...day, weather: undefined as DayPlan["weather"] }));
  const today = new Date().toISOString().slice(0, 10);
  const limit = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
  const targets = itinerary.flatMap(day => {
    if (!day.date || day.date < today || day.date > limit) return [];
    const activity = day.activities.find(stop => stop.type !== "flight" && stop.lat != null && stop.lng != null);
    return activity ? [{ day, lat: activity.lat!, lng: activity.lng! }] : [];
  });
  if (targets.length) {
    const coordinates = new Map(targets.map(target => [`${target.lat.toFixed(1)},${target.lng.toFixed(1)}`, target]));
    const unique = [...coordinates.values()];
    const query = new URLSearchParams({
      latitude: unique.map(target => target.lat.toFixed(1)).join(","),
      longitude: unique.map(target => target.lng.toFixed(1)).join(","),
      daily: "weather_code,temperature_2m_max,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "16",
    });
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal: AbortSignal.timeout(2500) });
      if (response.ok) {
        const data = await response.json();
        const forecasts = Array.isArray(data) ? data : [data];
        const byCoordinate = new Map([...coordinates.keys()].map((key, i) => [key, forecasts[i]?.daily]));
        for (const { day, lat, lng } of targets) {
          const forecast = byCoordinate.get(`${lat.toFixed(1)},${lng.toFixed(1)}`);
          const index = forecast?.time?.indexOf(day.date);
          const celsius = forecast?.temperature_2m_max?.[index];
          if (typeof celsius !== "number" || !Number.isFinite(celsius)) continue;
          const precipitation = forecast.precipitation_probability_max?.[index];
          day.weather = {
            summary: condition(forecast.weather_code?.[index]),
            source: "open-meteo",
            temperatureC: Math.round(celsius),
            temperatureF: Math.round(celsius * 1.8 + 32),
            precipitationChance: typeof precipitation === "number" ? precipitation : undefined,
          };
        }
      }
    } catch {
      // Forecasts are optional and never prevent an itinerary from loading.
    }
  }
  return { ...trip, itinerary, weatherSummary: itinerary.some(day => day.weather) ? "Forecast available for upcoming dates" : undefined };
}
