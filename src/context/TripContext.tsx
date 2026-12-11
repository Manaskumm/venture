"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { FlightOption, HotelOption } from "@/lib/serpapi-travel";

export type { FlightOption, HotelOption };

export interface Activity {
  time: string;
  name: string;
  description: string;
  type: "hotel" | "restaurant" | "attraction" | "flight" | "transport" | "other";
  locationQuery: string;
  lat?: number;
  lng?: number;
  estimatedCost: number;
  bookingUrl?: string;
  rating?: number;
}

export interface DayPlan {
  day: number;
  label: string;
  date?: string;
  weather?: {
    summary: string;
    source?: "open-meteo";
    temperatureC?: number;
    temperatureF?: number;
    precipitationChance?: number;
  };
  activities: Activity[];
}

export interface TripData {
  destination: string;
  duration: number;
  legacyEstimate?: boolean;
  travelers?: number;
  researchAreas?: string[];
  travelerInputs?: string[];
  startDate?: string;
  originCode?: string;
  destinationCode?: string;
  totalEstimatedCost: number;
  itinerary: DayPlan[];
  mapQuery: string;
  weatherSummary?: string;
  currencySymbol?: string;
  currencyCode?: string;
  flightOptions?: FlightOption[];
  hotelOptions?: HotelOption[];
}

export interface TravelerProfile {
  name: string;
  nationality: string;
  passports: string[];
  seatPreference: "window" | "aisle" | "extra-legroom";
  mealPreference: "none" | "vegetarian" | "vegan" | "gluten-free";
  accessibilityNeeds: string;
  budgetTier: "budget" | "boutique" | "luxury";
  autonomyLevel: "manual" | "hybrid" | "autonomous";
}

interface TripContextType {
  tripData: TripData;
  setTripData: (data: TripData) => void;
  mapFocusQuery: string | null;
  setMapFocusQuery: (query: string | null) => void;
  profile: TravelerProfile;
  setProfile: (profile: TravelerProfile) => void;
}

const PROFILE_STORAGE_KEY = "venture.travelerProfile";

const defaultProfile: TravelerProfile = {
  name: "Guest",
  nationality: "Not Set",
  passports: [],
  seatPreference: "window",
  mealPreference: "none",
  accessibilityNeeds: "",
  budgetTier: "boutique",
  autonomyLevel: "hybrid",
};

const defaultTripData: TripData = {
  destination: "",
  duration: 0,
  totalEstimatedCost: 0,
  itinerary: [],
  mapQuery: "India",
};

const TripContext = createContext<TripContextType | undefined>(undefined);

export function TripProvider({ children }: { children: ReactNode }) {
  const [tripData, setTripData] = useState<TripData>(defaultTripData);
  const [mapFocusQuery, setMapFocusQuery] = useState<string | null>(null);
  const [profile, setProfileState] = useState<TravelerProfile>(defaultProfile);

  useEffect(() => {
    let timeoutId: number | undefined;
    try {
      const saved = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<TravelerProfile>;
        timeoutId = window.setTimeout(() => {
          setProfileState({ ...defaultProfile, ...parsed });
        }, 0);
      }
    } catch {
      // Ignore malformed local profile state.
    }
    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, []);

  const setProfile = (nextProfile: TravelerProfile) => {
    setProfileState(nextProfile);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    } catch {
      // Ignore storage quota errors.
    }
  };

  return (
    <TripContext.Provider
      value={{
        tripData,
        setTripData,
        mapFocusQuery,
        setMapFocusQuery,
        profile,
        setProfile,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTrip() {
  const context = useContext(TripContext);
  if (context === undefined) {
    throw new Error("useTrip must be used within a TripProvider");
  }
  return context;
}
