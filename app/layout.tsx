import type { Metadata } from "next";
import { LocalVoterCardMaintenance } from "@/components/demo/local-voter-card-maintenance";
import "./globals.css";
import "./polling.css";

export const metadata: Metadata = {
  title: {
    default: "National Electoral Portal",
    template: "%s | National Electoral Portal",
  },
  description:
    "An academic electronic voting prototype for Nigerian electoral processes. Not affiliated with INEC.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:bg-white focus:p-4"
        >
          Skip to main content
        </a>
        <LocalVoterCardMaintenance />
        {children}
      </body>
    </html>
  );
}
