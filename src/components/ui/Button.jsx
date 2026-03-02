function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function Button({
  children,
  className = "",
  variant = "primary", // primary | secondary | ghost
  type = "button",
  disabled,
  ...props
}) {
  const base =
    "inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-violet-500/60 disabled:opacity-50 disabled:cursor-not-allowed";

  const styles = {
    primary: `
      bg-violet-600 text-white
      shadow-lg shadow-purple-900/30
      hover:bg-violet-500
      hover:shadow-[0_0_25px_rgba(139,92,246,0.45)]
    `,

    secondary: `
      border border-violet-500/40
      bg-white/5 text-violet-200
      backdrop-blur-md
      hover:bg-white/10
      hover:shadow-[0_0_20px_rgba(139,92,246,0.25)]
    `,

    ghost: `
      text-violet-300
      hover:bg-white/5
      hover:shadow-[0_0_15px_rgba(139,92,246,0.20)]
    `,
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={cx(base, styles[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}
