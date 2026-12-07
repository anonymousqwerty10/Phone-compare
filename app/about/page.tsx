export const metadata = {
  title: "About - PhoneVersus",
  description: "Learn how PhoneVersus compares smartphone specifications side by side.",
};

export default function AboutPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-12 text-slate-800 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">About PhoneVersus</h1>
      <p>
        PhoneVersus is an independent smartphone comparison tool designed to help buyers compare hardware specifications, cameras, displays, battery capacities, and chipsets side by side across hundreds of devices.
      </p>
      <p>
        Our goal is to make technical smartphone data fast, clear, and easy to scan before you buy your next device.
      </p>
    </main>
  );
}

