import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (toast) => {
      const id = crypto.randomUUID?.() || String(Date.now() + Math.random());
      const item = {
        id,
        title: toast.title || "",
        message: toast.message || "",
        tone: toast.tone || "slate", // slate | green | red | violet
        duration: toast.duration ?? 2400,
      };
      setToasts((t) => [item, ...t].slice(0, 4));

      window.setTimeout(() => remove(id), item.duration);
    },
    [remove],
  );

  const api = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Toast stack */}
      <div className="fixed right-4 top-4 z-[9999] flex w-[320px] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={[
              "rounded-2xl border px-4 py-3 shadow-lg backdrop-blur",
              "bg-brand-900/80 border-purple-800/20",
              t.tone === "green" ? "ring-1 ring-green-400/30" : "",
              t.tone === "red" ? "ring-1 ring-rose-400/30" : "",
              t.tone === "violet" ? "ring-1 ring-violet-400/30" : "",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {t.title ? (
                  <div className="text-sm font-semibold">{t.title}</div>
                ) : null}
                {t.message ? (
                  <div className="mt-1 text-sm text-white/70">{t.message}</div>
                ) : null}
              </div>

              <button
                onClick={() => remove(t.id)}
                className="rounded-lg px-2 py-1 text-xs text-white/60 hover:bg-white/5"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
