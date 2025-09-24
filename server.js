const express = require("express");
const cors = require("cors");
const path = require("path");
const { ethers } = require("ethers");
require("dotenv").config({ path: path.join(__dirname, 'ecotoken', '.env') });

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Servir archivos estáticos del directorio actual (donde están index.html, etc.)
app.use(express.static(__dirname));

// Servir favicon
app.get('/favicon.ico', (req, res) => {
    res.sendFile(path.join(__dirname, 'favicon.ico'));
});

// Variable global para almacenar la dirección del contrato desplegado
let contractAddress = process.env.CONTRACT_ADDRESS || null;
let ecoTokenContract = null;
let provider = null;

// ABI del contrato EcoToken (solo las funciones que necesitamos)
const EcoTokenABI = [
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)",
    "function totalSupply() view returns (uint256)",
    "function balanceOf(address) view returns (uint256)",
    "function entregarTokens(address to, uint256 amount) returns (bool)",
    "function owner() view returns (address)"
];

// Inicializar conexión con el contrato
async function initContract() {
    try {
        console.log("🔄 Inicializando conexión con blockchain...");
        
        // Configurar provider para conectarse a la red local de Hardhat
        const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
        provider = new ethers.JsonRpcProvider(rpcUrl);
        
        console.log(`🌐 Conectando a: ${rpcUrl}`);
        
        // Verificar conexión
        const network = await provider.getNetwork();
        console.log(`📡 Red detectada: ${network.name} (chainId: ${network.chainId})`);
        
        if (!contractAddress) {
            throw new Error("CONTRACT_ADDRESS no encontrada en .env");
        }
        
        // Obtener el signer (cuenta que puede enviar transacciones)
        // Usamos la cuenta #0 de Hardhat como owner
        const privateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // Account #0
        const wallet = new ethers.Wallet(privateKey, provider);
        
        console.log(`👤 Usando cuenta owner: ${wallet.address}`);
        
        // Crear instancia del contrato
        ecoTokenContract = new ethers.Contract(contractAddress, EcoTokenABI, wallet);
        
        // Verificar que el contrato responde
        const name = await ecoTokenContract.name();
        const symbol = await ecoTokenContract.symbol();
        
        console.log(`✅ Contrato conectado exitosamente!`);
        console.log(`📍 Dirección: ${contractAddress}`);
        console.log(`🏷️  Nombre: ${name}`);
        console.log(`🔤 Símbolo: ${symbol}`);
        
        return true;
    } catch (error) {
        console.error("❌ Error inicializando contrato:", error.message);
        
        // Retry después de 5 segundos
        console.log("🔄 Reintentando en 5 segundos...");
        setTimeout(() => {
            initContract().catch(err => {
                console.error("❌ Contrato aún no responde:", err.message);
            });
        }, 5000);
        
        return false;
    }
}

// Endpoint para obtener información del balance
app.get("/balance/:address", async (req, res) => {
    try {
        if (!ecoTokenContract) {
            return res.status(400).json({ error: "Contrato no inicializado. Deploy el contrato primero." });
        }
        
        const { address } = req.params;
        
        // Verificar si la dirección es válida
        if (!ethers.isAddress(address)) {
            return res.status(400).json({ error: "Dirección inválida" });
        }
        
        console.log(`💰 Consultando balance para: ${address}`);
        
        // Intentar obtener el balance
        let balance;
        try {
            balance = await ecoTokenContract.balanceOf(address);
            console.log(`📊 Balance raw: ${balance}`);
        } catch (balanceError) {
            console.error("⚠️  Error en balanceOf:", balanceError.message);
            // Si es un contrato nuevo, el usuario no tendrá tokens aún
            balance = ethers.parseUnits("0", 18);
        }
        
        // Convertir de wei a tokens (dividir por 10^18)
        const balanceFormatted = ethers.formatUnits(balance, 18);
        const balanceNumber = parseFloat(balanceFormatted);
        
        console.log(`✅ Balance de ${address}: ${balanceNumber} ECO`);
        
        res.json({
            address: address,
            balance: balanceNumber,
            balanceWei: balance.toString(),
            formatted: `${balanceNumber} ECO`
        });
        
    } catch (error) {
        console.error("❌ Error en endpoint balance:", error);
        res.status(500).json({ 
            error: "Error consultando balance", 
            details: error.message 
        });
    }
});

// Endpoint para entregar tokens
app.post("/entregarTokens", async (req, res) => {
    try {
        if (!ecoTokenContract) {
            return res.status(400).json({ error: "Contrato no inicializado" });
        }
        
        const { direccion, cantidad } = req.body;
        
        if (!direccion || !cantidad) {
            return res.status(400).json({ error: "Faltan parámetros: direccion y cantidad" });
        }
        
        if (!ethers.isAddress(direccion)) {
            return res.status(400).json({ error: "Dirección inválida" });
        }
        
        // Convertir cantidad a wei (multiplicar por 10^18)
        const cantidadWei = ethers.parseUnits(cantidad.toString(), 18);
        
        console.log(`🎁 Entregando ${cantidad} tokens a ${direccion}`);
        console.log(`📦 Cantidad en wei: ${cantidadWei}`);
        
        // Ejecutar la transacción
        const tx = await ecoTokenContract.entregarTokens(direccion, cantidadWei);
        console.log(`📝 Transacción enviada: ${tx.hash}`);
        
        // Esperar confirmación
        const receipt = await tx.wait();
        console.log(`✅ Transacción confirmada en bloque: ${receipt.blockNumber}`);
        
        // Obtener el nuevo balance
        const newBalance = await ecoTokenContract.balanceOf(direccion);
        const newBalanceFormatted = ethers.formatUnits(newBalance, 18);
        
        res.json({
            success: true,
            message: `Se entregaron ${cantidad} tokens exitosamente`,
            transactionHash: tx.hash,
            blockNumber: receipt.blockNumber,
            recipient: direccion,
            amount: cantidad,
            newBalance: parseFloat(newBalanceFormatted)
        });
        
    } catch (error) {
        console.error("❌ Error entregando tokens:", error);
        res.status(500).json({ 
            error: "Error entregando tokens", 
            details: error.message 
        });
    }
});

// Endpoint de estado del servidor
app.get("/health", (req, res) => {
    res.json({
        status: "OK",
        timestamp: new Date().toISOString(),
        contract: contractAddress ? "Conectado" : "No conectado",
        contractAddress: contractAddress
    });
});

// Endpoint para inicializar contrato manualmente
app.post("/initContract", async (req, res) => {
    try {
        const success = await initContract();
        if (success) {
            res.json({ success: true, message: "Contrato inicializado exitosamente" });
        } else {
            res.status(500).json({ success: false, message: "Error inicializando contrato" });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor EcoToken escuchando en http://localhost:${PORT}`);
    console.log(`💚 Endpoints disponibles:`);
    console.log(`   GET  /health - Estado del servidor`);
    console.log(`   POST /initContract - Inicializar contrato`);
    console.log(`   POST /entregarTokens - Entregar tokens`);
    console.log(`   GET  /balance/:address - Consultar balance`);
    
    // Inicializar contrato automáticamente
    initContract();
});

// Manejo de errores no capturados
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    process.exit(1);
});