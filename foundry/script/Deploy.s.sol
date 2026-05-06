// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/ArcSilverV2.sol";
import "../src/SilverSwapV2.sol";

/**
 * @title Deploy
 * @dev Deployment script for ArcSilverV2 and SilverSwapV2 contracts.
 * 
 * Usage:
 * 1. Set environment variables:
 *    export PRIVATE_KEY=<your_private_key>
 *    export TREASURY_ADDRESS=<treasury_address>
 * 
 * 2. Deploy to Arc Testnet:
 *    forge script script/Deploy.s.sol:DeployScript --rpc-url https://rpc.testnet.arc.network --broadcast --verify
 * 
 * Arc Testnet Details:
 * - Chain ID: 5042002
 * - RPC: https://rpc.testnet.arc.network
 * - Explorer: https://testnet.arcscan.app
 */
contract DeployScript is Script {
    function run() external {
        // Get deployment parameters from environment
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address treasury = vm.envAddress("TREASURY_ADDRESS");
        address deployer = vm.addr(deployerPrivateKey);
        
        console.log("Deploying contracts with deployer:", deployer);
        console.log("Treasury address:", treasury);
        
        vm.startBroadcast(deployerPrivateKey);
        
        // 1. Deploy ArcSilverV2 token
        ArcSilverV2 silverToken = new ArcSilverV2(deployer);
        console.log("ArcSilverV2 deployed at:", address(silverToken));
        
        // 2. Deploy SilverSwapV2 exchange
        SilverSwapV2 silverSwap = new SilverSwapV2(
            address(silverToken),
            treasury,
            deployer
        );
        console.log("SilverSwapV2 deployed at:", address(silverSwap));
        
        // 3. Set SilverSwap as the minter for ArcSilverV2
        silverToken.setMinter(address(silverSwap));
        console.log("SilverSwapV2 set as minter for ArcSilverV2");
        
        // 4. Update initial silver price ($0.92/gram = 0.92e18)
        // This can be updated later via updatePrice()
        silverSwap.updatePrice(92 * 10**16);
        console.log("Initial silver price set: $0.92/gram");
        
        vm.stopBroadcast();
        
        console.log("");
        console.log("=== Deployment Complete ===");
        console.log("ArcSilverV2 (AGRC):", address(silverToken));
        console.log("SilverSwapV2:", address(silverSwap));
        console.log("");
        console.log("Next steps:");
        console.log("1. Fund SilverSwapV2 with USDC for sell liquidity");
        console.log("2. Update contracts.ts with new addresses");
        console.log("3. Update price via silverSwap.updatePrice()");
    }
}

/**
 * @title DeployOnly
 * @dev Minimal deployment without configuration (useful for testing)
 */
contract DeployOnlyScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Deploy with deployer as treasury temporarily
        ArcSilverV2 silverToken = new ArcSilverV2(deployer);
        SilverSwapV2 silverSwap = new SilverSwapV2(
            address(silverToken),
            deployer, // treasury = deployer
            deployer
        );
        
        // Set minter
        silverToken.setMinter(address(silverSwap));
        
        vm.stopBroadcast();
        
        console.log("ArcSilverV2:", address(silverToken));
        console.log("SilverSwapV2:", address(silverSwap));
    }
}
