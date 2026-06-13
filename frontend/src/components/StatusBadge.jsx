import {
  Vote,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Ban,
  Timer,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { cn, getTxExplorerUrl } from "../lib/utils";
import { TARGET_CHAIN_ID } from "../config/contracts";

const STATUS_CONFIG = {
  0: { label: "Pending", icon: Clock, className: "text-amber-300 bg-amber-400/10 border-amber-400/20", dot: "bg-amber-400" },
  1: { label: "Active", icon: Vote, className: "text-sky-300 bg-sky-400/10 border-sky-400/20", dot: "bg-sky-400" },
  2: { label: "Canceled", icon: Ban, className: "text-slate-300 bg-slate-400/10 border-slate-400/20", dot: "bg-slate-400" },
  3: { label: "Defeated", icon: XCircle, className: "text-rose-300 bg-rose-400/10 border-rose-400/20", dot: "bg-rose-400" },
  4: { label: "Succeeded", icon: CheckCircle2, className: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20", dot: "bg-emerald-400" },
  5: { label: "Queued", icon: Timer, className: "text-amber-300 bg-amber-400/10 border-amber-400/20", dot: "bg-amber-400" },
  6: { label: "Executed", icon: ShieldCheck, className: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20", dot: "bg-emerald-400" },
};

export default function StatusBadge({ status, compact = false }) {
  const config = STATUS_CONFIG[Number(status)] || STATUS_CONFIG[0];
  const Icon = config.icon;

  if (compact) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-slate-500">
        <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
        {config.label}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
        config.className,
      )}
    >
      <Icon size={13} />
      {config.label}
    </span>
  );
}

export function TxOverlay({
  visible,
  success = false,
  hash,
  label = "Confirming on UpsilonDAO...",
}) {
  if (!visible) return null;

  const explorerUrl = success ? getTxExplorerUrl(hash, TARGET_CHAIN_ID) : null;

  return (
    <div
      className={cn(
        "fixed bottom-6 right-6 z-50 flex max-w-sm items-start gap-3 rounded-2xl border px-5 py-4 shadow-2xl backdrop-blur-xl",
        success
          ? "border-emerald-500/20 bg-slate-900/95 shadow-emerald-500/10"
          : "border-amber-500/20 bg-slate-900/95 shadow-amber-500/10",
      )}
    >
      {success ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
      ) : (
        <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-amber-400" />
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-200">
          {success ? "Transaction confirmed" : label}
        </p>
        {explorerUrl && (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-amber-400 transition-colors hover:text-amber-300"
          >
            View on explorer
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}
