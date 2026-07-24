import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatEther, parseEther } from "viem";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function shortenAddress(address, chars = 4) {
  if (!address) return "";
  return `${address.slice(0, 2 + chars)}...${address.slice(-chars)}`;
}

export function formatVotes(value) {
  if (value === undefined || value === null) return "0";
  return Number(formatEther(value)).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });
}

export function formatEth(value) {
  if (value === undefined || value === null) return "0";
  const n = Number(formatEther(value));
  return n.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

export function formatBlocks(value) {
  if (value === undefined || value === null) return "—";
  return `${value.toString()} Blocks`;
}

export function formatBlockNumber(value) {
  if (value === undefined || value === null) return "—";
  return value.toString();
}

const TX_EXPLORER_BASE = {
  1: "https://etherscan.io/tx/",
  11155111: "https://sepolia.etherscan.io/tx/",
  31337: null,
};

export function getTxExplorerUrl(txHash, chainId) {
  if (!txHash) return null;
  const base = TX_EXPLORER_BASE[Number(chainId)];
  return base ? `${base}${txHash}` : null;
}

export function sumEthValues(values) {
  if (!values?.length) return 0n;
  return values.reduce((sum, v) => sum + BigInt(v ?? 0), 0n);
}

export function isEthTransferProposal(targets, values) {
  if (!targets?.length) return false;
  return sumEthValues(values) > 0n;
}

export function parseTokenAmount(value) {
  if (!value || Number.isNaN(Number(value))) return 0n;
  return parseEther(value);
}
