import Link from "next/link";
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
      <head>
        {/* Google Tag Manager */}
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-KMB8K9W3');
          `}
        </Script>
        {/* End Google Tag Manager */}
      </head>
      <body className="antialiased bg-[#f8fafc] text-slate-900 min-h-screen flex flex-col">
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KMB8K9W3"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          ></iframe>
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        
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

