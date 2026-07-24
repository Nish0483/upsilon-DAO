// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {IERC5805} from "@openzeppelin/contracts/interfaces/IERC5805.sol";
import {UpsilonDAO} from "../src/UpsilonDAO.sol";

/// @deprecated Prefer DeployDAO.s.sol — UPX is deployed externally via CREATE2.
/// https://github.com/Nish0483/upsilon-token-UPX--ERC20-Create2
contract DeployUpsilon is Script {
    uint256 constant PROPOSAL_THRESHOLD = 1_000 ether;
    uint256 constant QUORUM_NUMERATOR = 4;
    address constant DEFAULT_UPX = 0x57bfdA49355F95799399Deb4ff79aAB8d1971914;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address tokenAddr = vm.envOr("TOKEN_ADDRESS", DEFAULT_UPX);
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

        UpsilonDAO upsilonDAO = new UpsilonDAO(
            IERC5805(tokenAddr),
            votingDelay,
            votingPeriod,
            timelockDelay,
            PROPOSAL_THRESHOLD,
            QUORUM_NUMERATOR
        );

        vm.stopBroadcast();

        console.log("Chain ID:", block.chainid);
        console.log("UPX (external):", tokenAddr);
        console.log("UpsilonDAO:", address(upsilonDAO));
        console.log("Deployer:", deployer);
    }
}
