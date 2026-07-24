import { useAccount, useChainId } from "wagmi";

/** Connected wallet chain id (wagmi account), else config default. */
export function useWalletChainId() {
  const { chainId: accountChainId } = useAccount();
  const configChainId = useChainId();
  return accountChainId ?? configChainId;
}
