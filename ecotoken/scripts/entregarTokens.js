const { ethers } = require("hardhat");

async function main() {
    const [deployer, user] = await ethers.getSigners();

    console.log("Using deployer account:", deployer.address);
    console.log("Using user account:", user.address);

    // Reemplaza "DIRECCION_DEL_CONTRATO" con la dirección real del contrato desplegado
    const ecoTokenAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
    const EcoToken = await ethers.getContractFactory("EcoToken");
    const ecoToken = await EcoToken.attach(ecoTokenAddress);

    const cantidad = ethers.parseUnits("100", 18); // Cantidad de tokens a entregar

    const tx = await ecoToken.connect(deployer).entregarTokens(user.address, cantidad);
    await tx.wait();

    console.log(`Se han entregado ${ethers.formatUnits(cantidad, 18)} EcoTokens a ${user.address}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });