import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import type { DayPlan } from "@/context/TripContext";

export interface StoredVenture {
  id: string;
  userId: string;
  destination: string;
  duration: number;
  totalEstimatedCost: number;
  currencySymbol: string | null;
  currencyCode: string | null;
  mapQuery: string | null;
  weatherSummary: string | null;
  itinerary: DayPlan[];
  createdAt: string;
  updatedAt: string;
}

export interface SaveVentureInput {
  destination?: unknown;
  duration?: unknown;
  totalEstimatedCost?: unknown;
  currencySymbol?: unknown;
  currencyCode?: unknown;
  mapQuery?: unknown;
  weatherSummary?: unknown;
  itinerary?: unknown;
}

function getSeedVentures(userId: string): StoredVenture[] {
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 86400_000).toISOString();
  const sixDaysAgo = new Date(now.getTime() - 6 * 86400_000).toISOString();

  return [
    {
      id: "demo-kyoto-tokyo",
      userId,
      destination: "Tokyo & Kyoto, Japan",
      duration: 4,
      totalEstimatedCost: 4250,
      currencySymbol: "$",
      currencyCode: "USD",
      mapQuery: "Tokyo, Japan",
      weatherSummary: "Crisp autumn skies · 19°C",
      createdAt: threeDaysAgo,
      updatedAt: threeDaysAgo,
      itinerary: [
        {
          day: 1,
          label: "Shibuya Arrival",
          date: "2026-10-12",
          weather: { summary: "Clear & crisp", temperatureC: 20, temperatureF: 68, precipitationChance: 10 },
          activities: [
            {
              time: "14:15",
              name: "Arrival Flight (JFK → HND)",
              description: "Nonstop international arrival into Haneda Airport. Pick up Suica IC card and Narita/Haneda Express transfer.",
              type: "flight",
              locationQuery: "Haneda Airport, Tokyo",
              lat: 35.5494,
              lng: 139.7798,
              estimatedCost: 1180,
              rating: 4.7,
              bookingUrl: "https://www.google.com/travel/flights/search?q=flights+from+JFK+to+HND",
            },
            {
              time: "16:30",
              name: "TRUNK(HOTEL) Yoyogi Park",
              description: "Design-forward boutique stay overlooking Yoyogi Park with calm minimalist suites and easy metro access.",
              type: "hotel",
              locationQuery: "TRUNK HOTEL Yoyogi Park, Tokyo",
              lat: 35.6675,
              lng: 139.6914,
              estimatedCost: 390,
              rating: 4.8,
              bookingUrl: "https://www.google.com/travel/hotels/Tokyo",
            },
            {
              time: "19:30",
              name: "Omoide Yokocho & Shibuya Sky",
              description: "Evening skyline views from Shibuya Sky followed by yakitori tasting along historic lantern alleys.",
              type: "restaurant",
              locationQuery: "Shibuya Sky, Tokyo",
              lat: 35.6585,
              lng: 139.7022,
              estimatedCost: 95,
              rating: 4.8,
            },
          ],
        },
        {
          day: 2,
          label: "Tsukiji & Asakusa",
          date: "2026-10-13",
          weather: { summary: "Partly sunny", temperatureC: 21, temperatureF: 70, precipitationChance: 15 },
          activities: [
            {
              time: "08:30",
              name: "Tsukiji Outer Market Food Walk",
              description: "Morning tamagoyaki, matcha, and fresh sashimi stalls before crowds peak.",
              type: "restaurant",
              locationQuery: "Tsukiji Outer Market, Tokyo",
              lat: 35.6655,
              lng: 139.7707,
              estimatedCost: 65,
              rating: 4.7,
            },
            {
              time: "11:00",
              name: "Senso-ji Temple & Nakamise",
              description: "Tokyo's oldest Buddhist temple in Asakusa with artisan craft stalls and riverside views.",
              type: "attraction",
              locationQuery: "Senso-ji Temple, Tokyo",
              lat: 35.7148,
              lng: 139.7967,
              estimatedCost: 20,
              rating: 4.9,
            },
            {
              time: "17:30",
              name: "teamLab Planets TOKYO",
              description: "Immersive digital art museum in Toyosu with water and mirror installations.",
              type: "attraction",
              locationQuery: "teamLab Planets TOKYO",
              lat: 35.6491,
              lng: 139.7897,
              estimatedCost: 55,
              rating: 4.8,
            },
          ],
        },
        {
          day: 3,
          label: "Shinkansen to Kyoto",
          date: "2026-10-14",
          weather: { summary: "Sunny breeze", temperatureC: 19, temperatureF: 66, precipitationChance: 5 },
          activities: [
            {
              time: "09:00",
              name: "Nozomi Shinkansen to Kyoto",
              description: "High-speed bullet train from Tokyo Station to Kyoto with Mt. Fuji views on seat E.",
              type: "transport",
              locationQuery: "Kyoto Station, Japan",
              lat: 34.9858,
              lng: 135.7588,
              estimatedCost: 195,
              rating: 4.9,
            },
            {
              time: "13:30",
              name: "Fushimi Inari Taisha",
              description: "Hike the lower vermilion torii trails through cedar forest slopes.",
              type: "attraction",
              locationQuery: "Fushimi Inari Taisha, Kyoto",
              lat: 34.9671,
              lng: 135.7727,
              estimatedCost: 0,
              rating: 4.9,
            },
            {
              time: "19:00",
              name: "Gion Kaiseki Dinner",
              description: "Multi-course seasonal Kyoto kaiseki dining in a preserved wooden machiya townhouse.",
              type: "restaurant",
              locationQuery: "Gion Corner, Kyoto",
              lat: 35.0037,
              lng: 135.7756,
              estimatedCost: 160,
              rating: 4.8,
            },
          ],
        },
        {
          day: 4,
          label: "Arashiyama Bamboo",
          date: "2026-10-15",
          weather: { summary: "Golden sun", temperatureC: 18, temperatureF: 64, precipitationChance: 10 },
          activities: [
            {
              time: "07:30",
              name: "Arashiyama Bamboo Grove & Tenryu-ji",
              description: "Early morning stroll through towering bamboo stalks and UNESCO Zen landscape gardens.",
              type: "attraction",
              locationQuery: "Arashiyama Bamboo Grove, Kyoto",
              lat: 35.0168,
              lng: 135.6713,
              estimatedCost: 15,
              rating: 4.9,
            },
            {
              time: "12:30",
              name: "Nishiki Market Tasting",
              description: "Kyoto's historic covered food market for yuba, sesame treats, and Uji matcha.",
              type: "restaurant",
              locationQuery: "Nishiki Market, Kyoto",
              lat: 35.005,
              lng: 135.7649,
              estimatedCost: 50,
              rating: 4.7,
            },
            {
              time: "16:00",
              name: "Kiyomizu-dera Sunset Terrace",
              description: "Panoramic wooden stage overlooking autumn maples and Kyoto rooftops.",
              type: "attraction",
              locationQuery: "Kiyomizu-dera, Kyoto",
              lat: 34.9949,
              lng: 135.785,
              estimatedCost: 15,
              rating: 4.9,
            },
          ],
        },
      ],
    },
    {
      id: "demo-paris-riviera",
      userId,
      destination: "Paris, France",
      duration: 3,
      totalEstimatedCost: 3150,
      currencySymbol: "€",
      currencyCode: "EUR",
      mapQuery: "Paris, France",
      weatherSummary: "Mild & bright · 18°C",
      createdAt: sixDaysAgo,
      updatedAt: sixDaysAgo,
      itinerary: [
        {
          day: 1,
          label: "Left Bank Arrival",
          date: "2026-06-10",
          weather: { summary: "Mild sun", temperatureC: 21, temperatureF: 70, precipitationChance: 15 },
          activities: [
            {
              time: "11:00",
              name: "Flight to Paris (CDG)",
              description: "Morning arrival at Charles de Gaulle followed by RER B or taxi transfer to Saint-Germain.",
              type: "flight",
              locationQuery: "Charles de Gaulle Airport, Paris",
              lat: 49.0097,
              lng: 2.5479,
              estimatedCost: 780,
              rating: 4.6,
              bookingUrl: "https://www.google.com/travel/flights/search?q=flights+to+CDG",
            },
            {
              time: "14:00",
              name: "Hôtel Madame Rêve",
              description: "Boutique historic post-office hotel with rooftop gardens near the Louvre and Les Halles.",
              type: "hotel",
              locationQuery: "Hotel Madame Reve, Paris",
              lat: 48.8647,
              lng: 2.3442,
              estimatedCost: 420,
              rating: 4.8,
            },
            {
              time: "18:30",
              name: "Seine River Twilight Cruise",
              description: "Golden-hour architectural cruise past Notre-Dame, Musée d'Orsay, and the Eiffel Tower.",
              type: "attraction",
              locationQuery: "Eiffel Tower, Paris",
              lat: 48.8584,
              lng: 2.2945,
              estimatedCost: 45,
              rating: 4.8,
            },
          ],
        },
        {
          day: 2,
          label: "Louvre & Le Marais",
          date: "2026-06-11",
          weather: { summary: "Pleasant breeze", temperatureC: 22, temperatureF: 72, precipitationChance: 10 },
          activities: [
            {
              time: "09:00",
              name: "Louvre Museum Timed Entry",
              description: "Curated Denon and Richelieu wing route focusing on Renaissance masterpieces.",
              type: "attraction",
              locationQuery: "Louvre Museum, Paris",
              lat: 48.8606,
              lng: 2.3376,
              estimatedCost: 44,
              rating: 4.9,
            },
            {
              time: "13:00",
              name: "Le Marais Café & Place des Vosges",
              description: "Lunch in historic arcades followed by independent galleries and boulangerie stops.",
              type: "restaurant",
              locationQuery: "Place des Vosges, Paris",
              lat: 48.8556,
              lng: 2.3655,
              estimatedCost: 75,
              rating: 4.7,
            },
            {
              time: "19:30",
              name: "Bistro Paul Bert",
              description: "Classic Parisian bistro dinner in the 11th arrondissement.",
              type: "restaurant",
              locationQuery: "Bistro Paul Bert, Paris",
              lat: 48.8519,
              lng: 2.3852,
              estimatedCost: 130,
              rating: 4.8,
            },
          ],
        },
        {
          day: 3,
          label: "Montmartre & Orsay",
          date: "2026-06-12",
          weather: { summary: "Bright skies", temperatureC: 23, temperatureF: 73, precipitationChance: 5 },
          activities: [
            {
              time: "09:30",
              name: "Musée d'Orsay",
              description: "Impressionist masters inside the iconic Beaux-Arts railway station.",
              type: "attraction",
              locationQuery: "Musee d'Orsay, Paris",
              lat: 48.86,
              lng: 2.3266,
              estimatedCost: 32,
              rating: 4.9,
            },
            {
              time: "15:00",
              name: "Montmartre & Sacré-Cœur",
              description: "Hilltop cobblestone lanes, Place du Tertre artists, and panoramic city views.",
              type: "attraction",
              locationQuery: "Sacre-Coeur, Paris",
              lat: 48.8867,
              lng: 2.3431,
              estimatedCost: 0,
              rating: 4.8,
            },
          ],
        },
      ],
    },
  ];
}

