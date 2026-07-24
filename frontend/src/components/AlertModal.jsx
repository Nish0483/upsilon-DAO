import { useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { cn } from "../lib/utils";

const VARIANTS = {
  info: {
    icon: Info,
    iconClass: "text-accent bg-accent/15 border-accent/25",
    accent: "border-accent/20",
  },
  warning: {
    icon: AlertTriangle,
    iconClass: "text-accent bg-accent/15 border-accent/25",
    accent: "border-accent/25",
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
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!open) {
      setProcessing(false);
      return undefined;
    }
    const onKey = (e) => e.key === "Escape" && !processing && onClose?.();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose, processing]);

  if (!open) return null;

  const handleConfirm = () => {
    if (processing) return;
    setProcessing(true);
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
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-surface-overlay hover:text-zinc-300"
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
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          {cancelLabel && (
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              className="btn-ghost text-sm disabled:pointer-events-none disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={processing}
            className="btn-primary inline-flex items-center gap-1.5 text-sm disabled:pointer-events-none disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Processing…
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
