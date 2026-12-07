import Script from "next/script";
import "./globals.css";

export const metadata = {
  title: "PhoneVersus - Compare Smartphones Side-by-Side",
  description: "Compare specs, battery life, cameras, and ratings across 207,690 smartphone matchups.",
  verification: {
    google: "Ysj-LNvhKZqbMGrEZ3qW4VS80dXg2_qrtmIntIJBXbI",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#f8fafc] text-slate-900">
        <Script src="https://cdn.tailwindcss.com" strategy="beforeInteractive" />
        {children}
      </body>
    </html>
  );
}