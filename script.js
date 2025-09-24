// Tabla de puntos por material y tiempo de degradación (en base a la cantidad en Kg)
const puntosPorKg = {
    plastico: { puntosPorKg: 10, tiempoDegradacion: 450 },
    vidrio: { puntosPorKg: 15, tiempoDegradacion: 4000 },
    papel: { puntosPorKg: 5, tiempoDegradacion: 1.5 },
    metal: { puntosPorKg: 20, tiempoDegradacion: 50 }
};

// Lista temporal para almacenar los materiales y cantidades
let listaMateriales = [];

// Función para agregar un material a la lista
function agregarMaterial() {
    const material = document.getElementById("material").value;
    const cantidad = parseFloat(document.getElementById("cantidad").value);

    if (isNaN(cantidad) || cantidad <= 0) {
        alert("Por favor, ingresa una cantidad válida.");
        return;
    }

    // Agregar material y cantidad a la lista
    listaMateriales.push({ material, cantidad });

    // Mostrar la lista de materiales
    mostrarListaMateriales();

    // Limpiar el campo de cantidad
    document.getElementById("cantidad").value = '';
}

// Función para mostrar la lista de materiales en el HTML
function mostrarListaMateriales() {
    const materialListDiv = document.getElementById("material-list");
    materialListDiv.innerHTML = ''; // Limpiar lista anterior

    listaMateriales.forEach((item, index) => {
        const puntosPorMaterial = puntosPorKg[item.material].puntosPorKg;
        const tiempoDegradacion = puntosPorKg[item.material].tiempoDegradacion;
        const puntosTotales = puntosPorMaterial * item.cantidad;

        const materialInfo = `
            <p>
                <strong>${item.material}</strong>: ${item.cantidad} Kg
                - Puntos: ${puntosTotales}
                - Tiempo de degradación: ${tiempoDegradacion} años
                <button onclick="eliminarMaterial(${index})">Eliminar</button>
            </p>
        `;

        materialListDiv.innerHTML += materialInfo;
    });
}

// Función para eliminar un material de la lista
function eliminarMaterial(index) {
    listaMateriales.splice(index, 1);
    mostrarListaMateriales();
}

// Función para calcular y registrar los tokens de todos los materiales en la lista
function calcularTokens() {
    if (listaMateriales.length === 0) {
        document.getElementById("resultado").textContent = "❌ No has agregado ningún material.";
        return;
    }

    let totalPuntos = 0;
    let detalleMateriales = '';
    let impactTotal = 0;

    listaMateriales.forEach(item => {
        const puntosPorMaterial = puntosPorKg[item.material].puntosPorKg;
        const tiempoDegradacion = puntosPorKg[item.material].tiempoDegradacion;
        const puntosTotales = puntosPorMaterial * item.cantidad;
        const impactoItem = tiempoDegradacion * item.cantidad;

        totalPuntos += puntosTotales;
        impactTotal += impactoItem;
        detalleMateriales += `<li>📦 ${item.material}: ${item.cantidad} Kg = ${puntosTotales} tokens</li>`;
    });

    // Mostrar resultado con opción de entregar tokens reales
    document.getElementById("resultado").innerHTML = `
        <div style="padding: 15px; background: #e8f5e8; border-radius: 8px; margin: 10px 0;">
            <p><strong>🎉 ¡Cálculo Completado!</strong></p>
            <ul style="text-align: left; margin: 10px 0;">
                ${detalleMateriales}
            </ul>
            <p><strong>💰 Total de tokens: ${totalPuntos}</strong></p>
            <p><strong>🌱 Impacto ambiental: Evitas ${impactTotal} años de degradación</strong></p>
            
            <div style="margin-top: 15px;">
                <button onclick="entregarTokensMultiples(${totalPuntos})" 
                        style="background: #4CAF50; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">
                    💎 Recibir Tokens Reales
                </button>
                <button onclick="guardarSoloLocal(${totalPuntos})" 
                        style="background: #2196F3; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px;">
                    💾 Guardar Solo Local
                </button>
            </div>
        </div>
    `;
}

function volverAlPerfil() {
    window.location.href = '/';
}

function irAReciclar() {
    window.location.href = '/reciclar';
}

