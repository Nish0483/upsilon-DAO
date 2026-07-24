// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {ERC20Votes} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Nonces} from "@openzeppelin/contracts/utils/Nonces.sol";

/// @title UpsilonToken
/// @notice Local ERC20Votes stub for Foundry tests only.
/// @dev Production upsilon token UPX is deployed multi chain using CREATE2 — https://github.com/Nish0483/upsilon-token-UPX--ERC20-Create2
contract UpsilonToken is ERC20, ERC20Permit, ERC20Votes, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000 ether;

    constructor(address initialOwner) ERC20("Upsilon Token", "UPX") ERC20Permit("Upsilon Token") Ownable(initialOwner) {
        _mint(initialOwner, MAX_SUPPLY);
    }

    /// @notice Owner-only mint for emergency/treasury use. Capped at MAX_SUPPLY.
    function mint(address to, uint256 amount) external onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        _mint(to, amount);
    }

    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Votes) {
        super._update(from, to, value);
    }

    function nonces(address owner) public view override(ERC20Permit, Nonces) returns (uint256) {
        return super.nonces(owner);
    }
}
