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

function pastSeasonalDate(isoDate: string, today: string): string | null {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  let year = Number(match[1]) - 1;
  const monthDay = `${match[2]}-${match[3]}`;
  while (`${year}-${monthDay}` >= today && year > 1950) {
    year -= 1;
  }
  return `${year}-${monthDay}`;
}

export async function addTripWeather(trip: TripData): Promise<TripData> {
  const itinerary = trip.itinerary.map(day => ({ ...day, weather: undefined as DayPlan["weather"] }));
  const today = new Date().toISOString().slice(0, 10);
  const limit = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);

  const forecastTargets: Array<{ day: DayPlan; lat: number; lng: number }> = [];
  const seasonalTargets: Array<{ day: DayPlan; lat: number; lng: number; archiveDate: string }> = [];

  for (const day of itinerary) {
    if (!day.date || day.date < today) continue;
    const activity = day.activities.find(stop => stop.type !== "flight" && stop.lat != null && stop.lng != null);
    if (!activity) continue;
    if (day.date <= limit) {
      forecastTargets.push({ day, lat: activity.lat!, lng: activity.lng! });
    } else {
      const archiveDate = pastSeasonalDate(day.date, today);
      if (archiveDate) {
        seasonalTargets.push({ day, lat: activity.lat!, lng: activity.lng!, archiveDate });
      }
    }
  }

  if (forecastTargets.length) {
    const coordinates = new Map(forecastTargets.map(target => [`${target.lat.toFixed(1)},${target.lng.toFixed(1)}`, target]));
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
        for (const { day, lat, lng } of forecastTargets) {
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

  if (seasonalTargets.length) {
    const startArchive = seasonalTargets.map(t => t.archiveDate).sort()[0];
    const endArchive = seasonalTargets.map(t => t.archiveDate).sort().at(-1)!;
    const primary = seasonalTargets[0];
    const query = new URLSearchParams({
      latitude: primary.lat.toFixed(1),
      longitude: primary.lng.toFixed(1),
      start_date: startArchive,
      end_date: endArchive,
      daily: "weather_code,temperature_2m_max,precipitation_sum",
      timezone: "auto",
    });
    try {
      const response = await fetch(`https://archive-api.open-meteo.com/v1/archive?${query}`, { signal: AbortSignal.timeout(3000) });
      if (response.ok) {
        const data = await response.json();
        const daily = data?.daily;
        for (const { day, archiveDate } of seasonalTargets) {
          const index = daily?.time?.indexOf(archiveDate);
          if (index == null || index < 0) continue;
          const celsius = daily?.temperature_2m_max?.[index];
          if (typeof celsius !== "number" || !Number.isFinite(celsius)) continue;
          const precipMm = Number(daily?.precipitation_sum?.[index] ?? 0);
          day.weather = {
            summary: `${condition(daily?.weather_code?.[index])} (seasonal)`,
            source: "open-meteo",
            temperatureC: Math.round(celsius),
            temperatureF: Math.round(celsius * 1.8 + 32),
            precipitationChance: precipMm > 2 ? 60 : precipMm > 0.2 ? 25 : 10,
          };
        }
      }
    } catch {
      // Seasonal weather is optional.
    }
  }

  const hasForecast = forecastTargets.some(t => Boolean(t.day.weather));
  const hasWeather = itinerary.some(day => day.weather);
  return {
    ...trip,
    itinerary,
    weatherSummary: hasWeather
      ? hasForecast
        ? "Live forecast via Open-Meteo"
        : "Seasonal outlook via Open-Meteo"
      : undefined,
  };
}
