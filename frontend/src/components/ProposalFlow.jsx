import { Ban, XCircle } from "lucide-react";
import { cn, formatBlockNumber } from "../lib/utils";
import {
  FLOW_STEPS,
  PROPOSAL_STATUS,
  getFlowStepIndex,
} from "../lib/governance";

function BlockCountdown({ currentBlock, targetBlock, readyLabel = "Ready now" }) {
  if (currentBlock === undefined || !targetBlock) return null;

  const remaining = Number(targetBlock - currentBlock);
  const ready = remaining <= 0;

  return (
    <p className="font-mono text-[11px]">
      <span className="text-zinc-500">{formatBlockNumber(currentBlock)}</span>
      <span className="mx-1.5 text-zinc-600">→</span>
      <span className="text-zinc-400">{formatBlockNumber(targetBlock)}</span>
      <span className="mx-2 text-zinc-600">·</span>
      {ready ? (
        <span className="font-sans text-emerald-400">{readyLabel}</span>
      ) : (
        <span className="font-sans text-accent">
          {remaining} block{remaining === 1 ? "" : "s"} left
        </span>
      )}
    </p>
  );
}

/** On-chain timing fields from `getProposal` — no frontend-derived blocks. */
export function ProposalTimingMetrics({
  statusNum,
  statusLabel,
  voteStart,
  voteEnd,
  eta,
  compact = false,
}) {
  const showEta =
    eta > 0n ||
    statusNum === PROPOSAL_STATUS.QUEUED ||
    statusNum === PROPOSAL_STATUS.EXECUTED;

  if (compact) {
    return (
      <span className="shrink-0 font-mono text-[10px] text-zinc-500">
        {formatBlockNumber(voteStart)}→{formatBlockNumber(voteEnd)}
        {showEta && eta > 0n && (
          <>
            <span className="mx-1 text-zinc-600">·</span>
            η{formatBlockNumber(eta)}
          </>
        )}
      </span>
    );
  }

  return (
    <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <TimingCell label="Status" value={statusLabel} accent />
      <TimingCell label="Vote start" value={formatBlockNumber(voteStart)} mono />
      <TimingCell label="Vote end" value={formatBlockNumber(voteEnd)} mono />
      <TimingCell
        label="Execute after"
        value={eta > 0n ? formatBlockNumber(eta) : "—"}
        mono
      />
    </div>
  );
}

function TimingCell({ label, value, mono, accent }) {
  return (
    <div className="rounded-lg bg-surface-overlay px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
      <p
        className={cn(
          "mt-0.5 text-sm font-semibold",
          accent ? "text-accent" : "text-zinc-200",
          mono && "font-mono text-xs font-medium",
        )}
      >
        {value}
      </p>
    </div>
  );
}

export default function ProposalFlow({
  statusNum,
  statusLabel,
  voteStart,
  voteEnd,
  eta,
  currentBlock,
}) {
  const isTerminal =
    statusNum === PROPOSAL_STATUS.CANCELED || statusNum === PROPOSAL_STATUS.DEFEATED;
  const currentStep = getFlowStepIndex(statusNum);

  if (isTerminal) {
    const isCanceled = statusNum === PROPOSAL_STATUS.CANCELED;
    return (
      <div className="mb-4 rounded-xl border border-surface-border bg-black/20 p-4">
        <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          On-chain timing
        </p>
        <ProposalTimingMetrics
          statusNum={statusNum}
          statusLabel={statusLabel}
          voteStart={voteStart}
          voteEnd={voteEnd}
          eta={eta}
        />
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
            isCanceled
              ? "border-slate-500/20 bg-slate-500/10 text-zinc-300"
              : "border-rose-500/20 bg-rose-500/10 text-rose-300",
          )}
        >
          {isCanceled ? <Ban size={16} /> : <XCircle size={16} />}
          {isCanceled ? "Proposal canceled" : "Proposal defeated"}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-xl border border-surface-border bg-black/20 p-4">
      <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        On-chain timing
      </p>
      <ProposalTimingMetrics
        statusNum={statusNum}
        statusLabel={statusLabel}
        voteStart={voteStart}
        voteEnd={voteEnd}
        eta={eta}
      />

      <p className="mb-3 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        Proposal lifecycle
      </p>
      <div className="flex items-center gap-1">
        {FLOW_STEPS.map((step, i) => {
          const done = i < currentStep;
          const active = i === currentStep;
          const upcoming = i > currentStep;

          return (
            <div key={step.key} className="flex flex-1 items-center gap-1">
              <div className="flex flex-1 flex-col items-center gap-1.5">
                <div
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold transition-colors",
                    done && "border-emerald-500/40 bg-emerald-500/20 text-emerald-300",
                    active && "border-accent/50 bg-accent/20 text-accent ring-2 ring-accent/20",
                    upcoming && "border-surface-border bg-surface-overlay text-zinc-600",
                  )}
                >
                  {done ? "✓" : i + 1}
                </div>
                <span
                  className={cn(
                    "text-center text-[9px] font-medium leading-tight",
                    active ? "text-accent" : done ? "text-zinc-400" : "text-zinc-600",
                  )}
                >
                  {step.label}
                </span>
              </div>
              {i < FLOW_STEPS.length - 1 && (
                <div
                  className={cn(
                    "mb-4 h-px flex-1",
                    done ? "bg-emerald-500/40" : "bg-white/10",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 border-t border-surface-border pt-3">
        {statusNum === PROPOSAL_STATUS.PENDING && voteStart > 0n && (
          <BlockCountdown
            currentBlock={currentBlock}
            targetBlock={voteStart}
            readyLabel="Voting open"
          />
        )}
        {statusNum === PROPOSAL_STATUS.ACTIVE && voteEnd > 0n && (
          <BlockCountdown
            currentBlock={currentBlock}
            targetBlock={voteEnd}
            readyLabel="Voting ended"
          />
        )}
        {statusNum === PROPOSAL_STATUS.QUEUED && eta > 0n && (
          <BlockCountdown
            currentBlock={currentBlock}
            targetBlock={eta}
            readyLabel="Ready to execute"
          />
        )}
        {statusNum === PROPOSAL_STATUS.SUCCEEDED && (
          <p className="text-[11px] text-emerald-400/80">Passed — queue to start timelock</p>
        )}
        {statusNum === PROPOSAL_STATUS.EXECUTED && eta > 0n && (
          <p className="font-mono text-[11px] text-zinc-400">
            Executed at block {formatBlockNumber(eta)}
          </p>
        )}
      </div>
    </div>
  );
}

export function blocksUntil(currentBlock, targetBlock) {
  if (currentBlock === undefined || !targetBlock) return null;
  const n = Number(targetBlock - currentBlock);
  return n <= 0 ? 0 : n;
}
