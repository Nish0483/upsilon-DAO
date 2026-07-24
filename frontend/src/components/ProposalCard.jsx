import { useEffect } from "react";
import {
  useAccount,
  useBalance,
  useBlockNumber,
  useReadContract,
} from "wagmi";
import { ArrowRight, Ban, Check, ChevronDown, Loader2, Play, Timer } from "lucide-react";
import UpsilonDAOABI from "../abis/UpsilonDAO.json";
import UpsilonTokenABI from "../abis/UpsilonToken.json";
import { TARGET_CHAIN_ID, TOKEN_ADDRESS, UPSILON_DAO_ADDRESS } from "../config/contracts";
import { useDaoParams } from "../context/DaoParamsContext";
import { useModal } from "../context/ModalContext";
import { useWriteBusy } from "../hooks/useWriteBusy";
import {
  PROPOSAL_STATUS,
  checkCancelEligibility,
  checkExecuteEligibility,
  checkQueueEligibility,
  checkTreasuryEligibility,
  checkVoteEligibility,
  parseProposalData,
} from "../lib/governance";
import { cn, formatEth, formatVotes, isEthTransferProposal, shortenAddress, sumEthValues } from "../lib/utils";
import ProposalFlow, { ProposalTimingMetrics, blocksUntil } from "./ProposalFlow";
import StatusBadge from "./StatusBadge";

export default function ProposalCard({ id, expanded, onToggle, onTx }) {
  const { address, isConnected } = useAccount();
  const { showAlert } = useModal();
  const { data: blockNumber } = useBlockNumber({ chainId: TARGET_CHAIN_ID, watch: true });

  const { data: proposal, refetch } = useReadContract({
    address: UPSILON_DAO_ADDRESS,
    abi: UpsilonDAOABI.abi,
    functionName: "getProposal",
    args: [BigInt(id)],
    chainId: TARGET_CHAIN_ID,
  });

  const { data: actions } = useReadContract({
    address: UPSILON_DAO_ADDRESS,
    abi: UpsilonDAOABI.abi,
    functionName: "getProposalActions",
    args: [BigInt(id)],
    chainId: TARGET_CHAIN_ID,
  });

  const { data: hasVoted } = useReadContract({
    address: UPSILON_DAO_ADDRESS,
    abi: UpsilonDAOABI.abi,
    functionName: "hasVoted",
    args: [BigInt(id), address],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address && expanded },
  });

  const parsed = parseProposalData(proposal);
  const voteStart = parsed?.voteStart ?? 0n;

  useEffect(() => {
    if (blockNumber === undefined || !parsed) return;
    const terminal =
      parsed.statusNum === PROPOSAL_STATUS.CANCELED ||
      parsed.statusNum === PROPOSAL_STATUS.DEFEATED ||
      parsed.statusNum === PROPOSAL_STATUS.EXECUTED;
    if (!terminal) refetch();
  }, [blockNumber, parsed?.statusNum, refetch]);

  const { data: snapshotVotes } = useReadContract({
    address: TOKEN_ADDRESS,
    abi: UpsilonTokenABI.abi,
    functionName: "getPastVotes",
    args: [address, voteStart],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address && voteStart > 0n && expanded },
  });

  const { data: balance } = useReadContract({
    address: TOKEN_ADDRESS,
    abi: UpsilonTokenABI.abi,
    functionName: "balanceOf",
    args: [address],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address && expanded },
  });

  const { data: currentVotes } = useReadContract({
    address: TOKEN_ADDRESS,
    abi: UpsilonTokenABI.abi,
    functionName: "getVotes",
    args: [address],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address && expanded },
  });

  const [targets, values] = actions ?? [[], []];
  const isEthTransfer = isEthTransferProposal(targets, values);
  const hasActions = targets?.length > 0;
  const requiredEth = sumEthValues(values);

  const { data: treasury } = useBalance({
    address: UPSILON_DAO_ADDRESS,
    chainId: TARGET_CHAIN_ID,
    query: { enabled: expanded && hasActions },
  });
  const treasuryBalance = treasury?.value ?? 0n;

  if (!parsed) {
    return (
      <div className="h-12 animate-pulse rounded-xl border border-white/[0.08] bg-white/[0.02]" />
    );
  }

  const {
    proposer,
    description,
    voteEnd,
    forVotes,
    againstVotes,
    eta,
    status,
    statusNum,
    statusLabel,
  } = parsed;

  const total = forVotes + againstVotes;
  const forPct = total > 0n ? Number((forVotes * 10000n) / total) / 100 : 0;

  return (
    <article
      className={cn(
        "rounded-xl border transition-all duration-200",
        expanded
          ? "border-accent/25 bg-[#0c1222] p-6 shadow-lg shadow-black/30"
          : "border-white/[0.08] bg-[#0a0f1a]/60 hover:border-white/15",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "flex w-full items-center gap-3 text-left",
          expanded ? "mb-0" : "px-4 py-3.5",
        )}
      >
        <span className="shrink-0 font-mono text-[11px] text-zinc-500">#{id}</span>
        <StatusBadge status={status} compact={!expanded} />
        {!expanded && (
          <ProposalTimingMetrics
            compact
            statusNum={statusNum}
            statusLabel={statusLabel}
            voteStart={voteStart}
            voteEnd={voteEnd}
            eta={eta}
          />
        )}
        {isEthTransfer && (
          <EthTransferMark amount={requiredEth} compact />
        )}
        <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">
          {description}
        </span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-zinc-600 transition-transform duration-200",
            expanded && "rotate-180 text-accent/80",
          )}
        />
      </button>

      {expanded && (
        <ExpandedDetails
          id={id}
          description={description}
          proposer={proposer}
          statusNum={statusNum}
          statusLabel={statusLabel}
          voteStart={voteStart}
          voteEnd={voteEnd}
          eta={eta}
          currentBlock={blockNumber !== undefined ? BigInt(blockNumber) : undefined}
          isProposer={address?.toLowerCase() === proposer.toLowerCase()}
          forVotes={forVotes}
          againstVotes={againstVotes}
          forPct={forPct}
          isEthTransfer={isEthTransfer}
          hasActions={hasActions}
          treasuryBalance={treasuryBalance}
          requiredEth={requiredEth}
          targets={targets}
          values={values}
          hasVoted={hasVoted}
          isConnected={isConnected}
          snapshotVotes={snapshotVotes}
          balance={balance}
          currentVotes={currentVotes}
          onTx={onTx}
          refetch={refetch}
        />
      )}
    </article>
  );
}

