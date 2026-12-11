"use client";

import TimelineRail from "@/components/ui/timeline-rail";
import { TripMap } from "@/components/ui/trip-map";
import { TravelOptionsDrawer } from "@/components/ui/travel-options-drawer";
import { AuthAvatar, AuthSignInWrapper, useAppAuth } from "@/components/AuthProvider";
import { useTrip } from "@/context/TripContext";
import type {
  FlightOption,
  HotelOption,
  TravelerProfile,
  TripData,
} from "@/context/TripContext";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";

import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  Bot,
  CalendarDays,
  CloudSun,
  Compass,
  ExternalLink,
  Hotel,
  Loader2,
  MessageSquare,
  Plane,
  Plus,
  SendHorizontal,
  Settings,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { BoltStyleChat } from "@/components/ui/bolt-style-chat";
import { AILoader } from "@/components/ui/ai-loader";
import { RayBackground } from "@/components/ui/ray-background";

type PlannerLayer = "chat" | "settings";
type VentureMessage = {
  role: "user" | "venture";
  content: string;
  readyToBuild?: boolean;
  tripBrief?: string;
};

const QUICK_REFINEMENTS = [
  "Make it more budget-friendly",
  "Slow down the pace",
  "Add a day",
  "Upgrade to luxury stays",
];

function LockedView({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
      <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-6">
        <Icon className="w-7 h-7 text-[#E5C9A0]" />
      </div>
      <h2 className="text-3xl font-serif tracking-tight mb-3 text-white">{title}</h2>
      <p className="text-zinc-400 text-sm max-w-sm leading-relaxed mb-8">{description}</p>

      <AuthSignInWrapper>
        <button className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition">
          Sign in to unlock
        </button>
      </AuthSignInWrapper>
    </div>
  );
}

function SettingsInput({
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
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#0B0D10]/70 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-blue-500/60"
      />
    </label>
  );
}

function SettingsSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-xs font-medium text-zinc-400">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#0B0D10]/85 px-3.5 text-sm text-white outline-none transition focus:border-blue-500/60"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SettingsTextArea({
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
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="min-h-24 w-full resize-none rounded-xl border border-white/[0.08] bg-[#0B0D10]/70 px-3.5 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-600 focus:border-blue-500/60"
      />
    </label>
  );
}

