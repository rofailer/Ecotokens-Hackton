// Manejar el inicio de sesión
function handleLogin(event) {
    event.preventDefault();
    const user = document.getElementById('admin-user').value;
    const password = document.getElementById('admin-password').value;

    if (user === 'admin' && password === '1234') {
        window.location.href = 'admin-home.html';
    } else {
        alert('Usuario o contraseña incorrectos');
    }
}

// Navegar al panel de administración
function goToDashboard() {
    window.location.href = 'admin-dashboard.html';
}

// Navegar al inicio
function goToHome() {
    window.location.href = 'admin-home.html';
}

// Calcular tokens basados en peso
function calcularTokens(peso, material) {
    let factor;
    switch (material) {
        case 'Plástico':
            factor = 2;
            break;
        case 'Vidrio':
            factor = 1.5;
            break;
        case 'Cartón':
            factor = 1.2;
            break;
        case 'Metal':
            factor = 3;
            break;
        default:
            factor = 1;
    }
    return peso * factor;
}

// Registrar reciclaje y mostrar los tokens generados
async function registrarReciclaje(event) {
    event.preventDefault();
    
    const cedula = document.getElementById('id-cedula').value;
    const peso = parseFloat(document.getElementById('peso').value);
    const material = document.getElementById('material').value;
    
    // Validaciones
    if (!cedula || isNaN(peso) || peso <= 0) {
        alert('❌ Por favor completa todos los campos con datos válidos.');
        return;
    }
    
    const tokens = calcularTokens(peso, material);
    document.getElementById('tokens').value = tokens;
    
    try {
        // Mostrar estado de procesamiento
        const submitBtn = event.target.querySelector('button[type="submit"]') || event.target;
        const originalText = submitBtn.textContent;
        submitBtn.textContent = '⏳ Procesando...';
        submitBtn.disabled = true;
        
        // Obtener o generar dirección del usuario basada en cédula
        const userAddress = await obtenerDireccionUsuario(cedula);
        
        // Entregar tokens reales via blockchain
        const response = await fetch('http://localhost:3000/entregarTokens', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                cantidad: tokens,
                userAddress: userAddress
            })
        });
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Registrar en log administrativo
        registrarEnLogAdmin(cedula, material, peso, tokens, userAddress, data.transactionHash);
        
        // Mostrar éxito
        alert(`✅ RECICLAJE REGISTRADO EXITOSAMENTE\n\n` +
              `👤 Usuario: ${cedula}\n` +
              `📦 Material: ${material}\n` +
              `⚖️ Peso: ${peso} Kg\n` +
              `💰 Tokens entregados: ${tokens} ECO\n` +
              `📍 Dirección: ${userAddress}\n` +
              `🔗 TX: ${data.transactionHash || 'Completada'}`);
        
        // Limpiar formulario
        document.getElementById('id-cedula').value = '';
        document.getElementById('peso').value = '';
        document.getElementById('tokens').value = '';
        
        // Restaurar botón
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        
    } catch (error) {
        console.error('Error registrando reciclaje:', error);
        alert(`❌ ERROR AL REGISTRAR RECICLAJE\n\n` +
              `🔧 ${error.message}\n\n` +
              `💡 Verifica que el servidor blockchain esté funcionando`);
        
        // Restaurar botón en caso de error
        const submitBtn = event.target.querySelector('button[type="submit"]') || event.target;
        submitBtn.textContent = 'Registrar Reciclaje';
        submitBtn.disabled = false;
    }
}

// ========================================
// FUNCIONES ADMINISTRATIVAS BLOCKCHAIN
// ========================================

// Obtener o generar dirección del usuario basada en cédula
async function obtenerDireccionUsuario(cedula) {
    // En un sistema real, esto estaría en una base de datos
    // Por ahora usamos un hash simple para generar direcciones consistentes
    
    let direccionesUsuarios = JSON.parse(localStorage.getItem('direccionesUsuarios')) || {};
    
    if (direccionesUsuarios[cedula]) {
        return direccionesUsuarios[cedula];
    }
    
    // Generar dirección basada en cédula (simulado)
    // En producción esto sería una wallet real del usuario
    const addresses = [
        "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Account #1
        "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // Account #2  
        "0x90F79bf6EB2c4f870365E785982E1f101E93b906", // Account #3
        "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65", // Account #4
        "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc", // Account #5
        "0x976EA74026E726554dB657fA54763abd0C3a0aa9", // Account #6
        "0x14dC79964da2C08b23698B3D3cc7Ca32193d9955", // Account #7
        "0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f", // Account #8
        "0xa0Ee7A142d267C1f36714E4a8F75612F20a79720", // Account #9
        "0xBcd4042DE499D14e55001CcbB24a551F3b954096"  // Account #10
    ];
    
    // Usar hash simple de la cédula para seleccionar dirección
    let hash = 0;
    for (let i = 0; i < cedula.length; i++) {
        hash = ((hash << 5) - hash + cedula.charCodeAt(i)) & 0xffffffff;
    }
    const index = Math.abs(hash) % addresses.length;
    const userAddress = addresses[index];
    
    // Guardar asociación
    direccionesUsuarios[cedula] = userAddress;
    localStorage.setItem('direccionesUsuarios', JSON.stringify(direccionesUsuarios));
    
    console.log(`👤 Usuario ${cedula} asociado a dirección ${userAddress}`);
    return userAddress;
}

// Registrar en log administrativo
function registrarEnLogAdmin(cedula, material, peso, tokens, direccion, txHash) {
    let logAdmin = JSON.parse(localStorage.getItem('logAdministrativo')) || [];
    
    const registro = {
        fecha: new Date().toISOString(),
        timestamp: Date.now(),
        cedula: cedula,
        material: material,
        peso: peso,
        tokens: tokens,
        direccion: direccion,
        transactionHash: txHash,
        admin: 'admin' // En producción sería el usuario admin actual
    };
    
    logAdmin.unshift(registro);
    
    // Mantener solo los últimos 100 registros
    if (logAdmin.length > 100) {
        logAdmin = logAdmin.slice(0, 100);
    }
    
    localStorage.setItem('logAdministrativo', JSON.stringify(logAdmin));
}

// Ver estadísticas administrativas
function verEstadisticas() {
    const logAdmin = JSON.parse(localStorage.getItem('logAdministrativo')) || [];
    
    if (logAdmin.length === 0) {
        alert('📊 No hay registros administrativos aún.');
        return;
    }
    
    // Calcular estadísticas
    let totalTokens = 0;
    let totalPeso = 0;
    let materiales = {};
    
    logAdmin.forEach(registro => {
        totalTokens += registro.tokens;
        totalPeso += registro.peso;
        materiales[registro.material] = (materiales[registro.material] || 0) + registro.peso;
    });
    
    let mensaje = `📊 ESTADÍSTICAS ADMINISTRATIVAS\n\n`;
    mensaje += `📈 Total registros: ${logAdmin.length}\n`;
    mensaje += `💰 Total tokens entregados: ${totalTokens} ECO\n`;
    mensaje += `⚖️ Total material reciclado: ${totalPeso} Kg\n\n`;
    mensaje += `📦 Por material:\n`;
    
    Object.entries(materiales).forEach(([material, peso]) => {
        mensaje += `   ${material}: ${peso} Kg\n`;
    });
    
    alert(mensaje);
}