function ExpandedDetails({
  id,
  description,
  proposer,
  statusNum,
  statusLabel,
  voteStart,
  voteEnd,
  eta,
  currentBlock,
  forVotes,
  againstVotes,
  forPct,
  isEthTransfer,
  hasActions,
  treasuryBalance,
  requiredEth,
  targets,
  values,
  hasVoted,
  isProposer,
  isConnected,
  snapshotVotes,
  balance,
  currentVotes,
  onTx,
  refetch,
}) {
  const { showAlert } = useModal();
  const { token } = useDaoParams();
  const { writeContract, busy } = useWriteBusy();
  const tokenSymbol = token.symbol ?? "tokens";

  const total = forVotes + againstVotes;
  const againstPct = 100 - forPct;
  const voteCtx = {
    isConnected,
    statusNum,
    hasVoted,
    snapshotVotes,
    balance: balance ?? 0n,
    currentVotes: currentVotes ?? 0n,
    tokenSymbol,
  };

  const guard = (check, onAllowed) => {
    const result = check();
    if (!result.allowed) {
      showAlert({ type: result.type, title: result.title, message: result.message });
      return;
    }
    onAllowed();
  };

  const tx = (fn, args = [BigInt(id)]) => {
    if (busy) return;
    writeContract(
      { address: UPSILON_DAO_ADDRESS, abi: UpsilonDAOABI.abi, functionName: fn, args },
      {
        onSuccess: (hash) => {
          refetch();
          onTx?.(hash);
        },
        onError: (e) => {
          showAlert({
            type: "error",
            title: "Transaction failed",
            message: e.shortMessage || e.message || "Something went wrong. Please try again.",
          });
        },
      },
    );
  };

  const handleVote = (support) =>
    guard(() => checkVoteEligibility(voteCtx), () => tx("castVote", [BigInt(id), support]));

  const voteCheck = checkVoteEligibility(voteCtx);
  const treasuryCheck = checkTreasuryEligibility({ treasuryBalance, values });
  const executeCheck = checkExecuteEligibility({
    statusNum,
    currentBlock,
    eta,
    treasuryBalance,
    values,
  });
  const canExecuteNow = executeCheck.allowed;
  const executeBlocksLeft = blocksUntil(currentBlock, eta);

  return (
    <div className="mt-4 border-t border-surface-border pt-4" onClick={(e) => e.stopPropagation()}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <p className="text-base font-semibold leading-snug text-white">{description}</p>
        {isEthTransfer && <EthTransferMark amount={requiredEth} />}
      </div>
      <p className="mb-4 text-xs text-zinc-500">Proposed by {shortenAddress(proposer)}</p>

      <ProposalFlow
        statusNum={statusNum}
        statusLabel={statusLabel}
        voteStart={voteStart}
        voteEnd={voteEnd}
        eta={eta}
        currentBlock={currentBlock}
      />

      <div className="mb-4">
        <div className="mb-2 flex justify-between text-xs text-zinc-400">
          <span>For {forPct.toFixed(1)}%</span>
          <span>Against {againstPct.toFixed(1)}%</span>
        </div>
        {total > 0n ? (
          <div className="flex h-2 overflow-hidden rounded-full bg-surface-overlay">
            <div className="bg-emerald-500/80 transition-all" style={{ width: `${forPct}%` }} />
            <div className="bg-rose-500/80 transition-all" style={{ width: `${againstPct}%` }} />
          </div>
        ) : (
          <div className="h-2 rounded-full bg-accent/50" title="No votes yet" />
        )}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <VoteBox label="For" value={forVotes} variant="for" />
          <VoteBox label="Against" value={againstVotes} variant="against" />
        </div>
      </div>

      {hasActions && (
        <div className="mb-4 space-y-3">
          {!treasuryCheck.allowed && (
            <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              Treasury {formatEth(treasuryBalance)} / {formatEth(requiredEth)} ETH
            </p>
          )}
          <div className="rounded-xl border border-surface-border bg-black/20 p-3 text-xs text-zinc-400">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-zinc-300">On-chain actions</p>
              <p className="text-zinc-500">
                Treasury: <span className={treasuryCheck.allowed ? "text-emerald-400" : "text-rose-400"}>
                  {formatEth(treasuryBalance)} ETH
                </span>
              </p>
            </div>
            {targets.map((t, i) => (
              <p key={i} className="font-mono">
                → {shortenAddress(t)} · {formatVotes(values[i])} ETH
              </p>
            ))}
          </div>
        </div>
      )}

      <ActionSection statusNum={statusNum} hasVoted={hasVoted} isProposer={isProposer}>
        {statusNum === PROPOSAL_STATUS.ACTIVE && !hasVoted && (
          <>
            <ActionBtn
              onClick={() => handleVote(true)}
              disabled={busy}
              processing={busy}
              variant="for"
              hint={!voteCheck.allowed ? voteCheck.title : undefined}
            >
              Vote For
            </ActionBtn>
            <ActionBtn
              onClick={() => handleVote(false)}
              disabled={busy}
              processing={busy}
              variant="against"
              hint={!voteCheck.allowed ? voteCheck.title : undefined}
            >
              Vote Against
            </ActionBtn>
          </>
        )}
        {statusNum === PROPOSAL_STATUS.ACTIVE && hasVoted && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
            <Check size={16} />
            You voted on this proposal
          </div>
        )}
        {statusNum === PROPOSAL_STATUS.PENDING && isProposer && (
          <ActionBtn
            onClick={() =>
              guard(
                () => checkCancelEligibility({ isConnected, statusNum, isProposer }),
                () => tx("cancel"),
              )
            }
            disabled={busy}
            processing={busy}
            variant="ghost"
            icon={Ban}
          >
            Cancel Proposal
          </ActionBtn>
        )}
        {statusNum === PROPOSAL_STATUS.SUCCEEDED && (
          <ActionBtn
            onClick={() =>
              guard(() => checkQueueEligibility({ statusNum }), () => tx("queue"))
            }
            disabled={busy}
            processing={busy}
            variant="queue"
            icon={Timer}
          >
            Queue for Timelock
          </ActionBtn>
        )}
        {statusNum === PROPOSAL_STATUS.QUEUED && (
          <ActionBtn
            onClick={() =>
              guard(
                () => checkExecuteEligibility({ statusNum, currentBlock, eta, treasuryBalance, values }),
                () => tx("execute"),
              )
            }
            disabled={busy}
            processing={busy}
            variant="execute"
            icon={Play}
            dimmed={!canExecuteNow}
            hint={
              !treasuryCheck.allowed
                ? "Low treasury"
                : executeBlocksLeft > 0
                  ? `${executeBlocksLeft} block${executeBlocksLeft === 1 ? "" : "s"} left`
                  : "Ready"
            }
          >
            {executeBlocksLeft === 0 ? "Execute now" : `Execute · ${executeBlocksLeft ?? "—"} blocks`}
          </ActionBtn>
        )}
        {statusNum === PROPOSAL_STATUS.EXECUTED && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
            <Check size={16} />
            Proposal executed on-chain
          </div>
        )}
      </ActionSection>
    </div>
  );
}

