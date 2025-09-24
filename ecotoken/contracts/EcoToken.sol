// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract EcoToken is ERC20 {
    address public owner;
    
    constructor() ERC20("EcoToken", "ECO") {
        owner = msg.sender;
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

    // Función para entregar tokens (mint nuevos tokens)
    function entregarTokens(address recipient, uint256 amount) public {
        require(msg.sender == owner, "Solo el owner puede entregar tokens");
        _mint(recipient, amount);
    }
    
    // Función alternativa para transferir desde el owner
    function transferirDesdeOwner(address recipient, uint256 amount) public {
        require(msg.sender == owner, "Solo el owner puede transferir");
        _transfer(owner, recipient, amount);
    }
}