// Función para entregar tokens múltiples via blockchain
async function entregarTokensMultiples(totalTokens) {
    const resultadoDiv = document.getElementById("resultado");
    
    try {
        // Mostrar estado de carga
        resultadoDiv.innerHTML = `
            <div style="padding: 15px; background: #fff3cd; border-radius: 8px; margin: 10px 0;">
                <p>⏳ Procesando transacción blockchain...</p>
                <p>💫 Entregando ${totalTokens} EcoTokens por los materiales reciclados</p>
                <p>🔄 Por favor espera...</p>
            </div>
        `;

        // Obtener dirección del usuario
        const userAddress = getUserAddress();
        
        // Llamar al backend para entregar tokens reales
        const response = await fetch('http://localhost:3000/entregarTokens', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                cantidad: totalTokens,
                userAddress: userAddress
            })
        });

        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }

        const data = await response.json();
        
        // Actualizar localStorage
        let tokensActuales = parseFloat(localStorage.getItem("tokens")) || 0;
        tokensActuales += totalTokens;
        localStorage.setItem("tokens", tokensActuales);

        // Guardar historial
        guardarHistorialMultiple(totalTokens);

        // Mostrar éxito
        resultadoDiv.innerHTML = `
            <div style="padding: 15px; background: #d4edda; border-radius: 8px; margin: 10px 0;">
                <p><strong>✅ ¡Tokens Entregados Exitosamente!</strong></p>
                <p>💰 ${totalTokens} EcoTokens añadidos a tu balance</p>
                <p>🔗 Hash de transacción: ${data.transactionHash || 'Generado'}</p>
                <p>💡 Ve a tu perfil para ver el balance actualizado</p>
            </div>
        `;

        // Limpiar lista después del éxito
        listaMateriales = [];
        mostrarListaMateriales();

    } catch (error) {
        console.error('Error entregando tokens:', error);
        resultadoDiv.innerHTML = `
            <div style="padding: 15px; background: #f8d7da; border-radius: 8px; margin: 10px 0;">
                <p><strong>❌ Error en la transacción</strong></p>
                <p>🔧 ${error.message}</p>
                <p>💡 Puedes usar "Guardar Solo Local" como alternativa</p>
            </div>
        `;
    }
}

// Función para guardar solo en localStorage (sin blockchain)
function guardarSoloLocal(totalTokens) {
    const resultadoDiv = document.getElementById("resultado");
    
    // Actualizar localStorage
    let tokensActuales = parseFloat(localStorage.getItem("tokens")) || 0;
    tokensActuales += totalTokens;
    localStorage.setItem("tokens", tokensActuales);

    // Guardar historial
    guardarHistorialMultiple(totalTokens);

    // Mostrar resultado
    resultadoDiv.innerHTML = `
        <div style="padding: 15px; background: #cce5ff; border-radius: 8px; margin: 10px 0;">
            <p><strong>💾 ¡Guardado Localmente!</strong></p>
            <p>💰 ${totalTokens} tokens añadidos al balance local</p>
            <p>⚠️ Nota: Estos tokens son solo locales, no en blockchain</p>
            <p>💡 Ve a tu perfil para ver el balance actualizado</p>
        </div>
    `;

    // Limpiar lista
    listaMateriales = [];
    mostrarListaMateriales();
}

// Función para guardar historial múltiple
function guardarHistorialMultiple(totalTokens) {
    const historial = JSON.parse(localStorage.getItem("historialReciclaje")) || [];
    
    listaMateriales.forEach(item => {
        const registro = {
            material: item.material,
            cantidad: item.cantidad,
            tokens: puntosPorKg[item.material].puntosPorKg * item.cantidad,
            fecha: new Date().toISOString(),
            tipo: 'reciclaje_multiple'
        };
        historial.push(registro);
    });
    
    localStorage.setItem("historialReciclaje", JSON.stringify(historial));
}
function canjearTokens() {
    window.location.href = 'canjear_tokens.html';
}

function irAPerfil() {
    window.location.href = 'main.html';
}

// ========================================
// INTEGRACIÓN BLOCKCHAIN - FUNCIONES PRINCIPALES
// ========================================

// Función FALTANTE: enviarTokens() - Llamada desde index.html
async function enviarTokens() {
    const material = document.getElementById("material").value;
    const cantidad = parseFloat(document.getElementById("cantidad").value);
    const resultadoDiv = document.getElementById("resultado");

    // Validaciones
    if (isNaN(cantidad) || cantidad <= 0) {
        resultadoDiv.textContent = "❌ Por favor, ingresa una cantidad válida.";
        return;
    }

    // Calcular tokens basado en el material
    const puntosPorMaterial = puntosPorKg[material].puntosPorKg;
    const tiempoDegradacion = puntosPorKg[material].tiempoDegradacion;
    const tokensGanados = puntosPorMaterial * cantidad;

    resultadoDiv.innerHTML = `
        <div style="padding: 10px; background: #e8f5e8; border-radius: 5px; margin: 10px 0;">
            <p><strong>🎉 ¡Tokens Calculados!</strong></p>
            <p>📦 Material: ${material}</p>
            <p>⚖️ Cantidad: ${cantidad} Kg</p>
            <p>🪙 Tokens ganados: ${tokensGanados}</p>
            <p>🌱 Impacto: Evitas ${tiempoDegradacion} años de degradación</p>
            <button onclick="confirmarEntregaTokens(${tokensGanados}, '${material}', ${cantidad})" 
                    style="background: #4CAF50; color: white; padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer;">
                💰 Recibir Tokens Reales
            </button>
        </div>
    `;
}

