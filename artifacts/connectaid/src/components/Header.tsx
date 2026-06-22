import { Link, useLocation } from "wouter";
import { Shield, AlertTriangle, BarChart3, History, Activity, Menu, X, LogOut, User } from "lucide-react";
import { useState } from "react";
import { useUser, useClerk, Show } from "@clerk/react";

const NAV_ITEMS = [
  { path: "/", label: "Home", icon: Shield },
  { path: "/emergency", label: "Report Emergency", icon: AlertTriangle },
  { path: "/responder", label: "EOC Dashboard", icon: Activity },
  { path: "/dashboard", label: "Analytics", icon: BarChart3 },
  { path: "/history", label: "History", icon: History },
];

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function UserMenu() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
      >
        {user.imageUrl ? (
          <img src={user.imageUrl} alt="" className="w-6 h-6 rounded-full object-cover" />
        ) : (
          <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-white" />
          </div>
        )}
        <span className="text-sm text-slate-300 hidden sm:block max-w-[120px] truncate">
          {user.firstName || user.emailAddresses[0]?.emailAddress?.split("@")[0] || "Account"}
        </span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-52 bg-slate-900 border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/5">
              <p className="text-white text-sm font-medium truncate">
                {user.fullName || user.firstName || "User"}
              </p>
              <p className="text-slate-500 text-xs truncate">
                {user.emailAddresses[0]?.emailAddress}
              </p>
            </div>
            <button
              onClick={() => signOut({ redirectUrl: basePath || "/" })}
              className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
            >
              <LogOut className="w-4 h-4 text-slate-500" />
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function Header() {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center group-hover:bg-red-400 transition-colors">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-white text-lg tracking-tight hidden sm:block">
            ConnectAid <span className="text-red-400">AI</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const active = path === "/" ? location === "/" : location.startsWith(path);
            return (
              <Link
                key={path}
                href={path}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-red-500/20 text-red-400"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Show when="signed-in">
            <UserMenu />
          </Show>
          <Show when="signed-out">
            <Link
              href="/sign-in"
              className="text-sm text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
            >
              Sign in
            </Link>
          </Show>
          <button
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-white/10 bg-slate-950/95 px-4 py-3 space-y-1">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const active = path === "/" ? location === "/" : location.startsWith(path);
            return (
              <Link
                key={path}
                href={path}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-red-500/20 text-red-400"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
