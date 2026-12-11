"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Clock,
  ExternalLink,
  Hotel,
  Loader2,
  Plane,
  Search,
  Star,
  X,
} from "lucide-react";
import type { FlightOption, HotelOption, TripData } from "@/context/TripContext";
import { ensureCheckoutAfterCheckin, ensureFutureDate } from "@/lib/serpapi-travel";

interface TravelOptionsDrawerProps {
  isOpen: boolean;
  initialTab: "flights" | "hotels";
  tripData: TripData;
  onClose: () => void;
  onSelectFlight: (flight: FlightOption) => void;
  onSelectHotel: (hotel: HotelOption) => void;
  onUpdateOptions: (updates: Partial<Pick<TripData, "flightOptions" | "hotelOptions">>) => void;
}

function formatDuration(minutes: number) {
  if (!minutes) return "—";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hrs}h ${mins}m`;
}

export function TravelOptionsDrawer(props: TravelOptionsDrawerProps) {
  return (
    <AnimatePresence>
      {props.isOpen && (
        <TravelOptionsDrawerBody
          key={`${props.initialTab}-${props.tripData.destination}-${props.tripData.startDate || ""}`}
          {...props}
        />
      )}
    </AnimatePresence>
  );
}

function TravelOptionsDrawerBody({
  isOpen,
  initialTab,
  tripData,
  onClose,
  onSelectFlight,
  onSelectHotel,
  onUpdateOptions,
}: TravelOptionsDrawerProps) {
  const [tab, setTab] = useState<"flights" | "hotels">(initialTab);
  const [origin, setOrigin] = useState(tripData.originCode || "");
  const [destCode, setDestCode] = useState(tripData.destinationCode || "");
  const [departDate, setDepartDate] = useState(() =>
    ensureFutureDate(tripData.startDate || "", 21)
  );
  const [returnDate, setReturnDate] = useState("");
  const [travelClass, setTravelClass] = useState("Economy");
  const [hotelLocation, setHotelLocation] = useState(tripData.destination || "");
  const [checkOutDate, setCheckOutDate] = useState(() => {
    const start = ensureFutureDate(tripData.startDate || "", 21);
    return ensureCheckoutAfterCheckin(start, "");
  });
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const flights = tripData.flightOptions || [];
  const hotels = tripData.hotelOptions || [];
  const currencySymbol = tripData.currencySymbol || "$";

  const runLiveSearch = async () => {
    setIsSearching(true);
    setSearchError(null);
    try {
      const payload =
        tab === "flights"
          ? {
              type: "flights",
              origin,
              destination: destCode,
              date: departDate,
              returnDate: returnDate || undefined,
              adults: tripData.travelers || 2,
              travelClass,
              currency: tripData.currencyCode || "USD",
            }
          : {
              type: "hotels",
              location: hotelLocation,
              checkInDate: departDate,
              checkOutDate,
              adults: tripData.travelers || 2,
              currency: tripData.currencyCode || "USD",
            };

      const res = await fetch("/api/travel/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Live search failed.");
      }

      if (tab === "flights") {
        onUpdateOptions({ flightOptions: data.options || [] });
      } else {
        onUpdateOptions({ hotelOptions: data.options || [] });
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Live search unavailable.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[520] flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ x: "100%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 30, stiffness: 280 }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-white/[0.08] bg-[#111419] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-medium text-[#E5C9A0]">Google Flights &amp; Hotels</p>
            <h2 className="font-serif text-2xl tracking-tight text-white">
              Compare live options
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-white/10 bg-white/[0.04] p-2 text-zinc-400 transition hover:text-white"
            aria-label="Close live comparison drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/[0.08] bg-[#0B0D10]/60 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setTab("flights")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              tab === "flights"
                ? "bg-blue-600 text-white"
                : "bg-white/[0.04] text-zinc-400 hover:text-white"
            }`}
          >
            <Plane className="h-3.5 w-3.5" />
            <span>Flights</span>
            <span className="font-mono text-[11px] opacity-80">({flights.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("hotels")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              tab === "hotels"
                ? "bg-blue-600 text-white"
                : "bg-white/[0.04] text-zinc-400 hover:text-white"
            }`}
          >
            <Hotel className="h-3.5 w-3.5" />
            <span>Hotels</span>
            <span className="font-mono text-[11px] opacity-80">({hotels.length})</span>
          </button>
        </div>

        {/* Live Search Controls */}
        <div className="border-b border-white/[0.08] bg-[#151921] px-4 py-4 sm:px-6">
          {tab === "flights" ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-zinc-400">From</span>
                <input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                  maxLength={3}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10]/80 px-3 font-mono text-xs font-medium text-white uppercase outline-none focus:border-blue-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-zinc-400">To</span>
                <input
                  value={destCode}
                  onChange={(e) => setDestCode(e.target.value.toUpperCase())}
                  maxLength={3}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10]/80 px-3 font-mono text-xs font-medium text-white uppercase outline-none focus:border-blue-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-zinc-400">Depart</span>
                <input
                  type="date"
                  value={departDate}
                  onChange={(e) => setDepartDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10]/80 px-2 font-mono text-xs text-white outline-none focus:border-blue-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-zinc-400">Return</span>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10]/80 px-2 font-mono text-xs text-white outline-none focus:border-blue-500"
                />
              </label>
              <div className="col-span-2 sm:col-span-1 flex items-end">
                <button
                  type="button"
                  disabled={isSearching}
                  onClick={runLiveSearch}
                  className="h-9 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition disabled:opacity-50"
                >
                  {isSearching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  Search
                </button>
              </div>
              <div className="col-span-2 sm:col-span-5 flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-medium text-zinc-500 mr-1">Cabin:</span>
                {["Economy", "Premium Economy", "Business", "First"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTravelClass(c)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      travelClass === c
                        ? "bg-blue-500/20 text-blue-200 border border-blue-400/40"
                        : "bg-white/[0.04] text-zinc-400 hover:text-white border border-transparent"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-zinc-400">Location</span>
                <input
                  value={hotelLocation}
                  onChange={(e) => setHotelLocation(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10]/80 px-3 text-xs text-white outline-none focus:border-blue-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-zinc-400">Check-in</span>
                <input
                  type="date"
                  value={departDate}
                  onChange={(e) => setDepartDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10]/80 px-2 font-mono text-xs text-white outline-none focus:border-blue-500"
                />
              </label>
              <div className="flex items-end gap-2">
                <label className="space-y-1 flex-1">
                  <span className="text-[11px] font-medium text-zinc-400">Check-out</span>
                  <input
                    type="date"
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10]/80 px-2 font-mono text-xs text-white outline-none focus:border-blue-500"
                  />
                </label>
                <button
                  type="button"
                  disabled={isSearching}
                  onClick={runLiveSearch}
                  className="h-9 px-3 inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition disabled:opacity-50"
                  aria-label="Search live hotels"
                >
                  {isSearching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          )}

          {searchError && (
            <p className="mt-2.5 rounded-lg border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 wrap-anywhere">
              {searchError}
            </p>
          )}
        </div>

        {/* Results List */}
        <div className="flex-1 space-y-3 p-4 sm:p-6">
          {tab === "flights" ? (
            flights.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-8 text-center">
                <Plane className="h-7 w-7 text-[#E5C9A0] mx-auto mb-3" />
                <p className="text-sm font-medium text-white">Search live Google Flights</p>
                <p className="text-xs text-zinc-400 mt-1">
                  Click Search above to pull live airlines, timings, and fares for {origin} →{" "}
                  {destCode}.
                </p>
              </div>
            ) : (
              flights.map((flight) => {
                const isPicked = selectedFlightId === flight.id;
                return (
                  <div
                    key={flight.id}
                    className={`rounded-xl border p-4 transition ${
                      isPicked
                        ? "border-blue-500/60 bg-blue-500/[0.08]"
                        : "border-white/[0.08] bg-[#161A22] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {flight.airlineLogo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={flight.airlineLogo}
                            alt={flight.airline}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                            className="h-8 w-8 rounded-lg bg-white/10 object-contain p-1 shrink-0"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-[#E5C9A0] shrink-0">
                            <Plane className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white break-words">
                            {flight.airline}{" "}
                            <span className="font-mono text-xs font-normal text-zinc-400">
                              {flight.flightNumber}
                            </span>
                          </p>
                          <p className="font-mono text-xs text-zinc-400 mt-0.5 tabular-nums break-words">
                            {flight.departureAirport} {flight.departureTime} →{" "}
                            {flight.arrivalAirport} {flight.arrivalTime}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-base font-semibold text-white tabular-nums">
                          {currencySymbol}
                          {flight.price.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-zinc-400">{flight.travelClass}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.07]">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300 min-w-0">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="h-3 w-3 text-zinc-400" />
                          {formatDuration(flight.durationMinutes)}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                            flight.stops === 0
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {flight.stops === 0
                            ? "Nonstop"
                            : `${flight.stops} stop${flight.stops > 1 ? "s" : ""}`}
                        </span>
                        {flight.layoverSummary && (
                          <span className="text-[11px] text-zinc-400">
                            via {flight.layoverSummary}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={flight.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]"
                        >
                          Google Flights <ExternalLink className="h-3 w-3 text-zinc-400" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFlightId(flight.id);
                            onSelectFlight(flight);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-1.5 text-xs font-semibold text-white transition"
                        >
                          {isPicked && <Check className="h-3 w-3" />}
                          {isPicked ? "Selected" : "Use in trip"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : hotels.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-8 text-center">
              <Hotel className="h-7 w-7 text-[#E5C9A0] mx-auto mb-3" />
              <p className="text-sm font-medium text-white">Search live Google Hotels</p>
              <p className="text-xs text-zinc-400 mt-1">
                Click Search above to pull live nightly rates, reviews, and map coordinates for{" "}
                {hotelLocation}.
              </p>
            </div>
          ) : (
            hotels.map((hotel) => {
              const isPicked = selectedHotelId === hotel.id;
              return (
                <div
                  key={hotel.id}
                  className={`rounded-xl border p-4 transition ${
                    isPicked
                      ? "border-blue-500/60 bg-blue-500/[0.08]"
                      : "border-white/[0.08] bg-[#161A22] hover:border-white/20"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row gap-4 min-w-0">
                    {hotel.thumbnail && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={hotel.thumbnail}
                        alt={hotel.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="h-24 w-full sm:h-20 sm:w-24 rounded-lg object-cover shrink-0 border border-white/10"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-white wrap-anywhere">
                            {hotel.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-zinc-400">
                            {hotel.starRating && (
                              <span className="font-mono">{hotel.starRating}★</span>
                            )}
                            {hotel.userRating && (
                              <span className="inline-flex items-center gap-1 text-[#E5C9A0] font-medium font-mono">
                                <Star className="h-3 w-3 fill-[#E5C9A0]" />
                                {hotel.userRating}
                              </span>
                            )}
                            {hotel.reviews && (
                              <span className="tabular-nums">
                                ({hotel.reviews.toLocaleString()})
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-base font-semibold text-white tabular-nums">
                            {currencySymbol}
                            {(hotel.totalRate || hotel.ratePerNight).toLocaleString()}
                          </p>
                          {hotel.ratePerNight > 0 && (
                            <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                              {currencySymbol}
                              {hotel.ratePerNight}/night
                            </p>
                          )}
                        </div>
                      </div>

                      {hotel.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {hotel.amenities.map((a) => (
                            <span
                              key={a}
                              className="rounded-md bg-white/[0.04] border border-white/[0.07] px-2 py-0.5 text-[11px] text-zinc-300"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-2 pt-3 border-t border-white/[0.07]">
                    <a
                      href={hotel.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]"
                    >
                      Google Hotels <ExternalLink className="h-3 w-3 text-zinc-400" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedHotelId(hotel.id);
                        onSelectHotel(hotel);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-1.5 text-xs font-semibold text-white transition"
                    >
                      {isPicked && <Check className="h-3 w-3" />}
                      {isPicked ? "Selected" : "Use in trip"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
