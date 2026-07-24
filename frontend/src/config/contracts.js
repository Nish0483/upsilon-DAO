import upsToken from "@shared/ups-token.json";

/**
 * Canonical UPX token — pre-deployed CREATE2 (not deployed from this repo).
 * https://github.com/Nish0483/upsilon-token-UPX--ERC20-Create2
 */
export const UPS_TOKEN = {
  name: upsToken.name,
  symbol: upsToken.symbol,
  decimals: upsToken.decimals,
  address: import.meta.env.VITE_TOKEN_ADDRESS || upsToken.address,
  chainId: Number(import.meta.env.VITE_CHAIN_ID || upsToken.chainId),
  chainName: upsToken.chainName,
  faucetUrl: import.meta.env.VITE_FAUCET_URL || upsToken.faucetUrl,
  explorerUrl: upsToken.explorerUrl,
  repo: upsToken.repo,
  maxSupply: upsToken.maxSupply,
};

/** Chain where VITE_* addresses are deployed. All reads use this — not the wallet chain. */
export const TARGET_CHAIN_ID = Number(UPS_TOKEN.chainId);

export const TOKEN_ADDRESS = UPS_TOKEN.address;

export const FAUCET_URL = UPS_TOKEN.faucetUrl;

/** True when wallet is connected to the app's target chain (Sepolia by default). */
export function isTargetChain(chainId) {
  return chainId != null && Number(chainId) === TARGET_CHAIN_ID;
}

export const UPSILON_DAO_ADDRESS =
  import.meta.env.VITE_UPSILON_DAO_ADDRESS ||
  import.meta.env.VITE_UPSILON_ADDRESS ||
  import.meta.env.VITE_DAO_ADDRESS ||
  upsToken.daoAddress;
