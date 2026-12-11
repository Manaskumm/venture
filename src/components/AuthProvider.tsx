"use client";

import React, { createContext, useContext } from "react";
import { ClerkProvider, SignInButton, UserButton, useUser } from "@clerk/nextjs";
import { Compass } from "lucide-react";

interface AppAuthState {
  isClerkEnabled: boolean;
  isSignedIn: boolean;
  userLabel: string;
}

const AppAuthContext = createContext<AppAuthState>({
  isClerkEnabled: false,
  isSignedIn: true,
  userLabel: "Traveler",
});

function ClerkAuthBridge({ children }: { children: React.ReactNode }) {
  const { isSignedIn, user } = useUser();
  const userLabel =
    user?.firstName || user?.username || user?.primaryEmailAddress?.emailAddress || "Traveler";

  return (
    <AppAuthContext.Provider
      value={{
        isClerkEnabled: true,
        isSignedIn: Boolean(isSignedIn),
        userLabel,
      }}
    >
      {children}
    </AppAuthContext.Provider>
  );
}

export function AuthProvider({
  children,
  clerkEnabled,
}: {
  children: React.ReactNode;
  clerkEnabled: boolean;
}) {
  if (!clerkEnabled) {
    return (
      <AppAuthContext.Provider
        value={{
          isClerkEnabled: false,
          isSignedIn: true,
          userLabel: "Local Session",
        }}
      >
        {children}
      </AppAuthContext.Provider>
    );
  }

  return (
    <ClerkProvider>
      <ClerkAuthBridge>{children}</ClerkAuthBridge>
    </ClerkProvider>
  );
}

export function useAppAuth() {
  return useContext(AppAuthContext);
}

export function AuthAvatar({
  sizeClass = "w-8 h-8 rounded-lg",
  onDemoClick,
}: {
  sizeClass?: string;
  onDemoClick?: () => void;
}) {
  const { isClerkEnabled, isSignedIn } = useAppAuth();

  if (isClerkEnabled) {
    if (!isSignedIn) {
      return (
        <SignInButton mode="modal">
          <button className="rounded-lg border border-white/10 bg-[#151922] px-3.5 py-2 text-xs font-medium text-white transition hover:border-white/20 hover:bg-[#1b202b]">
            Sign in
          </button>
        </SignInButton>
      );
    }
    return <UserButton appearance={{ elements: { userButtonAvatarBox: sizeClass } }} />;
  }

  return (
    <button
      type="button"
      onClick={onDemoClick}
      title="Traveler preferences"
      className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#151922] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-[#1b202b]"
    >
      <Compass className="h-3.5 w-3.5 text-[#E5C9A0]" />
      <span>Guest</span>
    </button>
  );
}

export function AuthSignInWrapper({ children }: { children: React.ReactNode }) {
  const { isClerkEnabled } = useAppAuth();
  if (!isClerkEnabled) {
    return <>{children}</>;
  }
  return <SignInButton mode="modal">{children}</SignInButton>;
}
