// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC5805} from "@openzeppelin/contracts/interfaces/IERC5805.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Address} from "@openzeppelin/contracts/utils/Address.sol";

/// @title UpsilonDAO
/// @notice On-chain governance with snapshot voting, quorum, timelock, and executable proposals.
/// @dev Voting token is UPX. See https://github.com/Nish0483/upsilon-token-UPX--ERC20-Create2
contract UpsilonDAO is ReentrancyGuard {
    using Address for address;

    enum ProposalStatus {
        Pending,
        Active,
        Canceled,
        Defeated,
        Succeeded,
        Queued,
        Executed
    }

    struct Proposal {
        uint256 id;
        address proposer;
        string description;
        uint256 voteStart;
        uint256 voteEnd;
        uint256 forVotes;
        uint256 againstVotes;
        bool canceled;
        bool executed;
        uint256 eta;
    }

    IERC5805 public immutable token;

    uint256 public proposalCount;
    uint256 public immutable votingDelay;
    uint256 public immutable votingPeriod;
    uint256 public immutable timelockDelay;
    uint256 public immutable proposalThreshold;
    uint256 public immutable quorumNumerator;
    uint256 public constant QUORUM_DENOMINATOR = 100;

    mapping(uint256 => Proposal) private _proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => address[]) private _targets;
    mapping(uint256 => uint256[]) private _values;
    mapping(uint256 => bytes[]) private _calldatas;

    event ProposalCreated(
        uint256 indexed id,
        address indexed proposer,
        string description,
        address[] targets,
        uint256[] values,
        bytes[] calldatas,
        uint256 voteStart,
        uint256 voteEnd
    );
    event VoteCast(address indexed voter, uint256 indexed proposalId, bool support, uint256 weight);
    event ProposalCanceled(uint256 indexed id);
    event ProposalQueued(uint256 indexed id, uint256 eta);
    event ProposalExecuted(uint256 indexed id);
    event TreasuryReceived(address indexed from, uint256 amount);

    error ProposalNotFound();
    error InvalidProposalLength();
    error BelowProposalThreshold();
    error ProposalCanceledError();
    error VotingNotStarted();
    error VotingEnded();
    error AlreadyVoted();
    error NoVotingWeight();
    error NotProposer();
    error VotingAlreadyStarted();
    error InvalidProposalState();
    error ProposalDefeated();
    error QuorumNotMet();
    error TimelockActive();
    error AlreadyQueued();
    error NotQueued();

    constructor(
        IERC5805 _token,
        uint256 _votingDelay,
        uint256 _votingPeriod,
        uint256 _timelockDelay,
        uint256 _proposalThreshold,
        uint256 _quorumNumerator
    ) {
        require(_quorumNumerator <= QUORUM_DENOMINATOR, "Invalid quorum");
        require(address(_token) != address(0), "Invalid token");
        token = _token;
        votingDelay = _votingDelay;
        votingPeriod = _votingPeriod;
        timelockDelay = _timelockDelay;
        proposalThreshold = _proposalThreshold;
        quorumNumerator = _quorumNumerator;
    }

    receive() external payable {
        emit TreasuryReceived(msg.sender, msg.value);
    }

    function quorumAt(uint256 timepoint) public view returns (uint256) {
        return (token.getPastTotalSupply(timepoint) * quorumNumerator) / QUORUM_DENOMINATOR;
    }

    function createProposal(
        string calldata description,
        address[] calldata targets,
        uint256[] calldata values,
        bytes[] calldata calldatas
    ) external returns (uint256) {
        if (targets.length != values.length || targets.length != calldatas.length) {
            revert InvalidProposalLength();
        }

        uint256 snapshot = block.number == 0 ? 0 : block.number - 1;
        if (token.getPastVotes(msg.sender, snapshot) < proposalThreshold) {
            revert BelowProposalThreshold();
        }

        proposalCount++;
        uint256 id = proposalCount;
        uint256 voteStart = block.number + votingDelay;
        uint256 voteEnd = voteStart + votingPeriod;

        Proposal storage p = _proposals[id];
        p.id = id;
        p.proposer = msg.sender;
        p.description = description;
        p.voteStart = voteStart;
        p.voteEnd = voteEnd;

        for (uint256 i = 0; i < targets.length; i++) {
            _targets[id].push(targets[i]);
            _values[id].push(values[i]);
            _calldatas[id].push(calldatas[i]);
        }

        emit ProposalCreated(id, msg.sender, description, targets, values, calldatas, voteStart, voteEnd);
        return id;
    }

    function castVote(uint256 proposalId, bool support) external {
        Proposal storage p = _requireProposal(proposalId);
        if (p.canceled) revert ProposalCanceledError();
        if (block.number <= p.voteStart) revert VotingNotStarted();
        if (block.number > p.voteEnd) revert VotingEnded();
        if (hasVoted[proposalId][msg.sender]) revert AlreadyVoted();

        uint256 weight = token.getPastVotes(msg.sender, p.voteStart);
        if (weight == 0) revert NoVotingWeight();

        if (support) {
            p.forVotes += weight;
        } else {
            p.againstVotes += weight;
        }
        hasVoted[proposalId][msg.sender] = true;

        emit VoteCast(msg.sender, proposalId, support, weight);
    }

    function cancel(uint256 proposalId) external {
        Proposal storage p = _requireProposal(proposalId);
        if (msg.sender != p.proposer) revert NotProposer();
        if (block.number >= p.voteStart) revert VotingAlreadyStarted();
        if (p.canceled || p.executed) revert InvalidProposalState();

        p.canceled = true;
        emit ProposalCanceled(proposalId);
    }

    function queue(uint256 proposalId) external {
        Proposal storage p = _requireProposal(proposalId);
        _requireSucceeded(p);
        if (p.eta != 0) revert AlreadyQueued();

        p.eta = block.number + timelockDelay;
        emit ProposalQueued(proposalId, p.eta);
    }

    function execute(uint256 proposalId) external nonReentrant {
        Proposal storage p = _requireProposal(proposalId);
        if (p.canceled) revert ProposalCanceledError();
        if (p.executed) revert InvalidProposalState();
        if (p.eta == 0) revert NotQueued();
        if (block.number < p.eta) revert TimelockActive();

        p.executed = true;

        address[] storage targets = _targets[proposalId];
        uint256[] storage values = _values[proposalId];
        bytes[] storage calldatas = _calldatas[proposalId];

        for (uint256 i = 0; i < targets.length; i++) {
            (bool success, bytes memory returndata) = targets[i].call{value: values[i]}(calldatas[i]);
            Address.verifyCallResult(success, returndata);
        }

        emit ProposalExecuted(proposalId);
    }

    function state(uint256 proposalId) public view returns (ProposalStatus) {
        Proposal storage p = _proposals[proposalId];
        if (p.id == 0) revert ProposalNotFound();
        if (p.executed) return ProposalStatus.Executed;
        if (p.canceled) return ProposalStatus.Canceled;
        if (block.number <= p.voteStart) return ProposalStatus.Pending;
        if (block.number <= p.voteEnd) return ProposalStatus.Active;
        if (!_isSucceeded(p)) return ProposalStatus.Defeated;
        if (p.eta != 0) return ProposalStatus.Queued;
        return ProposalStatus.Succeeded;
    }

    function getProposal(uint256 id)
        external
        view
        returns (
            uint256 _id,
            address proposer,
            string memory description,
            uint256 voteStart,
            uint256 voteEnd,
            uint256 forVotes,
            uint256 againstVotes,
            bool canceled,
            bool executed,
            uint256 eta,
            ProposalStatus status
        )
    {
        Proposal storage p = _proposals[id];
        if (p.id == 0) revert ProposalNotFound();
        return (
            p.id,
            p.proposer,
            p.description,
            p.voteStart,
            p.voteEnd,
            p.forVotes,
            p.againstVotes,
            p.canceled,
            p.executed,
            p.eta,
            state(id)
        );
    }

    function getProposalActions(uint256 id)
        external
        view
        returns (address[] memory targets, uint256[] memory values, bytes[] memory calldatas)
    {
        if (_proposals[id].id == 0) revert ProposalNotFound();
        return (_targets[id], _values[id], _calldatas[id]);
    }

    function _requireProposal(uint256 proposalId) internal view returns (Proposal storage p) {
        p = _proposals[proposalId];
        if (p.id == 0) revert ProposalNotFound();
    }

    function _isSucceeded(Proposal storage p) internal view returns (bool) {
        return p.forVotes > p.againstVotes && p.forVotes + p.againstVotes >= quorumAt(p.voteStart);
    }

    function _requireSucceeded(Proposal storage p) internal view {
        if (block.number <= p.voteEnd) revert VotingEnded();
        if (p.canceled || p.executed) revert InvalidProposalState();
        if (p.forVotes <= p.againstVotes) revert ProposalDefeated();
        if (p.forVotes + p.againstVotes < quorumAt(p.voteStart)) revert QuorumNotMet();
    }
}