async function resolveLocalStorePath(): Promise<string> {
  const primaryDir = path.join(process.cwd(), ".venture-data");
  const primaryFile = path.join(primaryDir, "ventures.json");

  try {
    await fs.mkdir(primaryDir, { recursive: true });
    return primaryFile;
  } catch {
    const fallbackDir = path.join(os.tmpdir(), "venture-data");
    await fs.mkdir(fallbackDir, { recursive: true });
    return path.join(fallbackDir, "ventures.json");
  }
}

async function readLocalStore(userId: string): Promise<StoredVenture[]> {
  const filePath = await resolveLocalStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as StoredVenture[];
    }
  } catch {
    // Seed initial showcase trips on first local run.
  }

  const seeded = getSeedVentures(userId);
  await writeLocalStore(seeded);
  return seeded;
}

async function writeLocalStore(ventures: StoredVenture[]): Promise<void> {
  const filePath = await resolveLocalStorePath();
  await fs.writeFile(filePath, JSON.stringify(ventures, null, 2), "utf8");
}

function normalizeCost(value: unknown): number {
  const num = Number(String(value ?? "0").replace(/[^\d.-]/g, ""));
  return Number.isFinite(num) ? Math.round(num) : 0;
}

function normalizeDuration(value: unknown): number {
  const num = parseInt(String(value ?? "1").replace(/[^\d.-]/g, ""), 10);
  return Number.isFinite(num) && num > 0 ? num : 1;
}

