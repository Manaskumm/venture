import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { TripProvider } from "@/context/TripContext";
import { isClerkServerConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Venture — Travel Architecture",
  description: "Thoughtful, route-aware trip planning with live flights and stays.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkServerConfigured();

  return (
    <html
      lang="en"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col font-sans bg-[#0B0D10] text-[#F3F4F6]" suppressHydrationWarning>
        <AuthProvider clerkEnabled={clerkEnabled}>
          <TripProvider>{children}</TripProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
