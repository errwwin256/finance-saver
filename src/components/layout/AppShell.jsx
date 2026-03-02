import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";

export default function AppShell() {
  return (
    <div className="min-h-screen text-white bg-brand-950 relative overflow-hidden">
      {/* ✨ Ambient background glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-violet-500/15 blur-3xl" />
        <div className="absolute top-40 -right-28 h-[520px] w-[520px] rounded-full bg-purple-600/15 blur-3xl" />
        <div className="absolute bottom-[-160px] left-1/3 h-[520px] w-[520px] rounded-full bg-fuchsia-500/10 blur-3xl" />
      </div>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Topbar />

          {/* Main content glass panel */}
          <main
            className="
              relative overflow-hidden
              min-h-[70vh] rounded-2xl p-5
              border border-purple-800/30
              bg-brand-900/35 backdrop-blur-xl
              shadow-[0_0_60px_rgba(124,58,237,0.10)]
              transition-all duration-300
            "
          >
            {/* subtle gradient sheen */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-500/5 via-transparent to-purple-600/5" />
            <div className="relative">
              <Outlet />
            </div>
          </main>

          <footer className="px-1 text-xs text-white/40">
            Local-only finance tracker • Data saved on this device
          </footer>
        </div>
      </div>
    </div>
  );
}
