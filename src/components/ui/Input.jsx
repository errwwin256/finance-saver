function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function Input({ className = "", ...props }) {
  return (
    <input
      className={cx(
        // Base
        "w-full rounded-xl px-3 py-2 text-sm outline-none transition-all duration-300",
        "border",

        // Default (glow / light mode vibe)
        "bg-brand-900/40 backdrop-blur-md",
        "border-purple-500/30",
        "text-white placeholder:text-white/40",
        "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.03)]",

        // Dark mode (slightly deeper)
        "dark:bg-brand-800/40 dark:border-purple-800/30",

        // Hover + focus polish
        "hover:bg-brand-900/55",
        "focus:ring-2 focus:ring-violet-500/60 focus:border-violet-400/40",
        "focus:shadow-[0_0_25px_rgba(139,92,246,0.25)]",

        className,
      )}
      {...props}
    />
  );
}
