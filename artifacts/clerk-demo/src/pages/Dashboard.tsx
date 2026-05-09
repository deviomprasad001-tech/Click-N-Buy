import { useUser, useClerk } from "@clerk/react";
import { useLocation } from "wouter";
import {
  LogOut, User, Mail, Calendar, Shield, CheckCircle2,
} from "lucide-react";

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [, setLocation] = useLocation();

  const handleSignOut = async () => {
    await signOut();
    setLocation("/");
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "User";
  const email = user?.primaryEmailAddress?.emailAddress ?? "";
  const imageUrl = user?.imageUrl;
  const createdAt = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";
  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-100 px-6 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-white">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z" fill="currentColor"/>
              </svg>
            </div>
            <span className="font-bold text-gray-900 text-lg">AuthDemo</span>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-red-600 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* Welcome */}
        <div className="mb-8">
          <p className="text-sm text-indigo-600 font-semibold mb-1">Dashboard</p>
          <h1 className="text-3xl font-extrabold text-gray-900">
            Welcome back, {user?.firstName || "User"}
          </h1>
          <p className="text-gray-500 mt-1">You are signed in and viewing your protected dashboard.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile card */}
          <div className="lg:col-span-1 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col items-center text-center">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={fullName}
                className="h-20 w-20 rounded-full object-cover border-4 border-indigo-100 mb-4"
              />
            ) : (
              <div className="h-20 w-20 rounded-full bg-indigo-600 text-white flex items-center justify-center text-2xl font-bold border-4 border-indigo-100 mb-4">
                {initials}
              </div>
            )}
            <h2 className="text-xl font-bold text-gray-900 mb-0.5">{fullName}</h2>
            <p className="text-sm text-gray-500 mb-4">{email}</p>
            <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 text-xs font-semibold px-3 py-1 rounded-full border border-green-100">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified account
            </span>
          </div>

          {/* Account details */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Account Information
              </h3>
              <div className="space-y-4">
                <DetailRow icon={User} label="Full name" value={fullName} />
                <DetailRow icon={Mail} label="Email address" value={email || "—"} />
                <DetailRow icon={Calendar} label="Member since" value={createdAt} />
                <DetailRow icon={Shield} label="Account ID" value={user?.id ?? "—"} mono />
              </div>
            </div>

            {/* Auth info */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Authentication
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <StatCard
                  label="Auth Provider"
                  value={user?.externalAccounts?.[0]?.provider ?? "Email"}
                />
                <StatCard
                  label="Email Verified"
                  value={
                    user?.primaryEmailAddress?.verification?.status === "verified"
                      ? "Yes"
                      : "Pending"
                  }
                  highlight={
                    user?.primaryEmailAddress?.verification?.status === "verified"
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Protected notice */}
        <div className="mt-6 flex items-start gap-3 bg-indigo-50 border border-indigo-100 rounded-2xl p-5">
          <Shield className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-indigo-900">Protected route</p>
            <p className="text-sm text-indigo-700 mt-0.5">
              This page is only accessible to authenticated users. Unauthenticated
              visitors are automatically redirected to the home page.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="h-8 w-8 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
        <Icon className="h-4 w-4 text-gray-500" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-400 font-medium">{label}</p>
        <p
          className={`text-sm font-semibold text-gray-900 truncate ${mono ? "font-mono text-xs" : ""}`}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
      <p className="text-xs text-gray-400 font-medium mb-1">{label}</p>
      <p
        className={`text-sm font-bold ${highlight ? "text-green-600" : "text-gray-900"}`}
      >
        {value}
      </p>
    </div>
  );
}
