import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Motion from "@/components/Motion";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "GroCode · Grow as a developer",
    template: "%s · GroCode",
  },
  description:
    "GroCode is the community where junior and senior developers grow together: real projects, mentorship and collaboration.",
  icons: { icon: "/brand/isotype.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Motion />
      </body>
    </html>
  );
}
