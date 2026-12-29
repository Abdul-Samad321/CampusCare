import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CampusCare | University Maintenance & Complaint Portal",
  description:
    "A unified campus maintenance and complaint management portal for students, faculty, and university teams.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable} h-full w-full max-w-full overflow-x-clip antialiased`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full w-full max-w-full overflow-x-clip">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