export async function listStoredVentures(userId: string): Promise<StoredVenture[]> {
  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.venture.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });

      return rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        destination: row.destination,
        duration: row.duration,
        totalEstimatedCost: row.totalEstimatedCost,
        currencySymbol: row.currencySymbol,
        currencyCode: row.currencyCode,
        mapQuery: row.mapQuery,
        weatherSummary: row.weatherSummary,
        itinerary: Array.isArray(row.itinerary) ? (row.itinerary as unknown as DayPlan[]) : [],
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }));
    } catch (error) {
      if (process.env.VERCEL === "1") throw new Error("Unable to load saved trips. Please try again.");
      console.warn("Prisma unavailable for listStoredVentures, using local fallback store:", error);
    }
  }

  if (process.env.VERCEL === "1") throw new Error("Saved trips require a configured database.");
  const all = await readLocalStore(userId);
  return all
    .filter((v) => v.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createStoredVenture(
  userId: string,
  input: SaveVentureInput
): Promise<{ id: string; storage: "postgres" | "local" }> {
  const destination = String(input.destination || "Unknown Destination");
  const duration = normalizeDuration(input.duration);
  const totalEstimatedCost = normalizeCost(input.totalEstimatedCost);
  const currencySymbol = input.currencySymbol ? String(input.currencySymbol) : null;
  const currencyCode = input.currencyCode ? String(input.currencyCode) : null;
  const mapQuery = input.mapQuery ? String(input.mapQuery) : null;
  const weatherSummary = input.weatherSummary ? String(input.weatherSummary) : null;
  const itinerary = Array.isArray(input.itinerary) ? (input.itinerary as DayPlan[]) : [];

  if (isDatabaseConfigured()) {
    try {
      const venture = await prisma.venture.create({
        data: {
          userId,
          destination,
          duration,
          totalEstimatedCost,
          currencySymbol,
          currencyCode,
          mapQuery,
          weatherSummary,
          itinerary: itinerary as unknown as Prisma.InputJsonValue,
        },
      });
      return { id: venture.id, storage: "postgres" };
    } catch (error) {
      if (process.env.VERCEL === "1") throw new Error("Unable to save your trip. Please try again.");
      console.warn("Prisma unavailable for createStoredVenture, using local fallback store:", error);
    }
  }

  if (process.env.VERCEL === "1") throw new Error("Saved trips require a configured database.");
  const all = await readLocalStore(userId);
  const now = new Date().toISOString();
  const id = `venture-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const record: StoredVenture = {
    id,
    userId,
    destination,
    duration,
    totalEstimatedCost,
    currencySymbol,
    currencyCode,
    mapQuery,
    weatherSummary,
    itinerary,
    createdAt: now,
    updatedAt: now,
  };

  await writeLocalStore([record, ...all]);
  return { id, storage: "local" };
}

export async function deleteStoredVenture(
  userId: string,
  id: string
): Promise<boolean> {
  if (isDatabaseConfigured()) {
    try {
      const result = await prisma.venture.deleteMany({
        where: { id, userId },
      });
      return result.count > 0;
    } catch (error) {
      if (process.env.VERCEL === "1") throw new Error("Unable to delete your trip. Please try again.");
      console.warn("Prisma unavailable for deleteStoredVenture, using local fallback store:", error);
    }
  }

  if (process.env.VERCEL === "1") throw new Error("Saved trips require a configured database.");
  const all = await readLocalStore(userId);
  const next = all.filter((v) => !(v.id === id && v.userId === userId));
  if (next.length === all.length) {
    return false;
  }
  await writeLocalStore(next);
  return true;
}
