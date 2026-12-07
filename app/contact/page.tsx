export const metadata = {
  title: "Contact - PhoneVersus",
  description: "Contact the PhoneVersus team for corrections, feedback, or inquiries.",
};

export default function ContactPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-12 text-slate-800 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Contact Us</h1>
      <p>
        Spotted an incorrect phone spec, broken link, or have a general inquiry? Reach out to us by email and we will review it as soon as possible.
      </p>
      <div className="p-4 bg-white border border-slate-200 rounded-lg">
        <p className="font-medium text-slate-900">Email:</p>
        <p className="text-blue-600">27adamk@gmail.com</p>
      </div>
    </main>
  );
}

