"use client";

import * as React from "react";
import { Compass } from "lucide-react";

interface LoaderProps {
  text?: string;
}

export const AILoader: React.FC<LoaderProps> = ({ text = "Planning your itinerary" }) => {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0B0D10]/95 backdrop-blur-md">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-white/10" />
        <div className="absolute inset-0 rounded-full border-t-2 border-[#E5C9A0] animate-spin" />
        <Compass className="h-6 w-6 text-[#E5C9A0]" />
      </div>
      <p className="mt-6 font-serif text-2xl tracking-tight text-white">{text}</p>
      <p className="mt-2 text-xs text-zinc-400">
        Checking live routes, stays, and day-by-day pacing
      </p>
    </div>
  );
};
