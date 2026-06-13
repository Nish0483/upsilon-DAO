// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {UpsilonToken} from "../src/UpsilonToken.sol";
import {UpsilonDAO} from "../src/UpsilonDAO.sol";

contract DeployUpsilon is Script {
    uint256 constant PROPOSAL_THRESHOLD = 1_000 ether;
    uint256 constant QUORUM_NUMERATOR = 4;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        uint256 votingDelay;
        uint256 votingPeriod;
        uint256 timelockDelay;

        if (block.chainid == 31337) {
            votingDelay = 1;
            votingPeriod = 50;
            timelockDelay = 1;
        } else if (block.chainid == 11_155_111) {
            votingDelay = 5;
            votingPeriod = 25;
            timelockDelay = 5;
        } else {
            votingDelay = 100;
            votingPeriod = 4_500;
            timelockDelay = 100;
        }

        vm.startBroadcast(deployerPrivateKey);

        UpsilonToken token = new UpsilonToken(deployer);
        UpsilonDAO upsilonDAO = new UpsilonDAO(
            token,
            votingDelay,
            votingPeriod,
            timelockDelay,
            PROPOSAL_THRESHOLD,
            QUORUM_NUMERATOR
        );

        vm.stopBroadcast();

        console.log("Chain ID:", block.chainid);
        console.log("UpsilonToken:", address(token));
        console.log("UpsilonDAO:", address(upsilonDAO));
        console.log("Deployer:", deployer);
        console.log("Voting delay (blocks):", votingDelay);
        console.log("Voting period (blocks):", votingPeriod);
        console.log("Timelock delay (blocks):", timelockDelay);
    }
}
