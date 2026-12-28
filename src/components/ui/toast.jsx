"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ToastContext = createContext({ toast: () => {} });
export const useToast = () => useContext(ToastContext);

const icons = { error: AlertTriangle, success: CheckCircle2, info: Info };
const tones = {
  error: "border-clay/50 bg-[#f6e1da]",
  success: "border-eucalyptus bg-[#e6ebe1]",
  info: "border-haze bg-[#e3e9ee]",
};

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const dismiss = useCallback((id) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    ({ title, description, variant = "info", duration = 5000 }) => {
      const id = Math.random().toString(36).slice(2);
      setItems((l) => [...l.slice(-3), { id, title, description, variant }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
        role="region"
        aria-live="polite"
        aria-label="Notifications"
      >
        {items.map((t) => {
          const Icon = icons[t.variant] ?? Info;
          return (
            <div
              key={t.id}
              role={t.variant === "error" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto flex w-full max-w-sm animate-[toast-in_.2s_ease-out] items-start gap-3 rounded-2xl border p-3 shadow-lg",
                tones[t.variant],
              )}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{t.title}</p>
                {t.description && <p className="text-sm text-foreground/80">{t.description}</p>}
              </div>
              <button
                onClick={() => dismiss(t.id)}
                className="cursor-pointer rounded-md p-0.5 hover:bg-black/10"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
