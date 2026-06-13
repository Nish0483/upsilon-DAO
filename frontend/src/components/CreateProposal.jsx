import { useState } from "react";
import { Check, Copy, FileText, Loader2 } from "lucide-react";
import { useAccount, useBalance, useReadContract, useWriteContract } from "wagmi";
import { isAddress, parseEther } from "viem";
import UpsilonDAOABI from "../abis/UpsilonDAO.json";
import UpsilonTokenABI from "../abis/UpsilonToken.json";
import { TARGET_CHAIN_ID, TOKEN_ADDRESS, UPSILON_DAO_ADDRESS } from "../config/contracts";
import { useDaoParams } from "../context/DaoParamsContext";
import { useModal } from "../context/ModalContext";
import { checkCreateProposalEligibility } from "../lib/governance";
import { formatEth } from "../lib/utils";

const PROPOSAL_TYPES = [
  { id: "signaling", label: "Signaling", desc: "Off-chain intent, no execution" },
  { id: "transfer", label: "ETH Transfer", desc: "Send ETH from UpsilonDAO treasury" },
];

export default function CreateProposal({ onTx, disabled }) {
  const { address, isConnected } = useAccount();
  const { showAlert } = useModal();
  const { dao, token } = useDaoParams();
  const { writeContract, isPending } = useWriteContract();
  const [description, setDescription] = useState("");
  const [type, setType] = useState("signaling");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [addressCopied, setAddressCopied] = useState(false);

  const copyDaoAddress = async () => {
    try {
      await navigator.clipboard.writeText(UPSILON_DAO_ADDRESS);
      setAddressCopied(true);
      setTimeout(() => setAddressCopied(false), 2000);
    } catch {
      showAlert({
        type: "error",
        title: "Copy failed",
        message: "Could not copy the DAO address to your clipboard.",
      });
    }
  };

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

  const { data: treasury } = useBalance({
    address: UPSILON_DAO_ADDRESS,
    chainId: TARGET_CHAIN_ID,
    query: { enabled: type === "transfer" },
  });
  const treasuryBalance = treasury?.value ?? 0n;
  const transferAmount = amount && !Number.isNaN(Number(amount)) ? parseEther(amount) : 0n;
  const treasuryShort = type === "transfer" && transferAmount > 0n && treasuryBalance < transferAmount;

  const eligibility = checkCreateProposalEligibility({
    isConnected,
    votes: votes ?? 0n,
    threshold,
    balance: balance ?? 0n,
    tokenSymbol: token.symbol ?? "tokens",
  });

  const buildActions = () => {
    if (type === "signaling") {
      return { targets: [], values: [], calldatas: [] };
    }
    if (!isAddress(recipient)) throw new Error("Invalid recipient address");
    const eth = Number(amount);
    if (!amount || Number.isNaN(eth) || eth <= 0) throw new Error("Enter a valid ETH amount");
    return {
      targets: [recipient],
      values: [parseEther(amount)],
      calldatas: ["0x"],
    };
  };

  const handleSubmit = () => {
    if (!description.trim()) {
      showAlert({
        type: "warning",
        title: "Description required",
        message: "Add a description explaining the goals and expected outcome of your proposal.",
      });
      return;
    }

    if (!eligibility.allowed) {
      showAlert({
        type: eligibility.type,
        title: eligibility.title,
        message: eligibility.message,
      });
      return;
    }

    try {
      const { targets, values, calldatas } = buildActions();
      writeContract(
        {
          address: UPSILON_DAO_ADDRESS,
          abi: UpsilonDAOABI.abi,
          functionName: "createProposal",
          args: [description.trim(), targets, values, calldatas],
        },
        {
          onSuccess: (hash) => {
            setDescription("");
            setRecipient("");
            setAmount("");
            showAlert({
              type: "success",
              title: "Proposal submitted",
              message: "Your proposal was submitted to UpsilonDAO. Voting will open after the voting delay.",
            });
            onTx?.(hash);
          },
          onError: (e) => {
            showAlert({
              type: "error",
              title: "Submission failed",
              message: e.shortMessage || e.message || "Could not submit proposal.",
            });
          },
        },
      );
    } catch (e) {
      showAlert({
        type: "error",
        title: "Invalid proposal",
        message: e.message,
      });
    }
  };

  const handleClick = () => {
    if (!eligibility.allowed) {
      showAlert({
        type: eligibility.type,
        title: eligibility.title,
        message: eligibility.message,
      });
      return;
    }
    if (treasuryShort) {
      showAlert({
        type: "warning",
        title: "Treasury underfunded",
        message: `Treasury ${formatEth(treasuryBalance)} / ${formatEth(transferAmount)} ETH. Fund before execute.`,
        confirmLabel: "Submit anyway",
        cancelLabel: "Go back",
        onConfirm: handleSubmit,
      });
      return;
    }
    handleSubmit();
  };

  return (
    <div className="panel !p-5">
      <div className="panel-header !mb-4">
        <FileText className="h-4 w-4 text-amber-400" />
        <div>
          <h2 className="!text-base">New Proposal</h2>
          <p className="text-[11px] text-slate-500">Submit to UpsilonDAO</p>
        </div>
      </div>

      {!isConnected && (
        <div className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">
          Connect your wallet to create a proposal.
        </div>
      )}

      {isConnected && !eligibility.allowed && (
        <div className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">
          {eligibility.message}
        </div>
      )}

      <div className="space-y-3.5">
        <div className="flex gap-2">
          {PROPOSAL_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`flex-1 rounded-xl border px-3 py-2 text-left transition-all ${
                type === t.id
                  ? "border-amber-400/40 bg-amber-500/10"
                  : "border-white/5 bg-white/5 hover:bg-white/10"
              }`}
            >
              <p className="text-sm font-medium text-white">{t.label}</p>
              <p className="text-[11px] text-slate-500">{t.desc}</p>
            </button>
          ))}
        </div>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your UpsilonDAO proposal — goals, rationale, and expected outcome..."
          className="input min-h-[99px] !py-2.5 resize-none"
          disabled={!isConnected}
        />

        {type === "transfer" && (
          <div className="space-y-2.5 rounded-xl border border-white/5 bg-black/20 p-3.5">
            <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">UpsilonDAO treasury</span>
                <button
                  type="button"
                  onClick={copyDaoAddress}
                  title="Copy DAO address"
                  className="rounded-md p-1 text-slate-500 transition-colors hover:bg-white/10 hover:text-amber-300"
                >
                  {addressCopied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <span className={treasuryBalance > 0n ? "font-medium text-emerald-400" : "font-medium text-rose-400"}>
                {formatEth(treasuryBalance)} ETH
              </span>
            </div>
            {treasuryShort && (
              <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">
                Treasury below transfer amount — fund before execute.
              </p>
            )}
            <input
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Recipient address (0x...)"
              className="input font-mono text-sm"
              disabled={!isConnected}
            />
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount in ETH"
              type="number"
              min="0"
              step="0.001"
              className="input"
              disabled={!isConnected}
            />
            <p className="text-[11px] text-slate-500">
              Fund treasury before execution.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={handleClick}
          disabled={isPending || disabled}
          className="btn-primary flex w-full items-center justify-center gap-2 !py-2 disabled:opacity-40"
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Submitting..." : "Submit to UpsilonDAO"}
        </button>
      </div>
    </div>
  );
}
