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

async function readLocalStore(): Promise<StoredVenture[]> {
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

// No demo presets: start with an empty saved trips list.
  return [];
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
  const all = await readLocalStore();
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
  const all = await readLocalStore();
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
  const all = await readLocalStore();
  const next = all.filter((v) => !(v.id === id && v.userId === userId));
  if (next.length === all.length) {
    return false;
  }
  await writeLocalStore(next);
  return true;
}
