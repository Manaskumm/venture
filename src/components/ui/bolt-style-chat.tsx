"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  Compass,
  Plane,
  SlidersHorizontal,
} from "lucide-react";
import { AuthAvatar } from "@/components/AuthProvider";
import { GlobePolaroids } from "./cobe-globe-polaroids";

interface BoltChatProps {
  onSend?: (message: string) => void;
  onOpenSettings?: () => void;
}

type TripBasics = {
  origin: string;
  destination: string;
  dates: string;
  travelers: string;
  budget: string;
  pace: string;
  requests: string;
};

const emptyTrip: TripBasics = {
  origin: "",
  destination: "",
  dates: "",
  travelers: "",
  budget: "",
  pace: "",
  requests: "",
};

export function BoltStyleChat({ onSend, onOpenSettings }: BoltChatProps) {
  const [manualPrompt, setManualPrompt] = useState("");
  const [showTripBasics, setShowTripBasics] = useState(false);
  const [trip, setTrip] = useState<TripBasics>(emptyTrip);

  const updateTrip = (field: keyof TripBasics, value: string) => {
    setTrip((current) => ({ ...current, [field]: value }));
  };

  const hasTripBasics =
    trip.origin.trim() ||
    trip.destination.trim() ||
    trip.dates.trim() ||
    trip.travelers.trim() ||
    trip.budget.trim() ||
    trip.pace.trim() ||
    trip.requests.trim();

  const buildPrompt = () => {
    const lines = [
      manualPrompt.trim(),
      hasTripBasics && "Trip basics:",
      trip.origin.trim() && `Origin: ${trip.origin.trim()}`,
      trip.destination.trim() && `Destination: ${trip.destination.trim()}`,
      trip.dates.trim() && `Dates or duration: ${trip.dates.trim()}`,
      trip.travelers.trim() && `Travelers: ${trip.travelers.trim()}`,
      trip.budget.trim() && `Budget: ${trip.budget.trim()}`,
      trip.pace.trim() && `Pace: ${trip.pace.trim()}`,
      trip.requests.trim() && `Special requests: ${trip.requests.trim()}`,
    ].filter(Boolean);

    return lines.join("\n");
  };

  const canSubmit = manualPrompt.trim().length > 0 || Boolean(hasTripBasics);

  const submit = () => {
    if (!canSubmit) return;
    onSend?.(buildPrompt());
  };

  return (
    <div className="relative h-full overflow-y-auto overflow-x-hidden scrollbar-hide bg-[#0B0D10] text-[#F3F4F6]">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 50% at 25% 20%, rgba(59, 130, 246, 0.08), transparent 60%), radial-gradient(ellipse 60% 45% at 80% 80%, rgba(229, 201, 160, 0.05), transparent 60%)",
        }}
      />

      <header className="relative z-20 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-4 sm:px-5 sm:py-5 md:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#151922] text-[#E5C9A0]">
            <Compass className="h-4 w-4" />
          </div>
          <span className="font-serif text-xl tracking-tight text-white">Venture</span>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-2 sm:gap-2.5">
          <Link
            href="/ventures"
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#151922] px-2.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-[#1b202b] hover:text-white sm:px-3.5"
          >
            <Bookmark className="h-3.5 w-3.5 text-[#E5C9A0]" />
            Saved Trips
          </Link>
          <AuthAvatar sizeClass="w-8 h-8 rounded-lg" onDemoClick={onOpenSettings} />
        </div>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] w-full max-w-7xl items-start gap-6 lg:gap-8 px-4 pb-12 pt-2 sm:px-6 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.82fr)] overflow-x-hidden">
        <section className="relative min-w-0 flex flex-col justify-between py-2 overflow-hidden">
          <div className="relative z-10 max-w-xl pt-2">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#141820] px-3 py-1 text-xs font-medium text-zinc-300">
              <Plane className="h-3.5 w-3.5 text-[#E5C9A0]" />
              <span>Live Google Flights, stays, and route mapping</span>
            </div>

            <h1 className="font-serif text-4xl font-normal leading-[1.06] tracking-[-0.025em] text-white sm:text-6xl">
              Where will you <span className="italic text-[#E5C9A0]">venture</span> next?
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
              Share your destination, rough dates, and travel style. Venture builds a day-by-day route with real flight fares, hotel options, and an interactive map.
            </p>
          </div>

          <div className="pointer-events-none relative mx-auto mt-8 hidden h-[340px] w-[340px] xl:h-[430px] xl:w-[430px] opacity-95 lg:block">
            <GlobePolaroids className="h-full w-full" speed={0.0018} />
          </div>

          <div className="relative mx-auto mt-16 h-[220px] w-[220px] sm:mt-14 sm:h-[260px] sm:w-[260px] lg:hidden">
            <GlobePolaroids className="h-full w-full" speed={0.0018} />
          </div>
        </section>

        <section className="min-w-0 w-full rounded-2xl border border-white/[0.09] bg-[#13161C]/95 p-4 sm:p-6 shadow-xl shadow-black/40 backdrop-blur-xl overflow-hidden">
          <div className="mb-4">
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Plan a new trip
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Write freely below or expand the structured fields.
            </p>
          </div>

          <label className="block">
            <textarea
              value={manualPrompt}
              onChange={(e) => setManualPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Where are you going, and what would you like from the trip?"
              className="min-h-32 w-full resize-none rounded-xl border border-white/[0.08] bg-[#0B0D10]/85 px-4 py-3.5 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-500 focus:border-blue-500/60"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowTripBasics((current) => !current)}
            className="mt-3 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-left transition hover:border-white/15 hover:bg-white/[0.05]"
          >
            <span className="flex items-center gap-2 text-xs font-medium text-zinc-300">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#E5C9A0]" />
              Structured trip details
            </span>
            <ChevronDown
              className={`h-4 w-4 text-zinc-500 transition ${
                showTripBasics ? "rotate-180" : ""
              }`}
            />
          </button>

          {showTripBasics ? (
            <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#0B0D10]/60 p-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <TripInput
                  label="Origin"
                  value={trip.origin}
                  placeholder="Departure city or airport"
                  onChange={(value) => updateTrip("origin", value)}
                />
                <TripInput
                  label="Destination"
                  value={trip.destination}
                  placeholder="City, region, or country"
                  onChange={(value) => updateTrip("destination", value)}
                />
                <TripInput
                  label="Dates or duration"
                  value={trip.dates}
                  placeholder="Travel dates or length"
                  onChange={(value) => updateTrip("dates", value)}
                />
                <TripInput
                  label="Travelers"
                  value={trip.travelers}
                  placeholder="Group size"
                  onChange={(value) => updateTrip("travelers", value)}
                />
                <div className="sm:col-span-2">
                  <TripInput
                    label="Budget"
                    value={trip.budget}
                    placeholder="Budget and currency"
                    onChange={(value) => updateTrip("budget", value)}
                  />
                </div>
              </div>

              <div className="mt-3">
                <TripInput label="Pace" value={trip.pace} placeholder="Describe your preferred pace" onChange={(value) => updateTrip("pace", value)} />
              </div>

              <label className="mt-3 block space-y-1.5">
                <span className="text-xs font-medium text-zinc-400">
                  Preferences &amp; notes
                </span>
                <textarea
                  value={trip.requests}
                  onChange={(e) => updateTrip("requests", e.target.value)}
                  placeholder="Dietary needs, hotel style, mobility requirements, must-see places..."
                  className="min-h-18 w-full resize-none rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-sm leading-5 text-white placeholder-zinc-600 outline-none transition focus:border-blue-500/60"
                />
              </label>
            </div>
          ) : null}

          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Start planning
            <ArrowRight className="h-4 w-4" />
          </button>

        </section>
      </main>
    </div>
  );
}

function TripInput({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-xs font-medium text-zinc-400">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-blue-500/60"
      />
    </label>
  );
}