// Función para confirmar y entregar tokens reales via blockchain
async function confirmarEntregaTokens(cantidad, material, kg) {
    const resultadoDiv = document.getElementById("resultado");
    
    try {
        // Mostrar estado de carga
        resultadoDiv.innerHTML = `
            <div style="padding: 10px; background: #fff3cd; border-radius: 5px; margin: 10px 0;">
                <p>⏳ Procesando transacción blockchain...</p>
                <p>💫 Entregando ${cantidad} EcoTokens por reciclar ${kg} Kg de ${material}</p>
            </div>
        `;

        // Obtener dirección del usuario (simulada por ahora)
        const userAddress = getUserAddress();
        
        // Llamar al backend para entregar tokens reales
        const response = await fetch('http://localhost:3000/entregarTokens', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                cantidad: cantidad,
                userAddress: userAddress
            })
        });

        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }

        const data = await response.json();
        
        // Actualizar localStorage para compatibilidad
        let tokensActuales = parseFloat(localStorage.getItem("tokens")) || 0;
        tokensActuales += cantidad;
        localStorage.setItem("tokens", tokensActuales);

        // Registrar en historial
        registrarEnHistorial(material, kg, cantidad);

        // Mostrar éxito
        resultadoDiv.innerHTML = `
            <div style="padding: 15px; background: #d4edda; border: 1px solid #c3e6cb; border-radius: 5px; margin: 10px 0;">
                <p><strong>✅ ¡Tokens Entregados Exitosamente!</strong></p>
                <p>🎯 Transacción: ${data.transactionHash || 'Completada'}</p>
                <p>💰 ${cantidad} EcoTokens enviados a tu wallet</p>
                <p>📱 Total acumulado: ${tokensActuales} tokens</p>
                <button onclick="verBalance()" style="background: #007bff; color: white; padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; margin: 5px;">
                    👁️ Ver Balance
                </button>
                <button onclick="irAPerfil()" style="background: #28a745; color: white; padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; margin: 5px;">
                    🏠 Ir al Perfil
                </button>
            </div>
        `;

        // Limpiar formulario
        document.getElementById("cantidad").value = '';

    } catch (error) {
        console.error('Error entregando tokens:', error);
        resultadoDiv.innerHTML = `
            <div style="padding: 10px; background: #f8d7da; border: 1px solid #f5c6cb; border-radius: 5px; margin: 10px 0;">
                <p><strong>❌ Error al entregar tokens</strong></p>
                <p>🔧 ${error.message}</p>
                <p>💡 Verifica que el servidor esté corriendo en localhost:3000</p>
                <button onclick="enviarTokens()" style="background: #dc3545; color: white; padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer;">
                    🔄 Reintentar
                </button>
            </div>
        `;
    }
}

// ========================================
// FUNCIONES DE UTILIDAD BLOCKCHAIN
// ========================================

// Obtener dirección del usuario (simulada - en producción usar MetaMask)
function getUserAddress() {
    // Usar wallet de prueba de Hardhat
    let userAddress = localStorage.getItem("userAddress");
    if (!userAddress) {
        // Segunda cuenta de prueba de Hardhat para el usuario
        userAddress = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
        localStorage.setItem("userAddress", userAddress);
    }
    return userAddress;
}

// Ver balance actual del usuario
async function verBalance() {
    try {
        const userAddress = getUserAddress();
        const response = await fetch(`http://localhost:3000/balance/${userAddress}`);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        
        alert(`💰 Balance Actual:\n🔗 ${data.balance} ECO tokens\n📍 Dirección: ${data.address}`);
        
    } catch (error) {
        console.error('Error consultando balance:', error);
        alert(`❌ Error consultando balance: ${error.message}`);
    }
}

// Registrar actividad en historial local
function registrarEnHistorial(material, kg, tokens) {
    let historial = JSON.parse(localStorage.getItem("historialReciclaje")) || [];
    
    const registro = {
        fecha: new Date().toISOString(),
        material: material,
        cantidad: kg,
        tokens: tokens,
        timestamp: Date.now()
    };
    
    historial.unshift(registro); // Agregar al inicio
    
    // Mantener solo los últimos 50 registros
    if (historial.length > 50) {
        historial = historial.slice(0, 50);
    }
    
    localStorage.setItem("historialReciclaje", JSON.stringify(historial));
}

