import Script from "next/script";
import Link from "next/link";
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
      <body className="antialiased bg-[#f8fafc] text-slate-900 min-h-screen flex flex-col">
        <Script src="https://cdn.tailwindcss.com" strategy="beforeInteractive" />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-slate-200 bg-white mt-12 py-8 text-sm text-slate-500">
          <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p>© {new Date().getFullYear()} PhoneVersus. As an Amazon Associate, we earn from qualifying purchases.</p>
            <nav className="flex gap-6">
              <Link href="/" className="hover:text-slate-900">Home</Link>
              <Link href="/about" className="hover:text-slate-900">About</Link>
              <Link href="/privacy-policy" className="hover:text-slate-900">Privacy Policy</Link>
              <Link href="/contact" className="hover:text-slate-900">Contact</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}

