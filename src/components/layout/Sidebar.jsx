import { NavLink } from "react-router-dom";
import logo from "../../assets/purplelogo.png";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/transactions", label: "Transactions" },
  { to: "/goals", label: "Goals" },
  { to: "/settings", label: "Settings" },
];

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function Sidebar() {
  return (
    <aside
      className={cx(
        "hidden md:block w-64 shrink-0 p-4 rounded-2xl",
        "relative overflow-hidden",
        // ✨ Glass base
        "bg-brand-900/40 backdrop-blur-xl",
        "border border-purple-800/30",
        "shadow-[0_0_60px_rgba(124,58,237,0.15)]",
      )}
    >
      {/* 💎 Subtle gradient overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-500/5 via-transparent to-purple-600/5" />

      {/* Logo section */}
      <div className="relative flex items-center gap-3 px-2 py-2">
        <div className="relative h-10 w-10">
          <div className="absolute inset-0 rounded-xl bg-violet-500/30 blur-md" />
          <img
            src={logo}
            alt="Finance Saver logo"
            className="relative h-10 w-10 rounded-xl object-cover shadow-lg"
          />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">Finance Saver</div>
          <div className="text-xs text-white/50">Purple SaaS • Local DB</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="relative mt-6 space-y-1">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === "/"}
            className={({ isActive }) =>
              cx(
                "group relative flex items-center rounded-xl px-3 py-2 text-sm transition-all duration-300",
                "hover:bg-white/5 hover:text-white",
                isActive
                  ? "bg-white/10 text-white shadow-inner shadow-purple-900/30"
                  : "text-white/70",
              )
            }
          >
            {/* 🔥 Active left glow bar */}
            <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-violet-500 opacity-0 transition-all duration-300 group-hover:opacity-60" />

            {/* Active state stronger bar */}
            <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-violet-500 opacity-0 group-[.active]:opacity-100" />

            {/* Dot indicator */}
            <span className="mr-3 inline-block h-2 w-2 rounded-full bg-violet-400/80 transition group-hover:scale-125" />

            {l.label}
          </NavLink>
        ))}
      </nav>

      {/* Tip Card */}
      <div className="relative mt-8 rounded-xl border border-purple-700/20 bg-brand-800/30 p-3 backdrop-blur-md">
        <div className="text-xs text-white/60">Tip</div>
        <div className="mt-1 text-xs text-white/50">
          Use Settings → Export to back up your data.
        </div>
      </div>
    </aside>
  );
}
