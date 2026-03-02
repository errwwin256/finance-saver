function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function Card({ className = "", children }) {
  return (
    <div
      className={cx(
        "relative overflow-hidden rounded-2xl p-5",
        "border transition-all duration-300",

        // 🌫 Glass base (light / glow mode)
        "bg-brand-900/60 backdrop-blur-xl",
        "border-purple-500/40",
        "shadow-[0_0_40px_rgba(139,92,246,0.15)]",

        // 🌙 Dark mode (deeper contrast)
        "dark:bg-brand-900/40 dark:border-purple-800/30 dark:shadow-black/20",

        // ✨ Hover polish
        "hover:-translate-y-[1px] hover:shadow-[0_0_55px_rgba(139,92,246,0.25)]",

        className,
      )}
    >
      {/* 💎 Glass sheen overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-500/5 via-transparent to-purple-600/5" />

      {/* content layer */}
      <div className="relative">{children}</div>
    </div>
  );
}
