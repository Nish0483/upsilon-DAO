// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {UpsilonToken} from "../src/UpsilonToken.sol";
import {UpsilonDAO} from "../src/UpsilonDAO.sol";

contract UpsilonTest is Test {
    UpsilonToken token;
    UpsilonDAO upsilonDAO;

    address deployer = address(this);
    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address recipient = address(0xBEEF);

    uint256 constant THRESHOLD = 1_000 ether;
    uint256 constant DISTRIBUTION = 50_000 ether;

    function setUp() public {
        token = new UpsilonToken(deployer);
        upsilonDAO = new UpsilonDAO(token, 1, 10, 1, THRESHOLD, 4);

        token.transfer(alice, DISTRIBUTION);
        token.transfer(bob, DISTRIBUTION);

        vm.prank(alice);
        token.delegate(alice);
        vm.prank(bob);
        token.delegate(bob);
        vm.roll(block.number + 1);
    }

    function _emptyActions() internal pure returns (address[] memory, uint256[] memory, bytes[] memory) {
        return (new address[](0), new uint256[](0), new bytes[](0));
    }

    function test_createProposal_requiresThreshold() public {
        address low = address(0x1234);
        token.transfer(low, THRESHOLD - 1);
        vm.prank(low);
        token.delegate(low);

        (address[] memory t, uint256[] memory v, bytes[] memory c) = _emptyActions();
        vm.prank(low);
        vm.expectRevert(UpsilonDAO.BelowProposalThreshold.selector);
        upsilonDAO.createProposal("fail", t, v, c);
    }

    function test_createAndVote_succeeds() public {
        (address[] memory t, uint256[] memory v, bytes[] memory c) = _emptyActions();
        vm.prank(alice);
        uint256 id = upsilonDAO.createProposal("Upgrade treasury", t, v, c);

        vm.roll(block.number + 2);
        vm.prank(alice);
        upsilonDAO.castVote(id, true);

        (, , , , , uint256 forVotes, , , , , ) = upsilonDAO.getProposal(id);
        assertEq(forVotes, DISTRIBUTION);
    }

    function test_voteOnSnapshotBlock_reverts() public {
        (address[] memory t, uint256[] memory v, bytes[] memory c) = _emptyActions();
        vm.prank(alice);
        uint256 id = upsilonDAO.createProposal("snapshot edge", t, v, c);

        vm.roll(block.number + 1);
        vm.prank(alice);
        vm.expectRevert(UpsilonDAO.VotingNotStarted.selector);
        upsilonDAO.castVote(id, true);
    }

    function test_cancel_beforeVoting() public {
        (address[] memory t, uint256[] memory v, bytes[] memory c) = _emptyActions();
        vm.prank(alice);
        uint256 id = upsilonDAO.createProposal("cancel me", t, v, c);

        vm.prank(alice);
        upsilonDAO.cancel(id);

        assertEq(uint256(upsilonDAO.state(id)), uint256(UpsilonDAO.ProposalStatus.Canceled));
    }

    function test_queueAndExecute_ethTransfer() public {
        address[] memory targets = new address[](1);
        uint256[] memory values = new uint256[](1);
        bytes[] memory calldatas = new bytes[](1);
        targets[0] = recipient;
        values[0] = 1 ether;
        calldatas[0] = "";

        vm.deal(address(upsilonDAO), 1 ether);

        vm.prank(alice);
        uint256 id = upsilonDAO.createProposal("Send 1 ETH", targets, values, calldatas);

        vm.roll(block.number + 2);
        vm.prank(alice);
        upsilonDAO.castVote(id, true);
        vm.prank(bob);
        upsilonDAO.castVote(id, true);

        vm.roll(block.number + 10);
        upsilonDAO.queue(id);
        vm.roll(block.number + 1);

        uint256 before = recipient.balance;
        upsilonDAO.execute(id);
        assertEq(recipient.balance, before + 1 ether);
        assertEq(uint256(upsilonDAO.state(id)), uint256(UpsilonDAO.ProposalStatus.Executed));
    }

    function test_quorumPercentage() public view {
        assertEq(upsilonDAO.quorumAt(block.number - 1), (token.totalSupply() * 4) / 100);
    }

    function test_receive_eth() public {
        vm.deal(alice, 1 ether);
        vm.expectEmit(true, false, false, true);
        emit UpsilonDAO.TreasuryReceived(alice, 1 ether);
        vm.prank(alice);
        (bool ok,) = address(upsilonDAO).call{value: 1 ether}("");
        assertTrue(ok);
        assertEq(address(upsilonDAO).balance, 1 ether);
    }
}
