import { formatEth, formatVotes, sumEthValues } from "./utils";

/** Must match `UpsilonDAO.ProposalStatus` enum order on-chain. */
export const PROPOSAL_STATUS = {
  PENDING: 0,
  ACTIVE: 1,
  CANCELED: 2,
  DEFEATED: 3,
  SUCCEEDED: 4,
  QUEUED: 5,
  EXECUTED: 6,
};

/** Labels for `UpsilonDAO.ProposalStatus` — must match contract enum. */
export const PROPOSAL_STATUS_LABELS = {
  [PROPOSAL_STATUS.PENDING]: "Pending",
  [PROPOSAL_STATUS.ACTIVE]: "Active",
  [PROPOSAL_STATUS.CANCELED]: "Canceled",
  [PROPOSAL_STATUS.DEFEATED]: "Defeated",
  [PROPOSAL_STATUS.SUCCEEDED]: "Succeeded",
  [PROPOSAL_STATUS.QUEUED]: "Queued",
  [PROPOSAL_STATUS.EXECUTED]: "Executed",
};

/** Parse `getProposal` tuple into named fields (all values from chain). */
export function parseProposalData(proposal) {
  if (!proposal) return null;

  const [
    id,
    proposer,
    description,
    voteStart,
    voteEnd,
    forVotes,
    againstVotes,
    canceled,
    executed,
    eta,
    status,
  ] = proposal;

  const statusNum = Number(status);

  return {
    id,
    proposer,
    description,
    voteStart,
    voteEnd,
    forVotes,
    againstVotes,
    canceled,
    executed,
    eta,
    status,
    statusNum,
    statusLabel: PROPOSAL_STATUS_LABELS[statusNum] ?? "Unknown",
  };
}

export const FLOW_STEPS = [
  { key: "pending", label: "Pending", status: PROPOSAL_STATUS.PENDING },
  { key: "active", label: "Voting", status: PROPOSAL_STATUS.ACTIVE },
  { key: "succeeded", label: "Succeeded", status: PROPOSAL_STATUS.SUCCEEDED },
  { key: "queued", label: "Timelock", status: PROPOSAL_STATUS.QUEUED },
  { key: "executed", label: "Executed", status: PROPOSAL_STATUS.EXECUTED },
];

export function getFlowStepIndex(statusNum) {
  if (statusNum === PROPOSAL_STATUS.CANCELED || statusNum === PROPOSAL_STATUS.DEFEATED) {
    return -1;
  }
  if (statusNum === PROPOSAL_STATUS.SUCCEEDED) return 2;
  if (statusNum === PROPOSAL_STATUS.QUEUED) return 3;
  if (statusNum === PROPOSAL_STATUS.EXECUTED) return 4;
  if (statusNum === PROPOSAL_STATUS.ACTIVE) return 1;
  return 0;
}

export function checkVoteEligibility({
  isConnected,
  statusNum,
  hasVoted,
  snapshotVotes,
  balance,
  currentVotes,
  tokenSymbol = "tokens",
}) {
  if (!isConnected) {
    return {
      allowed: false,
      type: "warning",
      title: "Wallet not connected",
      message: "Connect your wallet to cast a vote on this proposal.",
    };
  }
  if (statusNum !== PROPOSAL_STATUS.ACTIVE) {
    return {
      allowed: false,
      type: "info",
      title: "Voting not open",
      message:
        statusNum === PROPOSAL_STATUS.PENDING
          ? "This proposal is still in the voting delay period. Check back once voting starts."
          : "The voting period for this proposal has ended.",
    };
  }
  if (hasVoted) {
    return {
      allowed: false,
      type: "info",
      title: "Already voted",
      message: "You have already cast your vote on this proposal.",
    };
  }
  if (balance > 0n && currentVotes === 0n) {
    return {
      allowed: false,
      type: "warning",
      title: "Activate voting power",
      message:
        `You hold ${tokenSymbol} but haven't delegated yet. Activate voting power in the sidebar before voting — delegation must happen before the proposal snapshot block.`,
    };
  }
  if (!snapshotVotes || snapshotVotes === 0n) {
    return {
      allowed: false,
      type: "error",
      title: "No voting power",
      message:
        `You had zero ${tokenSymbol} voting power at this proposal's snapshot block, so you cannot vote. You needed to hold delegated ${tokenSymbol} before the proposal was created.`,
    };
  }
  return { allowed: true };
}

