import type { Metadata, Viewport } from "next";
import { Lora, Montserrat, Space_Mono } from "next/font/google";
import { Providers } from "@/components/shell/providers";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Always render with fresh data from the database.
export const dynamic = "force-dynamic";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] });
const spaceMono = Space_Mono({ variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"] });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Tuition.ai · Sir's classes",
  description: "An AI-native tuition class manager.",
};
export const viewport: Viewport = { themeColor: "#0b3d24" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${montserrat.variable} ${spaceMono.variable} ${lora.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}` }} />
      </head>
      <body className="min-h-full bg-background font-sans">
        <Providers>
          {children}
          <Toaster position="top-center" />
        </Providers>
      </body>
    </html>
  );
}
