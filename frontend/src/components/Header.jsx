import { Wallet, LogOut } from "lucide-react";
import { useAccount, useChainId, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";
import { useDaoParams } from "../context/DaoParamsContext";
import { shortenAddress } from "../lib/utils";

function UpsilonLogo({ className = "h-12 w-12" }) {
  return (
    <div
      className={`${className} flex items-center justify-center rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/20 to-amber-600/5 shadow-lg shadow-amber-500/10`}
    >
      <span className="font-display text-2xl font-bold leading-none text-amber-400">Υ</span>
    </div>
  );
}

export default function Header() {
  const { address, isConnected } = useAccount();
  const { token } = useDaoParams();
  const chainId = useChainId();
  const { connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const networkLabel =
    chainId === 11155111 ? "Sepolia" : chainId === 31337 ? "Anvil" : `Chain ${chainId}`;

  return (
    <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <UpsilonLogo />
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Upsilon
            </h1>
            <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-300">
              DAO
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Govern with{" "}
            <span className="font-medium text-amber-400/90">{token.symbol ?? "—"}</span>
          </p>
        </div>
      </div>

      {isConnected ? (
        <div className="flex items-center gap-3">
          <div className="hidden rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-right sm:block">
            <p className="font-mono text-sm text-white">{shortenAddress(address)}</p>
            <p className="text-xs text-slate-500">{networkLabel} · {chainId}</p>
          </div>
          <button onClick={() => disconnect()} className="btn-ghost flex items-center gap-2">
            <LogOut size={16} />
            Disconnect
          </button>
        </div>
      ) : (
        <button
          onClick={() => connect({ connector: injected() })}
          disabled={isPending}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <Wallet size={18} />
          {isPending ? "Connecting..." : "Connect Wallet"}
        </button>
      )}
    </header>
  );
}
