"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  Compass,
  ExternalLink,
  MapPin,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AuthAvatar } from "@/components/AuthProvider";
import { RayBackground } from "@/components/ui/ray-background";
import { useTrip } from "@/context/TripContext";
import type { DayPlan, TripData } from "@/context/TripContext";
import { clearLegacyEstimatePins } from "@/lib/itinerary-results";

type VentureSummary = {
  id: string;
  destination: string;
  duration: number;
  totalEstimatedCost: number;
  currencySymbol?: string | null;
  currencyCode?: string | null;
  mapQuery?: string | null;
  weatherSummary?: string | null;
  startDate?: string | null;
  itinerary?: DayPlan[] | null;
  createdAt: string;
};

function inferCurrency(venture: VentureSummary) {
  const text = `${venture.destination} ${venture.mapQuery || ""} ${
    venture.weatherSummary || ""
  } ${JSON.stringify(venture.itinerary || [])}`.toLowerCase();

  if (venture.currencySymbol || venture.currencyCode) {
    return {
      symbol: venture.currencySymbol || "",
      code: venture.currencyCode || "",
    };
  }

  if (
    text.includes("india") ||
    text.includes("inr") ||
    text.includes("rupee") ||
    text.includes("\u20b9")
  ) {
    return { symbol: "\u20b9", code: "INR" };
  }

  if (venture.totalEstimatedCost >= 1_000_000) {
    return { symbol: "\u20b9", code: "INR" };
  }

  return { symbol: "$", code: "USD" };
}

function formatVentureCost(venture: VentureSummary) {
  const currency = inferCurrency(venture);
  const amount = venture.totalEstimatedCost.toLocaleString();

  if (currency.symbol) {
    return `${currency.symbol}${amount}`;
  }

  return `${currency.code} ${amount}`.trim();
}

export default function VenturesPage() {
  const [ventures, setVentures] = useState<VentureSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { setTripData, setMapFocusQuery } = useTrip();
  const router = useRouter();

  const loadVentures = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/ventures/list");
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Unable to load saved ventures.");
      }
      setVentures(Array.isArray(data) ? data : []);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load saved ventures.";
      setLoadError(message);
      setVentures([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/ventures/list")
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Unable to load saved ventures.");
        }
        return Array.isArray(data) ? data : [];
      })
      .then((list) => {
        if (!active) return;
        setVentures(list);
      })
      .catch((error) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : "Unable to load saved ventures.";
        setLoadError(message);
        setVentures([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openVenture = (venture: VentureSummary) => {
    const currency = inferCurrency(venture);
    const trip: TripData = {
      destination: venture.destination,
      duration: venture.duration,
      startDate: venture.startDate || undefined,
      totalEstimatedCost: venture.totalEstimatedCost,
      itinerary: venture.itinerary || [],
      mapQuery: venture.mapQuery || venture.destination,
      weatherSummary: venture.weatherSummary || undefined,
      currencySymbol: currency.symbol,
      currencyCode: currency.code,
    };

    const safeTrip = clearLegacyEstimatePins(trip);
    setTripData(safeTrip);
    setMapFocusQuery(null);
    window.sessionStorage.setItem("venture.openTrip", JSON.stringify(safeTrip));
    router.push("/planner");
  };

  const deleteVenture = async (ventureId: string) => {
    if (deletingId) return;

    setDeletingId(ventureId);
    try {
      const response = await fetch(`/api/ventures/${ventureId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Unable to delete venture.");
      }

      setVentures((current) =>
        current.filter((venture) => venture.id !== ventureId)
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to delete venture.";
      setLoadError(message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6] font-sans relative overflow-x-hidden">
      <RayBackground />

      <div className="relative z-10 p-6 md:p-10">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4 mb-12">
          <div className="flex items-center gap-4">
            <Link
              href="/planner"
              className="p-2.5 rounded-xl bg-[#13161C] hover:bg-[#191E26] border border-white/10 transition"
              aria-label="Back to planner"
            >
              <ChevronLeft className="w-5 h-5 text-zinc-300" />
            </Link>
            <div>
              <h1 className="text-3xl md:text-4xl font-serif tracking-tight text-white">
                Saved trips
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                Reopen or manage your archived itineraries
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/planner"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white transition"
            >
              <Plus className="w-3.5 h-3.5" />
              New trip
            </Link>
            <AuthAvatar sizeClass="w-9 h-9 rounded-lg" />
          </div>
        </div>

        {loadError && (
          <div className="mx-auto mb-8 flex max-w-6xl flex-wrap items-center justify-between gap-4 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3.5 text-sm text-red-200">
            <div className="flex min-w-0 items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <span className="min-w-0 wrap-anywhere">{loadError}</span>
            </div>
            <button
              onClick={loadVentures}
              className="rounded-lg bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              Retry
            </button>
          </div>
        )}

        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            [1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[340px] rounded-2xl bg-white/[0.03] animate-pulse border border-white/[0.06]"
              />
            ))
          ) : ventures.length === 0 ? (
            <div className="col-span-full py-24 text-center rounded-2xl bg-[#13161C]/80 border border-white/[0.08]">
              <div className="w-14 h-14 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto mb-5 text-[#E5C9A0]">
                <MapPin className="w-6 h-6" />
              </div>
              <p className="text-base font-medium text-white">No saved trips yet</p>
              <p className="text-xs text-zinc-400 mt-1">
                Build an itinerary in the planner and save it here for quick access.
              </p>
              <Link
                href="/planner"
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
              >
                Plan a trip
              </Link>
            </div>
          ) : (
            ventures.map((venture, idx) => {
              const stopCount = (venture.itinerary || []).reduce(
                (acc, day) => acc + (day.activities?.length || 0),
                0
              );

              return (
                <motion.div
                  key={venture.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative rounded-2xl bg-[#13161C] border border-white/[0.08] hover:border-white/20 transition-all duration-300 shadow-lg shadow-black/25"
                >
                  <div className="p-6 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-5">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[#E5C9A0] flex items-center justify-center">
                        <Compass className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {new Date(venture.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="font-serif text-2xl tracking-tight text-white wrap-anywhere transition-colors group-hover:text-[#E5C9A0]">
                      {venture.destination}
                    </h3>
                    <p className="mb-5 mt-1 text-xs text-zinc-400 wrap-anywhere">
                      {venture.weatherSummary
                        ? `${venture.weatherSummary} · ${stopCount} stops`
                        : `${stopCount} planned stops`}
                    </p>

                    <div className="space-y-2.5 flex-1">
                      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B0D10]/60 border border-white/[0.06]">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs text-zinc-400">Duration</span>
                        </div>
                        <span className="font-mono text-xs font-medium text-white tabular-nums">
                          {venture.duration} days
                        </span>
                      </div>

                      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B0D10]/60 border border-white/[0.06]">
                        <div className="flex items-center gap-2.5">
                          <Wallet className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs text-zinc-400">Estimated total</span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                          {formatVentureCost(venture)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/[0.07] flex gap-2.5">
                      <button
                        onClick={() => openVenture(venture)}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.06] hover:bg-blue-600 text-white text-xs font-medium transition"
                      >
                        Open itinerary <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteVenture(venture.id)}
                        disabled={deletingId === venture.id}
                        className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-red-500/15 hover:text-red-400 text-zinc-500 transition disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Delete ${venture.destination}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
