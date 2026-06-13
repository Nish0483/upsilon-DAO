import { useEffect } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "../lib/utils";

const VARIANTS = {
  info: {
    icon: Info,
    iconClass: "text-sky-400 bg-sky-400/15 border-sky-400/25",
    accent: "border-sky-500/20",
  },
  warning: {
    icon: AlertTriangle,
    iconClass: "text-amber-400 bg-amber-400/15 border-amber-400/25",
    accent: "border-amber-500/25",
  },
  error: {
    icon: AlertCircle,
    iconClass: "text-rose-400 bg-rose-400/15 border-rose-400/25",
    accent: "border-rose-500/25",
  },
  success: {
    icon: CheckCircle2,
    iconClass: "text-emerald-400 bg-emerald-400/15 border-emerald-400/25",
    accent: "border-emerald-500/25",
  },
};

export default function AlertModal({
  open,
  onClose,
  type = "info",
  title,
  message,
  confirmLabel = "Got it",
  cancelLabel,
  onConfirm,
}) {
  const variant = VARIANTS[type] ?? VARIANTS.info;
  const Icon = variant.icon;

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleConfirm = () => {
    onConfirm?.();
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative w-full max-w-md animate-in fade-in zoom-in-95 rounded-2xl border bg-[#0c1222] p-6 shadow-2xl shadow-black/50",
          variant.accent,
        )}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-300"
        >
          <X size={18} />
        </button>

        <div className="flex gap-4">
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
              variant.iconClass,
            )}
          >
            <Icon size={22} />
          </div>
          <div className="min-w-0 flex-1 pr-6">
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          {cancelLabel && (
            <button type="button" onClick={onClose} className="btn-ghost text-sm">
              {cancelLabel}
            </button>
          )}
          <button type="button" onClick={handleConfirm} className="btn-primary text-sm">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
