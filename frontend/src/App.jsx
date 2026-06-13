import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useReadContract, useWaitForTransactionReceipt } from "wagmi";
import { Vote, Layers, Lock, Coins, Scale, Percent } from "lucide-react";
import UpsilonDAOABI from "./abis/UpsilonDAO.json";
import { TARGET_CHAIN_ID, UPSILON_DAO_ADDRESS } from "./config/contracts";
import { useDaoParams } from "./context/DaoParamsContext";
import Header from "./components/Header";
import { formatBlocks, formatVotes } from "./lib/utils";
import GovernancePanel from "./components/GovernancePanel";
import CreateProposal from "./components/CreateProposal";
import ProposalCard from "./components/ProposalCard";
import { TxOverlay } from "./components/StatusBadge";

export default function App() {
  const queryClient = useQueryClient();
  const { dao, token } = useDaoParams();
  const [txHash, setTxHash] = useState(undefined);
  const [txSuccess, setTxSuccess] = useState(false);

  const { data: proposalCount } = useReadContract({
    address: UPSILON_DAO_ADDRESS,
    abi: UpsilonDAOABI.abi,
    functionName: "proposalCount",
    chainId: TARGET_CHAIN_ID,
  });

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const refreshAll = useCallback(async () => {
    await queryClient.invalidateQueries();
    await queryClient.refetchQueries({ type: "active" });
  }, [queryClient]);

  const onTx = useCallback((hash) => {
    if (hash) {
      setTxSuccess(false);
      setTxHash(hash);
    }
  }, []);

  useEffect(() => {
    if (!txHash || !isConfirmed) return;
    refreshAll();
    setTxSuccess(true);
    const t = setTimeout(() => {
      setTxSuccess(false);
      setTxHash(undefined);
    }, 6000);
    return () => clearTimeout(t);
  }, [isConfirmed, txHash, refreshAll]);

  const [expandedId, setExpandedId] = useState(null);
  const count = Number(proposalCount ?? 0);
  const ids = count > 0 ? Array.from({ length: count }, (_, i) => count - i) : [];

  const toggleProposal = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-amber-600/10 blur-[120px]" />
        <div className="absolute right-0 top-1/3 h-80 w-80 rounded-full bg-indigo-600/10 blur-[100px]" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-amber-500/5 blur-[90px]" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-8 sm:px-6 lg:px-8">
        <Header />

        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Metric icon={Layers} label="Proposals" value={count} />
          <Metric
            icon={Vote}
            label="Vote period"
            value={dao.loaded ? formatBlocks(dao.votingPeriod) : "…"}
          />
          <Metric
            icon={Lock}
            label="Timelock"
            value={dao.loaded ? formatBlocks(dao.timelockDelay) : "…"}
          />
          <Metric
            icon={Scale}
            label="Threshold"
            value={
              dao.loaded
                ? `${formatVotes(dao.proposalThreshold)} ${token.symbol ?? ""}`.trim()
                : "…"
            }
          />
          <Metric
            icon={Percent}
            label="Quorum"
            value={
              dao.loaded && dao.quorumNumerator != null && dao.quorumDenominator != null
                ? `${dao.quorumNumerator} / ${dao.quorumDenominator} (${dao.quorumPercent}%)`
                : "…"
            }
          />
          <Metric icon={Coins} label="Token" value={token.symbol ?? "—"} accent />
        </div>

        <div className="grid flex-1 grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-6 lg:col-span-4">
            <GovernancePanel onTx={onTx} />
            <CreateProposal onTx={onTx} />
          </aside>

          <main className="lg:col-span-8">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">UpsilonDAO Proposals</h2>
                <p className="mt-0.5 text-xs text-slate-500">On-chain governance activity</p>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                {count} total
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {ids.map((id) => (
                <ProposalCard
                  key={id}
                  id={id}
                  expanded={expandedId === id}
                  onToggle={() => toggleProposal(id)}
                  onTx={onTx}
                />
              ))}

              {count === 0 && (
                <div className="panel flex flex-col items-center py-20 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/10">
                    <span className="text-3xl font-bold text-amber-400">Υ</span>
                  </div>
                  <p className="text-lg font-medium text-slate-300">No proposals yet</p>
                  <p className="mt-2 max-w-sm text-sm text-slate-500">
                    Delegate your {token.symbol ?? "governance"} tokens to activate voting power, then
                    submit a proposal through UpsilonDAO.
                  </p>
                </div>
              )}
            </div>
          </main>
        </div>

        {/* <footer className="mt-12 border-t border-white/5 pt-6 text-center text-xs text-slate-600">
          UpsilonDAO · Powered by {token.name ?? "governance"} ({token.symbol ?? "—"})
        </footer> */}
      </div>

      <TxOverlay visible={isConfirming || txSuccess} success={txSuccess} hash={txHash} />
    </div>
  );
}

function Metric({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.03] px-4 py-3 backdrop-blur-sm">
      <div className="mb-1 flex items-center gap-1.5">
        <Icon size={12} className={accent ? "text-amber-400" : "text-slate-500"} />
        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</p>
      </div>
      <p className={`text-lg font-bold ${accent ? "text-amber-400" : "text-white"}`}>{value}</p>
    </div>
  );
}
