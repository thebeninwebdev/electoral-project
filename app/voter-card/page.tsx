import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import { Footer, PortalHeader } from "@/components/portal";
import { VoterCardForm } from "@/components/demo/voter-card-form";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-voter-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-voter-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-voter-mono",
  display: "swap",
});

export const metadata = {
  title: "Create a Demo Voter Card",
  description:
    "Create your digital voter card to participate in the academic electoral simulation prototype.",
};

export default function DemoCardPage() {
  return (
    <div
      className={`${newsreader.variable} ${inter.variable} ${jetbrainsMono.variable} flex min-h-screen flex-col bg-[#F6F5F0] text-[#15201C]`}
      style={{ fontFamily: "var(--font-voter-sans), ui-sans-serif, system-ui, sans-serif" }}
    >
      <PortalHeader />
      <main id="main-content" className="flex flex-1 flex-col overflow-x-clip">
        <VoterCardForm />
      </main>
      <Footer />
    </div>
  );
}
