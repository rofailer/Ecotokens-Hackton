const { ethers } = require("hardhat");
const fs = require("fs");

async function main() {
    console.log("🚀 Iniciando deploy del contrato EcoToken...\n");
    
    const [deployer] = await ethers.getSigners();
    console.log("📝 Desplegando contrato con la cuenta:", deployer.address);
    
    const deployerBalance = await ethers.provider.getBalance(deployer.address);
    console.log("💰 Balance del deployer:", ethers.formatEther(deployerBalance), "ETH\n");

    // Deploy del contrato EcoToken
    console.log("🔨 Desplegando EcoToken...");
    const EcoToken = await ethers.getContractFactory("EcoToken");
    const ecoToken = await EcoToken.deploy(); // Sin parámetros según el constructor actual

    await ecoToken.waitForDeployment();
    
    const contractAddress = await ecoToken.getAddress();
    console.log("✅ EcoToken desplegado exitosamente!");
    console.log("📍 Dirección del contrato:", contractAddress);
    
    // Verificar información del token
    const name = await ecoToken.name();
    const symbol = await ecoToken.symbol();
    const totalSupply = await ecoToken.totalSupply();
    const decimals = await ecoToken.decimals();
    
    console.log("\n📊 Información del token:");
    console.log("   Nombre:", name);
    console.log("   Símbolo:", symbol);
    console.log("   Decimales:", decimals);
    console.log("   Supply Total:", ethers.formatUnits(totalSupply, decimals), symbol);
    console.log("   Supply (Wei):", totalSupply.toString());
    
    // Guardar la dirección del contrato en .env
    const envPath = '.env';
    let envContent = '';
    
    if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf8');
    }
    
    // Actualizar o agregar CONTRACT_ADDRESS
    if (envContent.includes('CONTRACT_ADDRESS=')) {
        envContent = envContent.replace(/CONTRACT_ADDRESS=.*/, `CONTRACT_ADDRESS=${contractAddress}`);
    } else {
        envContent += `\nCONTRACT_ADDRESS=${contractAddress}`;
    }
    
    fs.writeFileSync(envPath, envContent);
    console.log("💾 Dirección del contrato guardada en .env");
    
    // Verificar balance del deployer en el contrato
    const deployerTokenBalance = await ecoToken.balanceOf(deployer.address);
    console.log("\n💎 Balance del deployer:", ethers.formatUnits(deployerTokenBalance, decimals), symbol);
    
    console.log("\n🎉 Deploy completado exitosamente!");
    console.log("🔗 Para inicializar el servidor, ejecuta:");
    console.log("   node server.js");
    
    return {
        contract: ecoToken,
        address: contractAddress,
        deployer: deployer.address
    };
}

// Solo ejecutar si es llamado directamente
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error("❌ Error en el deploy:", error);
            process.exit(1);
        });
}

module.exports = main;