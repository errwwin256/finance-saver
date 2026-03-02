import { useEffect } from "react";
import Button from "./Button.jsx";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function Modal({
  open,
  title,
  children,
  onClose,
  footer,
  widthClass = "max-w-lg",
}) {
  // ESC close + lock scroll
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };

    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        className={cx(
          "relative w-full",
          widthClass,
          "overflow-hidden rounded-2xl border",
          "border-purple-800/30",
          // glass panel
          "bg-brand-900/55 backdrop-blur-xl",
          // premium glow + shadow
          "shadow-2xl shadow-black/40",
          "shadow-[0_0_60px_rgba(139,92,246,0.18)]",
          // animation
          "animate-[modalIn_180ms_ease-out]",
        )}
        role="dialog"
        aria-modal="true"
      >
        {/* Gradient sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-500/8 via-transparent to-purple-600/8" />

        {/* Header */}
        <div className="relative flex items-start justify-between gap-3 border-b border-purple-800/20 px-5 py-4">
          <div className="min-w-0">
            <div className="text-xs text-white/50">Finance Saver</div>
            <h2 className="truncate text-lg font-semibold text-white">
              {title}
            </h2>
          </div>

          <Button variant="ghost" onClick={onClose} className="px-3">
            ✕
          </Button>
        </div>

        {/* Body */}
        <div className="relative px-5 py-4">{children}</div>

        {/* Footer */}
        <div className="relative flex justify-end gap-2 border-t border-purple-800/20 px-5 py-4">
          {footer ? (
            footer
          ) : (
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          )}
        </div>

        {/* Keyframes (Tailwind-safe) */}
        <style>{`
          @keyframes modalIn {
            from { opacity: 0; transform: translateY(8px) scale(0.98); }
            to   { opacity: 1; transform: translateY(0)   scale(1); }
          }
        `}</style>
      </div>
    </div>
  );
}