function parseLocalDate(dateText: string) {
  const match = dateText.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  const parsed = new Date(dateText);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatMonthDay(date: Date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function inferStartDate(tripData: TripData) {
  if (tripData.startDate) {
    const parsed = parseLocalDate(tripData.startDate);
    if (parsed) return parsed;
  }

  const firstDatedDay = tripData.itinerary.find((day) => day.date);
  if (firstDatedDay?.date) {
    const parsed = parseLocalDate(firstDatedDay.date);
    if (parsed) return parsed;
  }

  return new Date();
}

function getDayDate(tripData: TripData, dayNumber: number, dateText?: string) {
  if (dateText) {
    const parsed = parseLocalDate(dateText);
    if (parsed) return parsed;
  }

  return addDays(inferStartDate(tripData), Math.max(dayNumber - 1, 0));
}

function usesImperialWeather(tripData: TripData) {
  const placeText = `${tripData.destination} ${tripData.mapQuery} ${
    tripData.currencyCode || ""
  }`.toLowerCase();

  return [
    "united states",
    "usa",
    "u.s.",
    "america",
    "hawaii",
    "alaska",
    "puerto rico",
    "guam",
    "bahamas",
    "belize",
    "cayman",
    "liberia",
    "myanmar",
  ].some((token) => placeText.includes(token));
}

function WeatherBadge({
  tripData,
  day,
}: {
  tripData: TripData;
  day?: TripData["itinerary"][number];
}) {
  const weather = day?.weather;
  if (!weather) return <>{tripData.weatherSummary || "Weather estimate pending"}</>;

  const wantsImperial = usesImperialWeather(tripData);
  const tempF =
    weather.temperatureF ??
    (typeof weather.temperatureC === "number"
      ? Math.round((weather.temperatureC * 9) / 5 + 32)
      : undefined);
  const tempC =
    weather.temperatureC ??
    (typeof weather.temperatureF === "number"
      ? Math.round(((weather.temperatureF - 32) * 5) / 9)
      : undefined);

  const primaryTemp = wantsImperial
    ? typeof tempF === "number"
      ? `${tempF}°F`
      : ""
    : typeof tempC === "number"
      ? `${tempC}°C`
      : "";
  const altTemp = wantsImperial
    ? typeof tempC === "number"
      ? `${tempC}°C`
      : ""
    : typeof tempF === "number"
      ? `${tempF}°F`
      : "";

  const rain =
    typeof weather.precipitationChance === "number"
      ? `${weather.precipitationChance}% rain`
      : "";
  const baseText = [weather.summary, primaryTemp, rain].filter(Boolean).join(" · ");

  return (
    <span className="relative group cursor-help z-50">
      {baseText}
      {altTemp && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-[#13161C] text-white text-[10px] font-mono rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl border border-white/10">
          {altTemp}
        </span>
      )}
    </span>
  );
}

function StarRating({ rating }: { rating: number }) {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    let fillPct = "0%";
    if (rating >= i) {
      fillPct = "100%";
    } else if (rating > i - 1) {
      fillPct = `${Math.round((rating - (i - 1)) * 100)}%`;
    }

    const gradientId = `star-grad-${i}-${rating.toString().replace(".", "-")}`;

    stars.push(
      <svg key={i} viewBox="0 0 24 24" className="w-3 h-3" style={{ minWidth: "12px" }}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset={fillPct} stopColor="#e5c9a0" />
            <stop offset={fillPct} stopColor="#3f3f46" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${gradientId})`}
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        />
      </svg>
    );
  }
  return (
    <div className="flex items-center gap-[2px] ml-2" title={`${rating} stars`}>
      {stars}
    </div>
  );
}

export default function PlannerPage() {
  const { tripData, setTripData, mapFocusQuery, setMapFocusQuery, profile, setProfile } =
    useTrip();
  const router = useRouter();
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const ventureScrollRef = useRef<HTMLDivElement>(null);
  const discoveryInputRef = useRef<HTMLTextAreaElement>(null);
  const [activeDay, setActiveDay] = useState(1);
  const [isStarted, setIsStarted] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<VentureMessage[]>([]);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [activeLayer, setActiveLayer] = useState<PlannerLayer>("chat");
  const [isVentureOpen, setIsVentureOpen] = useState(false);
  const [ventureInput, setVentureInput] = useState("");
  const [ventureMessages, setVentureMessages] = useState<VentureMessage[]>([
    {
      role: "venture",
      content: "Hi, I'm Venture. How would you like to adjust this itinerary?",
    },
  ]);
  const [isRefiningTrip, setIsRefiningTrip] = useState(false);
  const [travelDrawerOpen, setTravelDrawerOpen] = useState(false);
  const [travelDrawerTab, setTravelDrawerTab] = useState<"flights" | "hotels">("flights");
  const { isSignedIn } = useAppAuth();

  const hasPlan = tripData.itinerary.length > 0 && tripData.itinerary[0].activities.length > 0;

  const returnToLanding = () => {
    setTripData({
      destination: "",
      duration: 0,
      totalEstimatedCost: 0,
      itinerary: [],
      mapQuery: "India",
    });
    setMapFocusQuery(null);
    setChatHistory([]);
    setIsStarted(false);
    setActiveLayer("chat");
    setGenerationError(null);
    setSaveStatus("idle");
    setIsVentureOpen(false);
    router.push("/");
  };

  useEffect(() => {
    const savedTrip = window.sessionStorage.getItem("venture.openTrip");
    if (!savedTrip) return;

    let timeoutId: number | undefined;

    try {
      const parsedTrip = JSON.parse(savedTrip) as TripData;
      if (parsedTrip.itinerary?.length) {
        timeoutId = window.setTimeout(() => {
          setTripData(parsedTrip);
          setMapFocusQuery(null);
          setActiveDay(1);
          setIsStarted(true);
          setActiveLayer("chat");
          setSaveStatus("idle");
        }, 0);
      }
    } catch {
      // Ignore malformed archive handoff data.
    } finally {
      window.sessionStorage.removeItem("venture.openTrip");
    }

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [setMapFocusQuery, setTripData]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatHistory, isGenerating]);

  useEffect(() => {
    if (ventureScrollRef.current) {
      ventureScrollRef.current.scrollTop = ventureScrollRef.current.scrollHeight;
    }
  }, [ventureMessages, isRefiningTrip]);

  useEffect(() => {
    if (!isVentureOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsVentureOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isVentureOpen]);

  const extractTripData = (replyText: string): TripData | null => {
    const jsonMatch =
      replyText.match(/```(?:json)?\s*([\s\S]*?)```/i) ||
      replyText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      return null;
    }

    try {
      const parsed = JSON.parse((jsonMatch[1] || jsonMatch[0]).trim()) as TripData;
      if (!parsed || !Array.isArray(parsed.itinerary) || parsed.itinerary.length === 0) {
        return null;
      }
      return parsed;
    } catch (e) {
      console.error("Venture: Failed to parse itinerary JSON.", e);
      return null;
    }
  };

  const stripJsonBlock = (replyText: string) =>
    replyText
      .replace(/```(?:json)?\s*[\s\S]*?```/gi, "")
      .replace(/\{[\s\S]*\}$/g, "")
      .trim();

  const googleFlightsSearchUrl = (query: string) =>
    `https://www.google.com/travel/flights/search?q=${encodeURIComponent(query)}`;

  const shouldBuildItinerary = (message: string) => {
    const text = message.toLowerCase().trim().replace(/[.!?]+$/, "");
    const hasExplicitGo =
      /^(?:please )?plan it(?: please)?$/.test(text) ||
      text === "build with estimates" ||
      text.includes("generate itinerary") ||
      text.includes("build my trip") ||
      text.includes("ready to plan") ||
      text.includes("show me the plan") ||
      text.includes("make the itinerary") ||
      text.includes("create the itinerary");

    const isConfirmation =
      text === "confirm" ||
      text === "yes" ||
      text === "yeah" ||
      text === "yep" ||
      text === "sure" ||
      text === "ok" ||
      text === "okay" ||
      text.includes("yes i am ready") ||
      text.includes("yes, i am ready") ||
      text.includes("sounds good") ||
      text.includes("looks good") ||
      text.includes("let's do it") ||
      text.includes("let's go") ||
      text.includes("proceed") ||
      text.includes("build it") ||
      text.includes("go ahead");

    return chatHistory.length > 0 &&
      (hasExplicitGo || (isConfirmation && chatHistory.at(-1)?.readyToBuild === true));
  };

  const generatePlan = async (message: string, buildMode?: "estimate" | "plan") => {
    const mode = buildMode ?? (shouldBuildItinerary(message) ? "estimate" : "discover");
    const shouldPlan = mode !== "discover";
    const isFirstMessage = chatHistory.length === 0;
    const historyBackup = [...chatHistory];
    const tripBrief = chatHistory.findLast(turn => turn.tripBrief)?.tripBrief;
    const requestHistory = chatHistory.map((m) => ({
      content: m.content,
      sender: m.role === "user" ? ("me" as const) : ("other" as const),
    }));

    if (!isFirstMessage && !shouldPlan) {
      setChatHistory((prev) => [...prev, { role: "user", content: message }]);
    } else if (shouldPlan) {
      setChatHistory([]);
    }

    setIsStarted(true);
    setActiveLayer("chat");
    setIsGenerating(true);
    setGenerationError(null);
    setMapFocusQuery(null);
    setActiveDay(1);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          history: requestHistory,
          profile,
          mode,
          tripBrief,
        }),
      });

      const data: {
        reply?: string;
        readyToBuild?: boolean;
        tripBrief?: string;
        error?: string;
        flightOptions?: FlightOption[];
        hotelOptions?: HotelOption[];
        originCode?: string;
        destinationCode?: string;
      } = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "Unable to generate this trip.");
      }

      const reply = data.reply || "";
      const parsedTrip = extractTripData(reply);

      if (!parsedTrip) {
        const turn = { role: "venture" as const, content: reply, readyToBuild: data.readyToBuild, tripBrief: data.tripBrief };
        setChatHistory((prev) => {
          if (isFirstMessage) {
            return [
              { role: "user", content: message },
              turn,
            ];
          }
          return [...prev, turn];
        });
        return;
      }

      setTripData({
        ...parsedTrip,
        originCode: parsedTrip.originCode || data.originCode,
        destinationCode: parsedTrip.destinationCode || data.destinationCode,
        flightOptions: data.flightOptions?.length ? data.flightOptions : parsedTrip.flightOptions,
        hotelOptions: data.hotelOptions?.length ? data.hotelOptions : parsedTrip.hotelOptions,
      });
      setSaveStatus("idle");
      setChatHistory([]);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Unable to generate this trip.";
      setGenerationError(errMsg);
      if (shouldPlan) setChatHistory(historyBackup);
    } finally {
      setIsGenerating(false);
    }
  };

  const refineCurrentTrip = async (customRequest?: string) => {
    const request = (customRequest ?? ventureInput).trim();
    if (!request || isRefiningTrip) return;

    if (!customRequest) setVentureInput("");
    setVentureMessages((current) => [...current, { role: "user", content: request }]);
    setIsRefiningTrip(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "plan",
          message: [
            "Modify the current itinerary based on the traveler request.",
            "Return a short natural-language summary first, then a complete updated JSON itinerary using the exact required schema.",
            "Keep good existing activities unless the request conflicts with them.",
            "Apply meal edits to all requested days. For ‘each day’ or ‘every day’, schedule a separate named restaurant for each requested meal on every itinerary day. Use the city the traveler is in that day. If you cannot suggest a real venue that fits, say which meal and day are missing. Do not create a restaurant using the request text as its name or invent a rating.",
            "If the traveler request names specific sights, landmarks, museums, restaurants, neighborhoods, experiences, venues, parks, beaches, hikes, monuments, or photo locations, include each named place as a scheduled itinerary activity unless impossible. Preserve the exact place name when practical, use a precise locationQuery, and explain any impossible fit in the summary.",
            "For flights, include route, carrier or carrier type, nonstop/connection notes, timing, cabin/seat assumptions, estimated fare, and a Google Flights search URL in bookingUrl. Do not claim prices are live; label them as estimates to verify on Google Flights.",
            "Keep or update startDate, each day.date, and each day.weather. Weather should be day-specific and use the destination's usual unit system: Fahrenheit for imperial/Fahrenheit destinations, Celsius for metric destinations.",
            "Preserve and apply traveler profile constraints including accessibility, mobility, dietary, seat, budget, and nationality needs.",
            `Traveler request: ${request}`,
            `Current itinerary JSON: ${JSON.stringify(tripData)}`,
          ].join("\n\n"),
          history: [],
          profile,
        }),
      });

      const data: {
        reply?: string;
        error?: string;
        flightOptions?: FlightOption[];
        hotelOptions?: HotelOption[];
      } = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "Unable to revise this trip.");
      }

      const reply = data.reply || "";
      const revisedTrip = extractTripData(reply);
      if (!revisedTrip) {
        throw new Error("Venture could not return a usable revised itinerary.");
      }

      setTripData({
        ...revisedTrip,
        originCode: revisedTrip.originCode || tripData.originCode,
        destinationCode: revisedTrip.destinationCode || tripData.destinationCode,
        flightOptions: data.flightOptions?.length ? data.flightOptions : tripData.flightOptions,
        hotelOptions: data.hotelOptions?.length ? data.hotelOptions : tripData.hotelOptions,
      });
      if (activeDay > revisedTrip.itinerary.length) {
        setActiveDay(revisedTrip.itinerary.length);
      }
      setMapFocusQuery(null);
      setSaveStatus("idle");
      setVentureMessages((current) => [
        ...current,
        {
          role: "venture",
          content:
            stripJsonBlock(reply) || "Done. I updated the itinerary with your requested changes.",
        },
      ]);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Unable to revise this trip.";
      setVentureMessages((current) => [...current, { role: "venture", content: errMsg }]);
    } finally {
      setIsRefiningTrip(false);
    }
  };

  const saveCurrentTrip = async () => {
    if (saveStatus === "saving" || saveStatus === "saved") return;

    setSaveStatus("saving");
    setGenerationError(null);
    try {
      const res = await fetch("/api/ventures/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...tripData, profile }),
      });

      if (!res.ok) {
        const errorData = (await res.json().catch(() => ({}))) as { error?: string };
        setGenerationError(`Save Error: ${errorData.error || res.statusText}`);
        setSaveStatus("error");
        return;
      }

      setSaveStatus("saved");
    } catch (error: unknown) {
      console.error(error);
      const errMsg = error instanceof Error ? error.message : "Unknown error";
      setGenerationError(`Save Error: ${errMsg}`);
      setSaveStatus("error");
    }
  };

  const handleSelectFlight = (flight: FlightOption) => {
    let replaced = false;
    const nextItinerary = tripData.itinerary.map((day, dayIdx) => ({
      ...day,
      activities: day.activities.map((act) => {
        if (!replaced && act.type === "flight") {
          replaced = true;
          return {
            ...act,
            name: `${flight.airline} (${flight.flightNumber}) · ${flight.departureAirport} → ${flight.arrivalAirport}`,
            description: `${flight.stops === 0 ? "Nonstop" : `${flight.stops} stop(s)`} · ${Math.floor(flight.durationMinutes / 60)}h ${flight.durationMinutes % 60}m · Departs ${flight.departureTime}, Arrives ${flight.arrivalTime} (${flight.travelClass}).`,
            estimatedCost: flight.price,
            bookingUrl: flight.bookingUrl,
            locationQuery: `${flight.arrivalAirport} Airport, ${tripData.destination}`,
          };
        }
        if (!replaced && dayIdx === 0) return act;
        return act;
      }),
    }));

    if (!replaced && nextItinerary[0]) {
      nextItinerary[0].activities.unshift({
        time: "09:30",
        name: `${flight.airline} (${flight.flightNumber}) · ${flight.departureAirport} → ${flight.arrivalAirport}`,
        description: `${flight.stops === 0 ? "Nonstop" : `${flight.stops} stop(s)`} · Departs ${flight.departureTime}, Arrives ${flight.arrivalTime}.`,
        type: "flight",
        locationQuery: `${flight.arrivalAirport} Airport, ${tripData.destination}`,
        estimatedCost: flight.price,
        bookingUrl: flight.bookingUrl,
      });
    }

    const totalEstimatedCost = nextItinerary.reduce(
      (sum, d) => sum + d.activities.reduce((s, a) => s + (Number(a.estimatedCost) || 0), 0),
      0
    );
    setTripData({ ...tripData, itinerary: nextItinerary, totalEstimatedCost });
    setSaveStatus("idle");
  };

  const handleSelectHotel = (hotel: HotelOption) => {
    let replaced = false;
    const nextItinerary = tripData.itinerary.map((day) => ({
      ...day,
      activities: day.activities.map((act) => {
        if (!replaced && act.type === "hotel") {
          replaced = true;
          return {
            ...act,
            name: hotel.name,
            description: `${hotel.description || "Selected via Google Hotels"}${hotel.amenities.length ? ` · ${hotel.amenities.slice(0, 3).join(", ")}` : ""}`,
            estimatedCost: hotel.totalRate || hotel.ratePerNight,
            rating: hotel.userRating || act.rating,
            bookingUrl: hotel.bookingUrl,
            locationQuery: `${hotel.name}, ${tripData.destination}`,
            lat: hotel.lat ?? act.lat,
            lng: hotel.lng ?? act.lng,
          };
        }
        return act;
      }),
    }));

    if (!replaced && nextItinerary[0]) {
      nextItinerary[0].activities.push({
        time: "15:00",
        name: hotel.name,
        description: hotel.description || "Selected via Google Hotels.",
        type: "hotel",
        locationQuery: `${hotel.name}, ${tripData.destination}`,
        lat: hotel.lat,
        lng: hotel.lng,
        estimatedCost: hotel.totalRate || hotel.ratePerNight,
        rating: hotel.userRating,
        bookingUrl: hotel.bookingUrl,
      });
    }

    const totalEstimatedCost = nextItinerary.reduce(
      (sum, d) => sum + d.activities.reduce((s, a) => s + (Number(a.estimatedCost) || 0), 0),
      0
    );
    setTripData({ ...tripData, itinerary: nextItinerary, totalEstimatedCost });
    setMapFocusQuery(`${hotel.name}, ${tripData.destination}`);
    setSaveStatus("idle");
  };

  const timelineItems = hasPlan
    ? tripData.itinerary.map((day) => ({
        label: day.label,
        caption: `Day ${day.day} · ${formatMonthDay(getDayDate(tripData, day.day, day.date))}`,
        active: day.day <= activeDay,
        onClick: () => {
          setActiveDay(day.day);
          setMapFocusQuery(null);
        },
      }))
    : [];

  const currentDayPlan =
    tripData.itinerary.find((d) => d.day === activeDay) || tripData.itinerary[0];
  const allActivities = tripData.itinerary.flatMap((day) => day.activities);
  const flightActivities = allActivities.filter((activity) => activity.type === "flight");
  const tripStats = [
    { label: "Flights", value: flightActivities.length, icon: Plane },
    {
      label: "Stays",
      value: allActivities.filter((activity) => activity.type === "hotel").length,
      icon: Hotel,
    },
    {
      label: "Dining",
      value: allActivities.filter((activity) => activity.type === "restaurant").length,
      icon: Utensils,
    },
    { label: "Weather", value: tripData.weatherSummary ? "Ready" : "—", icon: ShieldCheck },
  ];
  const activeDayCost =
    currentDayPlan?.activities.reduce(
      (sum, activity) => sum + (Number(activity.estimatedCost) || 0),
      0
    ) || 0;
  const averageDailyCost =
    tripData.duration > 0 ? Math.round(tripData.totalEstimatedCost / tripData.duration) : 0;
  const totalFlightCost = flightActivities.reduce(
    (sum, activity) => sum + (Number(activity.estimatedCost) || 0),
    0
  );
  const timelineMinWidth = hasPlan ? Math.max(640, tripData.itinerary.length * 124) : 640;
  const currentDayDate = currentDayPlan
    ? getDayDate(tripData, currentDayPlan.day, currentDayPlan.date)
    : inferStartDate(tripData);

  const baseQuery = tripData.mapQuery || tripData.destination || "World";

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#0B0D10] font-sans text-[#F3F4F6] sm:flex-row">
      <RayBackground />

      {/* LEFT NAVIGATION RAIL */}
      <nav aria-label="Venture" className="z-50 flex shrink-0 items-center gap-3 border-b border-white/[0.06] bg-[#080A0D] px-3 py-2 sm:w-14 sm:flex-col sm:gap-6 sm:border-b-0 sm:border-r sm:px-0 sm:py-6">
        <button
          onClick={returnToLanding}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#151922] text-[#E5C9A0] transition hover:border-white/25 hover:bg-[#1b202b] sm:mb-2"
          aria-label="Back to landing page"
          title="Back to Venture home"
        >
          <Compass className="w-4 h-4" />
        </button>

        <div className="flex flex-1 gap-2 sm:flex-col sm:gap-3">
          {(
            [{ id: "chat", icon: MessageSquare, label: hasPlan ? "Edit trip" : "Planner" }] satisfies {
              id: PlannerLayer;
              icon: LucideIcon;
              label: string;
            }[]
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveLayer(item.id);
                if (hasPlan) setIsVentureOpen(true);
              }}
              className={`p-2.5 rounded-xl transition relative group ${
                activeLayer === item.id
                  ? "bg-white/[0.08] text-white"
                  : "text-zinc-500 hover:text-white hover:bg-white/[0.04]"
              }`}
              aria-label={item.label}
            >
              <item.icon className="w-4 h-4" />
              <span aria-hidden="true" className="absolute left-full ml-3 hidden rounded-lg border border-white/10 bg-[#161A22] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-xl pointer-events-none transition-opacity group-hover:opacity-100 sm:block">
                {item.label}
              </span>
            </button>
          ))}

          <Link
            href="/ventures"
            prefetch={false}
            className="p-2.5 rounded-xl transition relative group text-zinc-500 hover:text-white hover:bg-white/[0.04]"
            aria-label="Saved trips"
          >
            <Bookmark className="w-4 h-4" />
            <span aria-hidden="true" className="absolute left-full ml-3 hidden rounded-lg border border-white/10 bg-[#161A22] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-xl pointer-events-none transition-opacity group-hover:opacity-100 sm:block">
              Saved trips
            </span>
          </Link>
        </div>

        <button
          onClick={() => setActiveLayer("settings")}
          className={`p-2.5 rounded-xl transition relative group ${
            activeLayer === "settings"
              ? "bg-white/[0.08] text-white"
              : "text-zinc-500 hover:text-white hover:bg-white/[0.04]"
          }`}
          aria-label="Account Settings"
        >
          <Settings className="w-4 h-4" />
          <span aria-hidden="true" className="absolute left-full ml-3 hidden rounded-lg border border-white/10 bg-[#161A22] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-xl pointer-events-none transition-opacity group-hover:opacity-100 sm:block">
            Settings
          </span>
        </button>
      </nav>

      <AnimatePresence mode="wait">
        {!isStarted && !hasPlan && activeLayer === "chat" ? (
          /* PHASE 1: LANDING */
          <motion.div
            key="entry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            className="relative z-10 min-h-0 min-w-0 flex-1 overflow-hidden"
          >
            <BoltStyleChat
              onSend={generatePlan}
              onOpenSettings={() => setActiveLayer("settings")}
            />
          </motion.div>
        ) : isGenerating || (!hasPlan && activeLayer === "chat") ? (
          /* PHASE 2: DISCOVERY CHAT & PLANNING LOADER */
          <motion.div
            key="discovery"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col items-center overflow-hidden"
          >
            {isGenerating && chatHistory.length === 0 ? (
              <AILoader text="Planning your itinerary" />
            ) : generationError ? (
              <div className="flex min-h-screen w-full flex-col items-center justify-center px-6 text-center">
                <div className="max-w-md rounded-2xl border border-red-500/20 bg-[#13161C] p-8 shadow-2xl">
                  <Sparkles className="mx-auto mb-4 h-7 w-7 text-red-400" />
                  <h2 className="font-serif text-2xl text-white">Unable to build trip</h2>
                  <p className="mt-3 text-sm leading-6 text-zinc-400">{generationError}</p>
                  <button
                    onClick={() => {
                      setIsStarted(false);
                      setGenerationError(null);
                    }}
                    className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                  >
                    Back to planner
                  </button>
                </div>
              </div>
            ) : chatHistory.length > 0 ? (
              <div className="flex flex-col h-full w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative z-20 min-w-0">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#E5C9A0]">Trip brief</p>
                    <h2 className="text-2xl font-serif tracking-tight text-white">
                      {chatHistory.at(-1)?.readyToBuild ? "Ready to build" : "A few quick questions"}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => generatePlan("Please build the itinerary now.", "estimate")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-xs font-semibold text-white transition disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Build with estimates
                    </button>
                    {isSignedIn && chatHistory.at(-1)?.readyToBuild && (
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => generatePlan("Please build the itinerary now.", "plan")}
                        className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-white disabled:opacity-50"
                      >
                        Build with live options
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={returnToLanding}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
                    >
                      Start over
                    </button>
                  </div>
                </div>

                <div
                  ref={chatScrollRef}
                  className="flex-1 overflow-y-auto scrollbar-hide space-y-4 pb-6 pr-2"
                >
                  {chatHistory.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed wrap-anywhere ${
                          msg.role === "user"
                            ? "bg-blue-600 text-white"
                            : "bg-[#151921] border border-white/[0.08] text-zinc-200"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </motion.div>
                  ))}
                  {isGenerating && chatHistory.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start"
                    >
                      <div className="px-4 py-3 rounded-2xl bg-[#151921] border border-white/[0.08] text-zinc-400 flex items-center gap-2.5 text-sm">
                        <Loader2 className="h-4 w-4 animate-spin text-[#E5C9A0]" />
                        <span>Thinking...</span>
                      </div>
                    </motion.div>
                  )}
                </div>

                <div className="mt-2 w-full flex gap-2.5 rounded-2xl border border-white/[0.09] bg-[#13161C] p-2">
                  <textarea
                    ref={discoveryInputRef}
                    aria-label="Reply to Venture"
                    placeholder="Reply to Venture…"
                    disabled={isGenerating}
                    className="min-h-[52px] min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm leading-6 text-white outline-none placeholder:text-zinc-500 disabled:opacity-50"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (isGenerating) return;
                        const val = e.currentTarget.value.trim();
                        if (val) {
                          e.currentTarget.value = "";
                          generatePlan(val);
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Send reply"
                    disabled={isGenerating}
                    onClick={() => {
                      const textarea = discoveryInputRef.current;
                      const val = textarea?.value.trim() || "";
                      if (val && textarea) {
                        textarea.value = "";
                        generatePlan(val);
                      }
                    }}
                    className="self-end rounded-xl bg-blue-600 p-3 text-white transition hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <SendHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <AILoader text="Planning your itinerary" />
            )}
          </motion.div>
        ) : (
          /* PHASE 3: ITINERARY WORKSPACE */
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative z-10 flex min-h-0 min-w-0 flex-1 overflow-hidden"
          >
            {activeLayer === "chat" && (
              <div className="flex-1 min-w-0 flex h-full overflow-hidden">
                {/* Summary sidebar */}
                <aside className="hidden md:flex w-[300px] xl:w-[318px] flex-shrink-0 border-r border-white/[0.06] p-5 bg-[#0D1015]/95 flex-col">
                  <div className="mb-5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <AuthAvatar
                        sizeClass="w-8 h-8 rounded-lg"
                        onDemoClick={() => setActiveLayer("settings")}
                      />
                      <span className="font-serif text-lg tracking-tight text-white">
                        Overview
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 space-y-3 overflow-y-auto scrollbar-hide">
                    <div className="rounded-xl border border-white/[0.08] bg-[#13161C] p-4 min-w-0">
                      <p className="text-xs text-zinc-400">Destination</p>
                      <h2 className="mt-1 text-xl font-serif tracking-tight text-white break-words">
                        {tripData.destination}
                      </h2>
                      <div className="mt-3 rounded-lg border border-white/[0.06] bg-[#0B0D10]/70 px-3 py-2 flex items-center justify-between">
                        <span className="text-xs text-zinc-400">Active date</span>
                        <span className="font-mono text-xs font-medium text-[#E5C9A0] tabular-nums">
                          {formatMonthDay(currentDayDate)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {tripStats.map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-xl border border-white/[0.07] bg-[#13161C]/80 p-3"
                        >
                          <div className="flex items-center justify-between">
                            <stat.icon className="h-3.5 w-3.5 text-zinc-400" />
                            <span className="font-mono text-sm font-semibold text-white tabular-nums">
                              {stat.value}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-zinc-400">{stat.label}</p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-white/[0.08] bg-[#13161C] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-[#E5C9A0]">Flight watch</p>
                          <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                            {totalFlightCost > 0
                              ? `${tripData.currencySymbol || "$"}${totalFlightCost.toLocaleString()}`
                              : tripData.flightOptions?.length
                                ? `From ${tripData.currencySymbol || "$"}${Math.min(...tripData.flightOptions.map((f) => f.price || Infinity)).toLocaleString()}`
                                : `${tripData.currencySymbol || "$"}0`}
                          </p>
                        </div>
                        <Plane className="h-4 w-4 text-zinc-400" />
                      </div>
                      <p className="mt-1.5 text-xs leading-5 text-zinc-400">
                        {tripData.flightOptions?.length
                          ? `${tripData.flightOptions.length} live Google Flights options ready.`
                          : "Compare live fares and swap flights or stays."}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTravelDrawerTab("flights");
                            setTravelDrawerOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-medium text-white transition"
                        >
                          Compare live
                        </button>
                        <a
                          href={googleFlightsSearchUrl(`flights for ${tripData.destination}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.08]"
                        >
                          Google Flights
                          <ExternalLink className="h-3 w-3 text-zinc-400" />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 p-4 rounded-xl bg-[#13161C] border border-white/[0.08] min-w-0">
                    <div className="flex flex-wrap justify-between items-center gap-1 mb-1">
                      <span className="text-xs text-zinc-400">Estimated total</span>
                      <span className="font-mono text-xs text-emerald-400 tabular-nums">
                        {tripData.currencySymbol || "$"}
                        {averageDailyCost.toLocaleString()}/day
                      </span>
                    </div>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums break-words">
                      {tripData.currencySymbol || "$"}
                      {tripData.totalEstimatedCost.toLocaleString()}
                    </p>

                    {isSignedIn ? (
                      <>
                        <button
                          disabled={saveStatus === "saving" || saveStatus === "saved"}
                          onClick={saveCurrentTrip}
                          className={`w-full mt-3 py-2.5 rounded-xl text-white text-xs font-semibold transition disabled:opacity-60 ${
                            saveStatus === "saved"
                              ? "bg-emerald-600"
                              : saveStatus === "error"
                                ? "bg-red-600 hover:bg-red-500"
                                : "bg-blue-600 hover:bg-blue-500"
                          }`}
                        >
                          {saveStatus === "saving"
                            ? "Saving..."
                            : saveStatus === "saved"
                              ? "Saved to trips"
                              : saveStatus === "error"
                                ? "Save failed — retry"
                                : "Save trip"}
                        </button>
                        {saveStatus === "error" && generationError && (
                          <p className="mt-2 text-xs text-red-400 text-center bg-red-500/10 p-2 rounded-lg break-words">
                            {generationError}
                          </p>
                        )}
                      </>
                    ) : (
                      <AuthSignInWrapper>
                        <button className="w-full mt-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition">
                          Sign in to save
                        </button>
                      </AuthSignInWrapper>
                    )}
                  </div>
                </aside>

                {/* Main Content (Header + Timeline + Schedule + Interactive Map) */}
                <div className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-[#0B0D10]/70 lg:overflow-hidden">
                  <div className="border-b border-white/[0.06] bg-[#0D1015]/90 flex flex-col justify-center px-4 sm:px-6 md:px-8 pt-4 pb-2 min-w-0">
                    <div className="flex flex-wrap justify-between items-end gap-3 mb-1 min-w-0">
                      <div className="min-w-0 basis-full xl:flex-1 xl:basis-auto">
                        <p className="text-xs font-medium text-[#E5C9A0] mb-0.5">Itinerary</p>
                        <h3 className="font-serif text-2xl tracking-tight text-white wrap-anywhere sm:text-3xl md:text-4xl">
                          {tripData.destination}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs px-3 py-1.5 bg-[#151921] text-zinc-200 border border-white/[0.08] rounded-lg flex items-center gap-1.5">
                          <CloudSun className="h-3.5 w-3.5 text-[#E5C9A0]" />
                          <WeatherBadge tripData={tripData} day={currentDayPlan} />
                        </span>
                        <span className="font-mono text-xs px-3 py-1.5 bg-[#151921] text-zinc-200 border border-white/[0.08] rounded-lg flex items-center gap-1.5 tabular-nums">
                          <CalendarDays className="h-3.5 w-3.5 text-zinc-400" />
                          {formatMonthDay(currentDayDate)} · {tripData.duration}d
                        </span>
                        <button
                          type="button"
                          onClick={returnToLanding}
                          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 bg-[#151921] hover:bg-[#1b202b] border border-white/10 rounded-lg text-zinc-200 transition"
                        >
                          <Plus className="h-3.5 w-3.5 text-zinc-400" />
                          New trip
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsVentureOpen(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white transition"
                        >
                          <Bot className="h-3.5 w-3.5" />
                          Edit itinerary
                        </button>
                      </div>
                    </div>

                    <div className="relative -mx-2 overflow-x-auto px-2 pb-1 scrollbar-hide min-w-0">
                      <TimelineRail
                        items={timelineItems}
                        labelAngle={0}
                        size="md"
                        gapClassName="gap-0"
                        className="min-w-max overflow-visible px-0 py-10"
                        railClassName="left-16 right-16"
                        itemClassName="w-32 shrink-0"
                        labelClassName="max-w-[116px] overflow-hidden text-ellipsis text-center text-xs"
                        captionClassName="text-[11px]"
                        contentStyle={{ minWidth: timelineMinWidth }}
                      />
                    </div>
                  </div>

                  {/* Mobile summary bar (< md) */}
                  <div className="flex md:hidden flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0D1015]/85 px-4 py-2.5">
                    <div>
                      <span className="block text-[10px] text-zinc-400">Estimated total</span>
                      <div className="font-mono text-sm font-semibold text-white tabular-nums">
                        {tripData.currencySymbol || "$"}
                        {tripData.totalEstimatedCost.toLocaleString()}
                        <span className="ml-1.5 text-[11px] font-normal text-emerald-400">
                          ({tripData.currencySymbol || "$"}
                          {averageDailyCost.toLocaleString()}/day)
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTravelDrawerTab("flights");
                          setTravelDrawerOpen(true);
                        }}
                        className="rounded-lg bg-white/[0.06] border border-white/10 px-2.5 py-1.5 text-xs font-medium text-white"
                      >
                        Compare live
                      </button>
                      {isSignedIn ? (
                        <button
                          type="button"
                          disabled={saveStatus === "saving" || saveStatus === "saved"}
                          onClick={saveCurrentTrip}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                        >
                          {saveStatus === "saved" ? "Saved" : "Save"}
                        </button>
                      ) : (
                        <AuthSignInWrapper>
                          <button
                            type="button"
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Sign in
                          </button>
                        </AuthSignInWrapper>
                      )}
                    </div>
                  </div>

                  <div className="flex min-h-0 min-w-0 flex-none flex-col gap-5 p-4 sm:p-5 md:p-6 lg:flex-1 lg:flex-row lg:overflow-hidden">
                    <div className="w-full lg:w-[370px] xl:w-[400px] min-w-0 flex flex-col gap-3 lg:overflow-y-auto scrollbar-hide pr-1 lg:pb-12">
                      {!currentDayPlan ? (
                        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center opacity-50">
                          <Sparkles className="w-6 h-6 mb-3 text-[#E5C9A0]" />
                          <p className="text-sm font-medium text-white">No stops yet</p>
                          <p className="text-xs text-zinc-400 mt-1">
                            Complete your trip brief to populate the schedule.
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-3 pb-1 min-w-0">
                            <h4 className="text-xs font-medium flex items-center gap-2.5 text-zinc-300 min-w-0 flex-1">
                              <span className="font-mono w-7 h-7 shrink-0 rounded-lg bg-[#191E26] border border-white/10 text-[#E5C9A0] flex items-center justify-center text-xs font-semibold">
                                {activeDay}
                              </span>
                              <span className="min-w-0 text-sm font-semibold text-white wrap-anywhere">
                                {currentDayPlan.label}
                              </span>
                            </h4>
                            <span className="font-mono text-xs font-medium text-emerald-400 tabular-nums shrink-0">
                              {tripData.currencySymbol || "$"}
                              {activeDayCost.toLocaleString()}
                            </span>
                          </div>

                          {currentDayPlan.activities.map((activity, idx) => {
                            const detailsUrl =
                              activity.bookingUrl ||
                              (activity.type === "flight"
                                ? googleFlightsSearchUrl(`${activity.name} ${tripData.destination}`)
                                : "");
                            const isSelected = mapFocusQuery === activity.locationQuery;

                            return (
                              <motion.div
                                key={`${activeDay}-${idx}`}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.04 }}
                                onClick={() =>
                                  setMapFocusQuery(isSelected ? null : activity.locationQuery)
                                }
                                className={`cursor-pointer group p-4 rounded-xl border transition-all duration-200 min-w-0 ${
                                  isSelected
                                    ? "bg-blue-500/[0.09] border-blue-500/70 shadow-lg shadow-black/25"
                                    : "bg-[#13161C] border-white/[0.07] hover:border-white/20 hover:bg-[#171B23]"
                                }`}
                              >
                                <div className="flex justify-between items-center gap-2 mb-2 min-w-0">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                                        isSelected
                                          ? "bg-blue-600 text-white"
                                          : "bg-white/[0.06] text-[#E5C9A0]"
                                      }`}
                                    >
                                      {idx + 1}
                                    </span>
                                    <span className="font-mono text-xs text-zinc-400 tabular-nums truncate">
                                      {activity.time}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white/[0.04] text-zinc-400 capitalize shrink-0">
                                    {activity.type}
                                  </span>
                                </div>

                                <h5 className="flex min-w-0 flex-wrap items-center gap-y-1 text-sm font-semibold text-white">
                                  <span className="min-w-0 wrap-anywhere">{activity.name}</span>
                                  {typeof activity.rating === "number" && (
                                    <StarRating rating={activity.rating} />
                                  )}
                                </h5>
                                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 wrap-anywhere">
                                  {activity.description}
                                </p>

                                {activity.type === "flight" && (
                                  <div className="mt-2.5 rounded-lg border border-white/[0.07] bg-[#0B0D10]/60 px-3 py-2 text-[11px] text-zinc-300 break-words">
                                    Compare live departures or verify fare on Google Flights before
                                    booking.
                                  </div>
                                )}

                                <div className="mt-3.5 pt-2.5 border-t border-white/[0.06] flex flex-wrap justify-between items-center gap-2 min-w-0">
                                  <span className="font-mono text-xs font-semibold text-white tabular-nums">
                                    {tripData.currencySymbol || "$"}
                                    {Number(activity.estimatedCost || 0).toLocaleString()}
                                  </span>
                                  <div className="flex flex-wrap gap-3 items-center">
                                    {(activity.type === "flight" || activity.type === "hotel") && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setTravelDrawerTab(
                                            activity.type === "flight" ? "flights" : "hotels"
                                          );
                                          setTravelDrawerOpen(true);
                                        }}
                                        className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition"
                                      >
                                        {activity.type === "flight" ? "Swap flight" : "Swap stay"}
                                      </button>
                                    )}
                                    {detailsUrl && (
                                      <a
                                        href={detailsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-medium text-blue-400 hover:text-blue-300 transition"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {activity.type === "flight" ? "Flights" : "Details"}
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      className="text-xs font-medium text-zinc-400 hover:text-white transition"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setMapFocusQuery(activity.locationQuery);
                                      }}
                                    >
                                      Focus pin
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 rounded-2xl overflow-hidden border border-white/[0.08] shadow-xl relative bg-[#0B0D10] min-h-[340px]">
                      <TripMap
                        destination={tripData.destination}
                        mapQuery={baseQuery}
                        activities={currentDayPlan?.activities || []}
                        focusedQuery={mapFocusQuery}
                        onSelectActivity={(query) => setMapFocusQuery(query || null)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW: SETTINGS */}
            {activeLayer === "settings" &&
              (!isSignedIn ? (
                <LockedView
                  title="Traveler Preferences"
                  description="Sign in to save your default seat, meal, budget, and accessibility preferences across sessions."
                  icon={Settings}
                />
              ) : (
                <div className="min-w-0 flex-1 overflow-y-auto p-4 scrollbar-hide sm:p-8 md:p-12">
                  <div className="max-w-4xl">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                      <h1 className="text-3xl md:text-4xl font-serif tracking-tight text-white">
                        Traveler preferences
                      </h1>
                      <button
                        type="button"
                        onClick={() => setActiveLayer("chat")}
                        className="rounded-lg border border-white/10 bg-[#151921] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1b202b]"
                      >
                        Back to planner
                      </button>
                    </div>
                    <p className="text-zinc-400 text-sm mb-8">
                      Defaults saved here are included automatically whenever you generate a trip.
                    </p>

                    <div className="mb-6 p-6 md:p-8 rounded-2xl bg-[#13161C] border border-white/[0.08]">
                      <div className="mb-6 flex items-start justify-between gap-6">
                        <div>
                          <h2 className="text-lg font-semibold text-white mb-1">
                            Traveler profile
                          </h2>
                          <p className="text-xs text-zinc-400">
                            Personalize seating, dietary needs, and comfort tier.
                          </p>
                        </div>
                        <AuthAvatar sizeClass="w-10 h-10 rounded-xl" />
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <SettingsInput
                          label="Display name"
                          value={profile.name}
                          placeholder="Guest"
                          onChange={(value) => setProfile({ ...profile, name: value })}
                        />
                        <SettingsInput
                          label="Nationality"
                          value={profile.nationality}
                          placeholder="United States"
                          onChange={(value) => setProfile({ ...profile, nationality: value })}
                        />
                        <SettingsInput
                          label="Passports"
                          value={profile.passports.join(", ")}
                          placeholder="US, India, UK"
                          onChange={(value) =>
                            setProfile({
                              ...profile,
                              passports: value
                                .split(",")
                                .map((passport) => passport.trim())
                                .filter(Boolean),
                            })
                          }
                        />
                        <SettingsSelect
                          label="Seat preference"
                          value={profile.seatPreference}
                          options={[
                            { value: "window", label: "Window" },
                            { value: "aisle", label: "Aisle" },
                            { value: "extra-legroom", label: "Extra legroom" },
                          ]}
                          onChange={(value) =>
                            setProfile({
                              ...profile,
                              seatPreference: value as TravelerProfile["seatPreference"],
                            })
                          }
                        />
                        <SettingsSelect
                          label="Meal preference"
                          value={profile.mealPreference}
                          options={[
                            { value: "none", label: "No default" },
                            { value: "vegetarian", label: "Vegetarian" },
                            { value: "vegan", label: "Vegan" },
                            { value: "gluten-free", label: "Gluten-free" },
                          ]}
                          onChange={(value) =>
                            setProfile({
                              ...profile,
                              mealPreference: value as TravelerProfile["mealPreference"],
                            })
                          }
                        />
                        <SettingsSelect
                          label="Budget style"
                          value={profile.budgetTier}
                          options={[
                            { value: "budget", label: "Budget" },
                            { value: "boutique", label: "Boutique" },
                            { value: "luxury", label: "Luxury" },
                          ]}
                          onChange={(value) =>
                            setProfile({
                              ...profile,
                              budgetTier: value as TravelerProfile["budgetTier"],
                            })
                          }
                        />
                        <div className="md:col-span-2">
                          <SettingsTextArea
                            label="Accessibility & mobility"
                            value={profile.accessibilityNeeds}
                            placeholder="Step-free hotels, elevator access, minimal walking segments..."
                            onChange={(value) =>
                              setProfile({
                                ...profile,
                                accessibilityNeeds: value,
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-6 md:p-8 rounded-2xl bg-[#13161C] border border-white/[0.08]">
                      <div className="flex justify-between items-center mb-6">
                        <div>
                          <h2 className="text-lg font-semibold text-white mb-1">
                            Planning autonomy
                          </h2>
                          <p className="text-xs text-zinc-400">
                            Mode: <span className="text-[#E5C9A0] capitalize">{profile.autonomyLevel}</span>
                          </p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#E5C9A0]">
                          <Sparkles className="w-5 h-5" />
                        </div>
                      </div>

                      <input
                        type="range"
                        min="0"
                        max="2"
                        step="1"
                        value={
                          profile.autonomyLevel === "manual"
                            ? 0
                            : profile.autonomyLevel === "hybrid"
                              ? 1
                              : 2
                        }
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          setProfile({
                            ...profile,
                            autonomyLevel: val === 0 ? "manual" : val === 1 ? "hybrid" : "autonomous",
                          });
                        }}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600 mb-4"
                      />

                      <div className="grid grid-cols-3 text-center text-xs font-medium">
                        <div
                          className={
                            profile.autonomyLevel === "manual" ? "text-white" : "text-zinc-500"
                          }
                        >
                          Manual approval
                        </div>
                        <div
                          className={
                            profile.autonomyLevel === "hybrid" ? "text-white" : "text-zinc-500"
                          }
                        >
                          Hybrid
                        </div>
                        <div
                          className={
                            profile.autonomyLevel === "autonomous" ? "text-white" : "text-zinc-500"
                          }
                        >
                          Full autonomy
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </motion.div>
        )}
      </AnimatePresence>

      {hasPlan && activeLayer === "chat" && (
        <TravelOptionsDrawer
          isOpen={travelDrawerOpen}
          initialTab={travelDrawerTab}
          tripData={tripData}
          onClose={() => setTravelDrawerOpen(false)}
          onSelectFlight={handleSelectFlight}
          onSelectHotel={handleSelectHotel}
          onUpdateOptions={(updates) => setTripData({ ...tripData, ...updates })}
        />
      )}

      {hasPlan && activeLayer === "chat" && (
        <AnimatePresence>
          {isVentureOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[500] flex justify-end bg-black/50 backdrop-blur-sm"
              onClick={() => setIsVentureOpen(false)}
            >
              <motion.div
                initial={{ x: "100%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "100%", opacity: 0 }}
                transition={{ type: "spring", damping: 30, stiffness: 280 }}
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-lg h-full bg-[#111419] border-l border-white/[0.08] shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Venture editor</p>
                      <p className="text-xs text-zinc-400">Refine stops, pace, or budget</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsVentureOpen(false)}
                    className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-zinc-400 transition hover:text-white"
                    aria-label="Close trip editor"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div
                  ref={ventureScrollRef}
                  className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 scrollbar-hide sm:px-5"
                >
                  {ventureMessages.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 whitespace-pre-wrap wrap-anywhere ${
                          message.role === "user"
                            ? "bg-blue-600 text-white"
                            : "border border-white/[0.08] bg-[#161A22] text-zinc-200"
                        }`}
                      >
                        {message.content}
                      </div>
                    </div>
                  ))}
                  {isRefiningTrip && (
                    <div className="flex justify-start">
                      <div className="inline-flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#161A22] px-4 py-3 text-sm text-zinc-300">
                        <Loader2 className="h-4 w-4 animate-spin text-[#E5C9A0]" />
                        Updating itinerary...
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/[0.08] p-4 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REFINEMENTS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={isRefiningTrip}
                        onClick={() => refineCurrentTrip(suggestion)}
                        className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2.5 rounded-xl border border-white/[0.09] bg-[#0B0D10]/80 p-2">
                    <textarea
                      value={ventureInput}
                      onChange={(event) => setVentureInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          refineCurrentTrip();
                        }
                      }}
                      placeholder="Ask Venture to swap an activity, lower cost, or add a day..."
                      className="min-h-14 min-w-0 flex-1 resize-none bg-transparent px-2.5 py-2 text-sm leading-6 text-white outline-none placeholder:text-zinc-500"
                    />
                    <button
                      type="button"
                      onClick={() => refineCurrentTrip()}
                      disabled={!ventureInput.trim() || isRefiningTrip}
                      className="self-end rounded-lg bg-blue-600 p-3 text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isRefiningTrip ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <SendHorizontal className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
