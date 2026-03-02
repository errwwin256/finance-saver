function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function Badge({ children, className = "", tone = "violet" }) {
  const tones = {
    violet: `
      bg-violet-500/15 text-violet-300 border-violet-500/30
      shadow-[0_0_12px_rgba(139,92,246,0.25)]
    `,

    green: `
      bg-emerald-500/15 text-emerald-300 border-emerald-500/30
      shadow-[0_0_12px_rgba(16,185,129,0.25)]
    `,

    red: `
      bg-rose-500/15 text-rose-300 border-rose-500/30
      shadow-[0_0_12px_rgba(244,63,94,0.25)]
    `,

    slate: `
      bg-white/10 text-white/70 border-white/10
      backdrop-blur-md
    `,
  };

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        "transition-all duration-300 backdrop-blur-md",
        "hover:brightness-110",
        tones[tone] || tones.violet,
        className,
      )}
    >
      {children}
    </span>
  );
}
