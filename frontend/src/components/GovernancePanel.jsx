import { Loader2, Shield, Zap } from "lucide-react";
import { useAccount, useReadContract } from "wagmi";
import UpsilonTokenABI from "../abis/UpsilonToken.json";
import { FAUCET_URL, TARGET_CHAIN_ID, TOKEN_ADDRESS, UPS_TOKEN } from "../config/contracts";
import { useDaoParams } from "../context/DaoParamsContext";
import { useWriteBusy } from "../hooks/useWriteBusy";
import { formatVotes } from "../lib/utils";

export default function GovernancePanel({ onTx }) {
  const { address, isConnected } = useAccount();
  const { writeContract, busy } = useWriteBusy();
  const { dao, token } = useDaoParams();

  const { data: balance } = useReadContract({
    address: TOKEN_ADDRESS,
    abi: UpsilonTokenABI.abi,
    functionName: "balanceOf",
    args: [address],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address },
  });

  const { data: votes } = useReadContract({
    address: TOKEN_ADDRESS,
    abi: UpsilonTokenABI.abi,
    functionName: "getVotes",
    args: [address],
    chainId: TARGET_CHAIN_ID,
    query: { enabled: !!address },
  });

  const threshold = dao.proposalThreshold ?? 0n;
  const symbol = token.symbol ?? "—";
  const needsDelegation = votes === 0n && balance > 0n;
  const canPropose = votes >= threshold;

  const handleDelegate = () => {
    if (busy) return;
    writeContract(
      {
        address: TOKEN_ADDRESS,
        abi: UpsilonTokenABI.abi,
        functionName: "delegate",
        args: [address],
      },
      { onSuccess: (hash) => onTx?.(hash) },
    );
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <Shield className="h-5 w-5 text-zinc-500" />
        <h2>Your {symbol}</h2>
      </div>

      <div className="space-y-3">
        <Stat label="Balance" value={`${formatVotes(balance)} ${symbol}`} />
        <Stat label="Votes" value={formatVotes(votes)} accent />

        {isConnected && needsDelegation && (
          <button
            type="button"
            onClick={handleDelegate}
            disabled={busy}
            className="btn-accent flex w-full items-center justify-center gap-1.5 text-sm disabled:pointer-events-none disabled:opacity-50"
          >
            {busy ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Processing…
              </>
            ) : (
              <>
                <Zap size={14} />
                Activate votes
              </>
            )}
          </button>
        )}

        {isConnected && (balance === 0n || balance === undefined) && (
          <a
            href={FAUCET_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-xs text-zinc-600 transition-colors hover:text-zinc-400"
          >
            Need gas? Get ETH
          </a>
        )}

        {isConnected && !needsDelegation && !canPropose && (
          <p className="text-center text-xs text-zinc-600">
            Need {formatVotes(threshold)} votes to propose
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-lg border border-surface-border bg-black/20 px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-600">{label}</p>
      <p className={`mt-0.5 text-lg font-bold ${accent ? "text-accent" : "text-white"}`}>{value}</p>
    </div>
  );
}
