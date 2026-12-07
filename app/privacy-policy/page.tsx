export const metadata = {
  title: "Privacy Policy - PhoneVersus",
  description: "Privacy policy, cookie usage, and affiliate disclosure for PhoneVersus.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-12 text-slate-800 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated: December 2026</p>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">1. Overview</h2>
        <p>
          PhoneVersus operates an informational smartphone specification comparison website. We respect your privacy and do not require user accounts or collect personal information unless you contact us directly.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">2. Cookies and Advertising</h2>
        <p>
          We may use third-party advertising partners, including Google AdSense, to display ads. These partners may use cookies or web beacons to serve ads based on your prior visits to this or other websites. You can opt out of personalized advertising by visiting Google Ads Settings.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">3. Affiliate Disclosure</h2>
        <p>
          PhoneVersus participates in affiliate marketing programs, including the Amazon Associates Program. As an Amazon Associate, we earn from qualifying purchases made through links on our comparison pages at no additional cost to you.
        </p>
      </section>
    </main>
  );
}

