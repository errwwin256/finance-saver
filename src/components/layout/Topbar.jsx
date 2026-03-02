import { useLocation, Link } from "react-router-dom";
import { useTheme } from "../../app/providers/ThemeProvider.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import { useSearch } from "../../app/providers/SearchProvider.jsx";

function titleFromPath(pathname) {
  if (pathname === "/") return "Dashboard";
  if (pathname.startsWith("/transactions")) return "Transactions";
  if (pathname.startsWith("/goals")) return "Goals";
  if (pathname.startsWith("/settings")) return "Settings";
  return "Finance Saver";
}

export default function Topbar() {
  const { pathname } = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { search, setSearch } = useSearch();

  return (
    <div
      className="
        relative flex flex-wrap items-center justify-between gap-3
        rounded-2xl px-4 py-3 overflow-hidden
        border border-purple-800/30
        bg-brand-900/40 backdrop-blur-xl
        shadow-[0_0_50px_rgba(124,58,237,0.12)]
        transition-all duration-300
      "
    >
      {/* ✨ Glass gradient overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-violet-500/5 via-transparent to-purple-600/5" />

      {/* LEFT */}
      <div className="relative min-w-0">
        <div className="text-sm text-white/50">Finance Saver</div>

        <h1 className="truncate text-xl font-semibold text-white">
          {titleFromPath(pathname)}
        </h1>
      </div>

      {/* RIGHT */}
      <div className="relative flex items-center gap-2">
        {/* Search */}
        <div className="hidden sm:block">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions..."
            className="
    w-56
    bg-white/5
    border-purple-800/30
    backdrop-blur-md
    focus:bg-white/10
  "
          />
        </div>

        {/* Theme Toggle */}
        <Button
          variant="secondary"
          onClick={toggleTheme}
          className="
            transition-all duration-300
            hover:shadow-[0_0_20px_rgba(139,92,246,0.35)]
          "
        >
          {theme === "dark" ? "☀ Light" : "🌙 Dark"}
        </Button>

        {/* Add Button */}
        <Link to="/transactions">
          <Button
            className="
              shadow-lg shadow-purple-900/30
              hover:shadow-[0_0_25px_rgba(139,92,246,0.5)]
              transition-all duration-300
            "
          >
            + Add
          </Button>
        </Link>
      </div>
    </div>
  );
}
