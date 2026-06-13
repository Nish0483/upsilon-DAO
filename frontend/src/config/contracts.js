/** Chain where VITE_* addresses are deployed. All reads use this — not the wallet chain. */
export const TARGET_CHAIN_ID = Number(
  import.meta.env.VITE_CHAIN_ID || 11155111,
);

export const TOKEN_ADDRESS =
  import.meta.env.VITE_TOKEN_ADDRESS ||
  "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export const UPSILON_DAO_ADDRESS =
  import.meta.env.VITE_UPSILON_DAO_ADDRESS ||
  import.meta.env.VITE_UPSILON_ADDRESS ||
  import.meta.env.VITE_DAO_ADDRESS ||
  "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
