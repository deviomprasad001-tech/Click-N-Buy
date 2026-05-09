import { useLocation } from "wouter";
import { ShieldCheck, Zap, Users, Lock } from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Secure Authentication",
    desc: "Industry-standard security with email/password and OAuth providers.",
  },
  {
    icon: Zap,
    title: "Instant Setup",
    desc: "Sign up in seconds. No complex configuration required.",
  },
  {
    icon: Users,
    title: "User Management",
    desc: "Full control over your profile, preferences, and account settings.",
  },
  {
    icon: Lock,
    title: "Protected Routes",
    desc: "Dashboard and sensitive pages are only accessible after login.",
  },
];

export default function Home() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-gray-100 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-white">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z" fill="currentColor"/>
              </svg>
            </div>
            <span className="font-bold text-gray-900 text-lg">AuthDemo</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLocation("/sign-in")}
              className="text-sm font-medium text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Sign in
            </button>
            <button
              onClick={() => setLocation("/sign-up")}
              className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg transition-colors shadow-sm"
            >
              Get started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full mb-6 border border-indigo-100">
          <ShieldCheck className="h-3.5 w-3.5" />
          Powered by Clerk
        </div>
        <h1 className="text-5xl font-extrabold text-gray-900 tracking-tight mb-5 leading-tight">
          Authentication,<br />
          <span className="text-indigo-600">done right.</span>
        </h1>
        <p className="text-lg text-gray-500 max-w-xl mx-auto mb-10">
          A full-stack demo with sign up, sign in, protected routes, and user
          profiles — all wired up and ready to explore.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setLocation("/sign-up")}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition-colors shadow-md shadow-indigo-200"
          >
            Create free account
          </button>
          <button
            onClick={() => setLocation("/sign-in")}
            className="px-6 py-3 bg-white border border-gray-200 text-gray-700 font-semibold rounded-xl text-sm hover:bg-gray-50 transition-colors"
          >
            Sign in
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="p-6 rounded-2xl border border-gray-100 bg-gray-50 hover:border-indigo-200 hover:bg-indigo-50/50 transition-colors"
            >
              <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
