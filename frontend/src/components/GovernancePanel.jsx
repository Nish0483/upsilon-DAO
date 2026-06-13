import { Shield, Zap, AlertCircle } from "lucide-react";
import { useAccount, useReadContract, useWriteContract } from "wagmi";
import UpsilonTokenABI from "../abis/UpsilonToken.json";
import { TARGET_CHAIN_ID, TOKEN_ADDRESS } from "../config/contracts";
import { useDaoParams } from "../context/DaoParamsContext";
import { formatVotes } from "../lib/utils";

export default function GovernancePanel({ onTx }) {
  const { address, isConnected } = useAccount();
  const { writeContract, isPending } = useWriteContract();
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
        <Shield className="h-5 w-5 text-amber-400" />
        <div>
          <h2>Your {symbol}</h2>
          <p className="text-xs text-slate-500">On-chain governance power</p>
        </div>
      </div>

      <div className="space-y-3">
        <Stat label={`${symbol} Balance`} value={`${formatVotes(balance)} ${symbol}`} />
        <Stat label="Voting Power" value={`${formatVotes(votes)} votes`} accent />

        {isConnected && needsDelegation && (
          <button onClick={handleDelegate} disabled={isPending} className="btn-accent w-full text-sm">
            <Zap size={14} className="inline mr-1.5" />
            Activate voting power
          </button>
        )}

        {isConnected && !needsDelegation && !canPropose && (
          <p className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            You need {formatVotes(threshold)} votes to create proposals (on-chain threshold).
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-xl border border-white/5 bg-black/20 p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent ? "text-amber-300" : "text-white"}`}>{value}</p>
    </div>
  );
}
