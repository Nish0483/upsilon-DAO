import { useReadContracts } from "wagmi";
import UpsilonTokenABI from "../abis/UpsilonToken.json";
import { TARGET_CHAIN_ID, TOKEN_ADDRESS, UPS_TOKEN } from "../config/contracts";

const abi = UpsilonTokenABI.abi;

export function useUpsilonToken(tokenAddress = TOKEN_ADDRESS) {
  const address = tokenAddress;

  const { data, isLoading, isError, error, refetch, isFetching } = useReadContracts({
    contracts: [
      { address, abi, functionName: "name", chainId: TARGET_CHAIN_ID },
      { address, abi, functionName: "symbol", chainId: TARGET_CHAIN_ID },
      { address, abi, functionName: "decimals", chainId: TARGET_CHAIN_ID },
    ],
    query: { enabled: !!address },
  });

  const [name, onChainSymbol, decimals] =
    data?.map((r) => (r.status === "success" ? r.result : undefined)) ?? [];

  // Canonical brand symbol from shared config (UPX); on-chain used as fallback.
  const symbol = UPS_TOKEN.symbol || onChainSymbol;

  return {
    address,
    name: name ?? UPS_TOKEN.name,
    symbol,
    decimals: decimals ?? UPS_TOKEN.decimals,
    loaded: name != null && symbol != null,
    isLoading: isLoading || isFetching,
    isError,
    error,
    refetch,
  };
}
