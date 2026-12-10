import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

export const metadata: Metadata = {
  title: "Fölkollen",
  description: "Dräktighets- och fölningsapp för hästägare.",
  manifest: "/manifest.json",
  themeColor: "#0F1419",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Fölkollen",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="sv">
      <body className="bg-bg text-ink antialiased">
        <div className="mx-auto flex min-h-screen min-h-[100dvh] max-w-md flex-col border-x border-line bg-bg">
          <StoreProvider>{children}</StoreProvider>
        </div>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