export function checkCreateProposalEligibility({
  isConnected,
  votes,
  threshold,
  balance,
  tokenSymbol = "tokens",
}) {
  if (!isConnected) {
    return {
      allowed: false,
      type: "warning",
      title: "Wallet not connected",
      message: "Connect your wallet to create a proposal on UpsilonDAO.",
    };
  }
  if (balance > 0n && votes === 0n) {
    return {
      allowed: false,
      type: "warning",
      title: "Activate voting power",
      message:
        `Delegate your ${tokenSymbol} tokens first to activate voting power. You need delegated votes at or above the proposal threshold.`,
    };
  }
  if (votes < threshold) {
    return {
      allowed: false,
      type: "error",
      title: "Insufficient voting power",
      message: `You need at least ${formatVotes(threshold)} delegated ${tokenSymbol} votes to create a proposal. You currently have ${formatVotes(votes)}.`,
    };
  }
  return { allowed: true };
}

export function checkQueueEligibility({ statusNum }) {
  if (statusNum !== PROPOSAL_STATUS.SUCCEEDED) {
    return {
      allowed: false,
      type: "info",
      title: "Cannot queue yet",
      message: "Only proposals that succeeded (met quorum and majority For) can be queued for timelock.",
    };
  }
  return { allowed: true };
}

export function checkTreasuryEligibility({ treasuryBalance, values }) {
  const required = sumEthValues(values);
  if (required === 0n) return { allowed: true, required: 0n };

  const treasury = treasuryBalance ?? 0n;
  if (treasury < required) {
    return {
      allowed: false,
      type: "error",
      title: "Insufficient treasury",
      message: `Treasury has ${formatEth(treasury)} ETH — need ${formatEth(required)} ETH to execute.`,
      required,
      treasury,
    };
  }
  return { allowed: true, required, treasury };
}

export function checkExecuteEligibility({ statusNum, currentBlock, eta, treasuryBalance, values }) {
  if (statusNum !== PROPOSAL_STATUS.QUEUED) {
    return {
      allowed: false,
      type: "info",
      title: "Not queued",
      message: "This proposal must be queued before it can be executed.",
    };
  }
  if (currentBlock !== undefined && eta && currentBlock < eta) {
    const remaining = Number(eta - currentBlock);
    return {
      allowed: false,
      type: "warning",
      title: "Timelock active",
      message: `Block ${currentBlock} · ${remaining} block${remaining === 1 ? "" : "s"} until execute.`,
    };
  }
  const treasuryCheck = checkTreasuryEligibility({ treasuryBalance, values });
  if (!treasuryCheck.allowed) return treasuryCheck;
  return { allowed: true };
}

export function checkCancelEligibility({ isConnected, statusNum, isProposer }) {
  if (!isConnected) {
    return {
      allowed: false,
      type: "warning",
      title: "Wallet not connected",
      message: "Connect your wallet to cancel this proposal.",
    };
  }
  if (!isProposer) {
    return {
      allowed: false,
      type: "error",
      title: "Not the proposer",
      message: "Only the original proposer can cancel a proposal before voting starts.",
    };
  }
  if (statusNum !== PROPOSAL_STATUS.PENDING) {
    return {
      allowed: false,
      type: "info",
      title: "Cannot cancel",
      message: "Proposals can only be canceled while pending, before the voting period begins.",
    };
  }
  return { allowed: true };
}
