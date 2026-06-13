import { useReadContracts } from "wagmi";
import UpsilonDAOABI from "../abis/UpsilonDAO.json";
import { TARGET_CHAIN_ID, UPSILON_DAO_ADDRESS } from "../config/contracts";

const abi = UpsilonDAOABI.abi;
const address = UPSILON_DAO_ADDRESS;

const PARAM_CALLS = [
  "votingDelay",
  "votingPeriod",
  "timelockDelay",
  "proposalThreshold",
  "quorumNumerator",
  "QUORUM_DENOMINATOR",
  "token",
].map((functionName) => ({
  address,
  abi,
  functionName,
  chainId: TARGET_CHAIN_ID,
}));

export function useUpsilonDAO() {
  const { data, isLoading, isError, error, refetch, isFetching } = useReadContracts({
    contracts: PARAM_CALLS,
    query: { enabled: !!address },
  });

  const results = data?.map((r) => (r.status === "success" ? r.result : undefined)) ?? [];
  const failures = data?.filter((r) => r.status === "failure") ?? [];

  const [
    votingDelay,
    votingPeriod,
    timelockDelay,
    proposalThreshold,
    quorumNumerator,
    quorumDenominator,
    daoTokenAddress,
  ] = results;

  const quorumPercent =
    quorumNumerator != null && quorumDenominator != null && quorumDenominator > 0n
      ? Number((quorumNumerator * 100n) / quorumDenominator)
      : undefined;

  const loaded =
    votingDelay != null &&
    votingPeriod != null &&
    timelockDelay != null &&
    proposalThreshold != null &&
    quorumNumerator != null &&
    quorumDenominator != null;

  return {
    address,
    chainId: TARGET_CHAIN_ID,
    votingDelay,
    votingPeriod,
    timelockDelay,
    proposalThreshold,
    quorumNumerator,
    quorumDenominator,
    quorumPercent,
    daoTokenAddress,
    loaded,
    isLoading: isLoading || isFetching,
    isError: isError || failures.length > 0,
    error: error ?? failures[0]?.error,
    refetch,
  };
}