function ActionSection({ statusNum, hasVoted, isProposer, children }) {
  const hasActions =
    (statusNum === PROPOSAL_STATUS.ACTIVE && !hasVoted) ||
    (statusNum === PROPOSAL_STATUS.PENDING && isProposer) ||
    statusNum === PROPOSAL_STATUS.SUCCEEDED ||
    statusNum === PROPOSAL_STATUS.QUEUED ||
    statusNum === PROPOSAL_STATUS.EXECUTED;

  if (!hasActions) return null;

  return (
    <div className="border-t border-surface-border pt-4">
      <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        Your actions
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function VoteBox({ label, value, variant }) {
  const colors = variant === "for"
    ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-300"
    : "border-rose-500/20 bg-rose-500/5 text-rose-300";
  return (
    <div className={`rounded-xl border p-3 ${colors}`}>
      <p className="text-[10px] font-medium uppercase tracking-wider opacity-70">{label}</p>
      <p className="text-lg font-bold">{formatVotes(value)}</p>
    </div>
  );
}

function EthTransferMark({ amount, compact = false }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded border border-violet-500/30 bg-violet-500/10 font-medium text-violet-300",
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs",
      )}
    >
      ETH{amount > 0n ? ` · ${formatEth(amount)}` : ""}
    </span>
  );
}

function ActionBtn({ children, onClick, disabled, processing, variant, icon: Icon, hint, dimmed }) {
  const styles = {
    for: "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border-emerald-500/20",
    against: "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border-rose-500/20",
    queue: "bg-accent/15 text-accent hover:bg-accent/25 border-accent/20",
    execute: "bg-accent/20 text-zinc-200 hover:bg-accent/30 border-accent/25",
    ghost: "bg-surface-overlay text-zinc-300 hover:bg-white/10 border-surface-border",
  };
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || processing}
        className={`flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${styles[variant]} ${dimmed && !processing ? "opacity-70" : ""}`}
      >
        {processing ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            Processing…
          </>
        ) : (
          <>
            {Icon && <Icon size={14} />}
            {children}
            {!Icon && <ArrowRight size={14} />}
          </>
        )}
      </button>
      {hint && !processing && <span className="px-1 text-[10px] text-zinc-500">{hint}</span>}
    </div>
  );
}
