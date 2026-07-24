import { Wallet, LogOut, Droplets, Loader2 } from "lucide-react";
import { useAccount, useBalance, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { FAUCET_URL, TARGET_CHAIN_ID, UPS_TOKEN, isTargetChain } from "../config/contracts";
import { useDaoParams } from "../context/DaoParamsContext";
import { useWalletChainId } from "../hooks/useWalletChainId";
import { formatEth, shortenAddress } from "../lib/utils";
import UpsilonLogo from "./UpsilonLogo";

export default function Header() {
  const { address, isConnected } = useAccount();
  const chainId = useWalletChainId();
  const { token } = useDaoParams();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const { data: ethBalance } = useBalance({
    address,
    query: { enabled: !!address && isTargetChain(chainId) },
  });
  const wrongChain = Boolean(isConnected && chainId != null && !isTargetChain(chainId));
  const networkLabel =
    Number(chainId) === 11155111
      ? "Sepolia"
      : Number(chainId) === 31337
        ? "Anvil"
        : chainId != null
          ? `Chain ${chainId}`
          : "…";
  const symbol = token.symbol ?? UPS_TOKEN.symbol;

  return (
    <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
          <UpsilonLogo className="h-8 w-8" />
        </div>
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ups<span className="text-accent">ilon</span>
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">
              DAO
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={FAUCET_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-surface-border bg-surface-overlay/60 px-4 text-sm text-zinc-400 transition-colors hover:bg-surface-overlay hover:text-white"
          title={`${UPS_TOKEN.symbol} faucet · ${UPS_TOKEN.chainName}`}
        >
          <Droplets size={16} />
          {symbol} Faucet
        </a>

        {isConnected ? (
          <>
            <div
              className={`hidden h-11 items-center gap-2 rounded-xl border px-4 sm:inline-flex ${
                wrongChain
                  ? "border-rose-500/40 bg-rose-500/10"
                  : "border-surface-border bg-surface-overlay"
              }`}
            >
              <span className="font-mono text-sm text-white">{shortenAddress(address, 2)}</span>
              <span className="text-zinc-600">·</span>
              {wrongChain ? (
                <button
                  type="button"
                  onClick={() => switchChain({ chainId: TARGET_CHAIN_ID })}
                  disabled={isSwitching}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-400 underline-offset-2 hover:underline disabled:pointer-events-none disabled:opacity-50"
                  title={`Wallet reports chain ${chainId} (0x${Number(chainId).toString(16)}). Sepolia is ${TARGET_CHAIN_ID}.`}
                >
                  {isSwitching ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Processing…
                    </>
                  ) : (
                    `Switch to ${UPS_TOKEN.chainName}`
                  )}
                </button>
              ) : (
                <>
                  <span className="text-sm text-zinc-400">{networkLabel}</span>
                  {ethBalance != null && (
                    <>
                      <span className="text-zinc-600">·</span>
                      <span className="text-sm text-zinc-400">{formatEth(ethBalance.value)} ETH</span>
                    </>
                  )}
                </>
              )}
            </div>
            <button
              onClick={() => disconnect()}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-surface-border bg-surface-overlay/60 px-4 text-sm font-medium text-zinc-300 transition-colors hover:bg-surface-overlay hover:text-white"
            >
              <LogOut size={16} />
              Disconnect
            </button>
          </>
        ) : (
          <button
            onClick={() => connect({ connector: connectors[0] })}
            disabled={isPending || !connectors[0]}
            className="btn-primary inline-flex h-11 items-center justify-center gap-2 !py-0 disabled:pointer-events-none disabled:opacity-50"
          >
            {isPending ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Processing…
              </>
            ) : (
              <>
                <Wallet size={18} />
                Connect Wallet
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
