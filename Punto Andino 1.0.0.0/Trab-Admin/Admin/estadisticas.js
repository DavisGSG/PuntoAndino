// ============================================
// DASHBOARD DE ESTADÍSTICAS DE RESERVAS
// Datos en tiempo real desde localStorage
// ============================================

let chartReservasPorMes = null;
let chartEstadoPorMes = null;
let lastDatosHash = '';
let selectedYear = new Date().getFullYear();

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    inicializarSelectorAnio();

    actualizarDashboard();

    // Escuchar cambios en localStorage cada segundo (solo actualiza si hay cambios detectados)
    setInterval(actualizarDashboard, 1000);
});

// Inicializa el selector de año y su listener
function inicializarSelectorAnio() {
    const select = document.getElementById('select-year');
    if (!select) return;

    const ahora = new Date().getFullYear();
    // Rellenar algunos años (ahora y 5 años atrás)
    for (let y = ahora; y >= ahora - 5; y--) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        select.appendChild(opt);
    }

    selectedYear = ahora;
    select.value = selectedYear;

    select.addEventListener('change', function() {
        selectedYear = parseInt(this.value, 10);
        // Actualizar solo la tabla por año (no tocar gráficos)
        actualizarTablaPorAnio(obtenerReservas(), selectedYear);
    });
}

// Función principal para actualizar todo el dashboard
function actualizarDashboard() {
    const reservas = obtenerReservas();

    // Actualizar KPIs siempre
    actualizarKPIs(reservas);

    // Procesar datos gráficos (única vez)
    const datosGraficos = procesarDatosGraficos(reservas);

    // Evitar re-render completo si no hay cambios en los datos
    const currentHash = JSON.stringify(datosGraficos.datos);
    if (currentHash === lastDatosHash) {
        return; // no hay cambios, evitar actualizar gráficos/tabla
    }
    lastDatosHash = currentHash;

    // Actualizar gráficos y tabla con los datos procesados
    actualizarGraficosConDatos(datosGraficos);
    // Actualizar la tabla anual (Enero-Diciembre) para el año seleccionado
    actualizarTablaPorAnio(reservas, selectedYear);
}

// Obtener reservas desde localStorage
function obtenerReservas() {
    try {
        const reservas = JSON.parse(localStorage.getItem('reservas_punto_andino') || '[]');
        return reservas;
    } catch (error) {
        console.error('Error al obtener reservas:', error);
        return [];
    }
}

// Determinar el estado de una reserva
function determinarEstado(reserva) {
    const partes = reserva.fecha.split('/');
    const fechaReserva = new Date(parseInt(partes[2]), parseInt(partes[1]) - 1, parseInt(partes[0]));
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    // Si la reserva fue cancelada (buscar en historial de cancelaciones)
    if (estaCancelada(reserva)) {
        return 'cancelada';
    }
    
    // Si la fecha de la reserva es menor a hoy = completada
    if (fechaReserva < hoy) {
        return 'completada';
    }
    
    // Si la fecha es igual o mayor a hoy = pendiente
    return 'pendiente';
}

// Verificar si una reserva está en el historial de cancelaciones
function estaCancelada(reserva) {
    try {
        const cancelaciones = JSON.parse(localStorage.getItem('cancelaciones_punto_andino') || '[]');
        const nombre = `${reserva.apellido || ''} ${reserva.nombre || ''}`.trim().toLowerCase();
        
        // Buscar si hay una cancelación con el mismo nombre y fecha
        return cancelaciones.some(c => {
            const nombreCancel = c.nombre.toLowerCase();
            return nombreCancel === nombre;
        });
    } catch {
        return false;
    }
}

// Actualizar KPIs (Cards principales)
function actualizarKPIs(reservas) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const hoyStr = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
    
    const estadisticas = {
        hoy: 0,
        completadas: 0,
        canceladas: 0,
        pendientes: 0,
        total: reservas.length
    };
    
    reservas.forEach(reserva => {
        const estado = determinarEstado(reserva);
        const fechaReserva = reserva.fecha;
        
        if (estado === 'completada') {
            estadisticas.completadas++;
        } else if (estado === 'cancelada') {
            estadisticas.canceladas++;
        } else if (estado === 'pendiente') {
            estadisticas.pendientes++;
        }
        
        if (fechaReserva === hoyStr) {
            estadisticas.hoy++;
        }
    });
    
    // Calcular porcentajes
    const total = estadisticas.total || 1;
    
    // Actualizar DOM
    document.getElementById('kpi-hoy').textContent = estadisticas.hoy;
    document.getElementById('kpi-hoy-pct').textContent = `${Math.round((estadisticas.hoy / total) * 100)}%`;
    
    document.getElementById('kpi-completadas').textContent = estadisticas.completadas;
    document.getElementById('kpi-completadas-pct').textContent = `${Math.round((estadisticas.completadas / total) * 100)}%`;
    
    document.getElementById('kpi-canceladas').textContent = estadisticas.canceladas;
    document.getElementById('kpi-canceladas-pct').textContent = `${Math.round((estadisticas.canceladas / total) * 100)}%`;
    
    document.getElementById('kpi-pendientes').textContent = estadisticas.pendientes;
    document.getElementById('kpi-pendientes-pct').textContent = `${Math.round((estadisticas.pendientes / total) * 100)}%`;
}

// Actualizar gráficos
function actualizarGraficosConDatos(datosGraficos) {
    // Gráfico de línea: Reservas por mes
    actualizarGraficoReservasPorMes(datosGraficos);

    // Gráfico de barras apiladas: Estado por mes
    actualizarGraficoEstadoPorMes(datosGraficos);
}

// Procesar datos para los gráficos
function procesarDatosGraficos(reservas) {
    const meses = obtenerUltimos12Meses();
    const datos = {};
    
    meses.forEach(mes => {
        datos[mes] = {
            total: 0,
            completadas: 0,
            canceladas: 0,
            pendientes: 0
        };
    });
    
    // Procesar cada reserva
    reservas.forEach(reserva => {
        const partes = reserva.fecha.split('/');
        const fecha = new Date(parseInt(partes[2]), parseInt(partes[1]) - 1, parseInt(partes[0]));
        const mesKey = `${String(fecha.getMonth() + 1).padStart(2, '0')}/${fecha.getFullYear()}`;
        
        if (datos[mesKey]) {
            const estado = determinarEstado(reserva);
            datos[mesKey].total++;
            
            if (estado === 'completada') {
                datos[mesKey].completadas++;
            } else if (estado === 'cancelada') {
                datos[mesKey].canceladas++;
            } else if (estado === 'pendiente') {
                datos[mesKey].pendientes++;
            }
        }
    });
    
    return { meses, datos };
}

// Obtener últimos 12 meses en formato MM/YYYY
function obtenerUltimos12Meses() {
    const meses = [];
    const ahora = new Date();
    
    for (let i = 11; i >= 0; i--) {
        const fecha = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
        const mes = String(fecha.getMonth() + 1).padStart(2, '0');
        const year = fecha.getFullYear();
        meses.push(`${mes}/${year}`);
    }
    
    return meses;
}

// Actualizar gráfico: Reservas por mes (línea)
function actualizarGraficoReservasPorMes(datosGraficos) {
    const canvas = document.getElementById('chartReservasPorMes');
    if (!canvas) return;

    const totales = datosGraficos.meses.map(mes => datosGraficos.datos[mes].total);
    const etiquetas = datosGraficos.meses.map(mes => {
        const [m, y] = mes.split('/');
        const nombreMes = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][parseInt(m) - 1];
        return `${nombreMes} ${y}`;
    });

    // Si ya existe, solo actualizar sus datos para evitar recreación (evita parpadeo)
    if (chartReservasPorMes) {
        chartReservasPorMes.data.labels = etiquetas;
        chartReservasPorMes.data.datasets[0].data = totales;
        chartReservasPorMes.update({duration: 600, easing: 'easeOutQuart'});
        return;
    }

    const ctx = canvas.getContext('2d');
    chartReservasPorMes = new Chart(ctx, {
        type: 'line',
        data: {
            labels: etiquetas,
            datasets: [{
                label: 'Total de Reservas',
                data: totales,
                borderColor: '#e6c200',
                backgroundColor: 'rgba(230, 194, 0, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#e6c200',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 600,
                easing: 'easeOutQuart'
            },
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        font: { size: 12, weight: 'bold' },
                        color: '#333'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 5,
                        color: '#666'
                    },
                    grid: {
                        color: 'rgba(0,0,0,0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: '#666'
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Actualizar gráfico: Estado por mes (barras apiladas)
function actualizarGraficoEstadoPorMes(datosGraficos) {
    const canvas = document.getElementById('chartEstadoPorMes');
    if (!canvas) return;

    const completadas = datosGraficos.meses.map(mes => datosGraficos.datos[mes].completadas);
    const canceladas = datosGraficos.meses.map(mes => datosGraficos.datos[mes].canceladas);
    const pendientes = datosGraficos.meses.map(mes => datosGraficos.datos[mes].pendientes);

    const etiquetas = datosGraficos.meses.map(mes => {
        const [m, y] = mes.split('/');
        const nombreMes = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][parseInt(m) - 1];
        return `${nombreMes} ${y}`;
    });

    // Si ya existe, actualizar datos en lugar de recrear
    if (chartEstadoPorMes) {
        chartEstadoPorMes.data.labels = etiquetas;
        chartEstadoPorMes.data.datasets[0].data = completadas;
        chartEstadoPorMes.data.datasets[1].data = canceladas;
        chartEstadoPorMes.data.datasets[2].data = pendientes;
        chartEstadoPorMes.update({duration: 600, easing: 'easeOutQuart'});
        return;
    }

    const ctx = canvas.getContext('2d');
    chartEstadoPorMes = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: etiquetas,
            datasets: [
                {
                    label: 'Completadas',
                    data: completadas,
                    backgroundColor: '#4CAF50',
                    borderRadius: [5, 5, 0, 0]
                },
                {
                    label: 'Canceladas',
                    data: canceladas,
                    backgroundColor: '#f44336',
                    borderRadius: [5, 5, 0, 0]
                },
                {
                    label: 'Pendientes',
                    data: pendientes,
                    backgroundColor: '#FFC107',
                    borderRadius: [5, 5, 0, 0]
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 600,
                easing: 'easeOutQuart'
            },
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        font: { size: 12, weight: 'bold' },
                        color: '#333'
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    ticks: {
                        color: '#666'
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    stacked: true,
                    beginAtZero: true,
                    ticks: {
                        color: '#666'
                    },
                    grid: {
                        color: 'rgba(0,0,0,0.05)'
                    }
                }
            }
        }
    });
}

// Actualizar tabla de resumen
function actualizarTablaResumenConDatos(datosGraficos) {
    const tbody = document.getElementById('tabla-resumen');
    if (!tbody) return;

    // Limpiar contenido
    tbody.innerHTML = '';

    datosGraficos.meses.forEach(mes => {
        const datos = datosGraficos.datos[mes];
        const total = datos.total;

        if (total === 0) return; // No mostrar meses sin reservas

        const [m, y] = mes.split('/');
        const nombreMes = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'][parseInt(m) - 1];

        const pctCompletadas = ((datos.completadas / total) * 100).toFixed(1);
        const pctCanceladas = ((datos.canceladas / total) * 100).toFixed(1);
        const pctPendientes = ((datos.pendientes / total) * 100).toFixed(1);

        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td><strong>${nombreMes} ${y}</strong></td>
            <td><strong>${total}</strong></td>
            <td><span class="badge badge-completada">${datos.completadas} (${pctCompletadas}%)</span></td>
            <td><span class="badge badge-cancelada">${datos.canceladas} (${pctCanceladas}%)</span></td>
            <td><span class="badge badge-pendiente">${datos.pendientes} (${pctPendientes}%)</span></td>
        `;

        tbody.appendChild(fila);
    });
}

// Procesar reservas para un año completo (Enero - Diciembre)
function procesarDatosPorAnio(reservas, year) {
    const meses = [];
    const datos = {};
    for (let m = 0; m < 12; m++) {
        const key = String(m + 1).padStart(2, '0');
        meses.push(key);
        datos[key] = { total: 0, completadas: 0, canceladas: 0, pendientes: 0 };
    }

    reservas.forEach(reserva => {
        const partes = reserva.fecha.split('/');
        const fecha = new Date(parseInt(partes[2]), parseInt(partes[1]) - 1, parseInt(partes[0]));
        if (fecha.getFullYear() !== year) return;
        const monthKey = String(fecha.getMonth() + 1).padStart(2, '0');
        const estado = determinarEstado(reserva);
        datos[monthKey].total++;
        if (estado === 'completada') datos[monthKey].completadas++;
        else if (estado === 'cancelada') datos[monthKey].canceladas++;
        else if (estado === 'pendiente') datos[monthKey].pendientes++;
    });

    return { meses, datos };
}

// Actualiza la tabla de Resumen Mensual Detallado mostrando Enero..Diciembre para el año seleccionado
function actualizarTablaPorAnio(reservas, year) {
    const tbody = document.getElementById('tabla-resumen');
    if (!tbody) return;

    const mesesData = procesarDatosPorAnio(reservas, year);
    const meses = mesesData.meses;
    const datos = mesesData.datos;

    // Limpiar
    tbody.innerHTML = '';

    const nombres = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

    // Totales acumulados
    let totTotal = 0, totCom = 0, totCan = 0, totPen = 0;

    meses.forEach((mKey, idx) => {
        const d = datos[mKey] || { total:0, completadas:0, canceladas:0, pendientes:0 };
        const total = d.total;
        const pctCom = total ? ((d.completadas / total) * 100).toFixed(1) : '0.0';
        const pctCan = total ? ((d.canceladas / total) * 100).toFixed(1) : '0.0';
        const pctPen = total ? ((d.pendientes / total) * 100).toFixed(1) : '0.0';

        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td><strong>${nombres[idx]}</strong></td>
            <td><strong>${total}</strong></td>
            <td><span class="badge badge-completada">${d.completadas} (${pctCom}%)</span></td>
            <td><span class="badge badge-cancelada">${d.canceladas} (${pctCan}%)</span></td>
            <td><span class="badge badge-pendiente">${d.pendientes} (${pctPen}%)</span></td>
        `;

        tbody.appendChild(fila);

        totTotal += total;
        totCom += d.completadas;
        totCan += d.canceladas;
        totPen += d.pendientes;
    });

    // Fila final de totales (suma de columnas)
    const filaTot = document.createElement('tr');
    filaTot.style.background = '#f1f1f1';
    filaTot.innerHTML = `
        <td><strong>Totales</strong></td>
        <td><strong>${totTotal}</strong></td>
        <td><strong>${totCom}</strong></td>
        <td><strong>${totCan}</strong></td>
        <td><strong>${totPen}</strong></td>
    `;
    tbody.appendChild(filaTot);
}

// Función para cambiar entre pestañas (agregar a main.js o mantener aquí)
function mostrarTab(tabName) {
    // Ocultar todos los tabs
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.classList.remove('active'));
    
    // Desactivar todos los botones
    const btns = document.querySelectorAll('.tab-btn');
    btns.forEach(btn => btn.classList.remove('active'));
    
    // Mostrar el tab seleccionado
    const tabSeleccionado = document.getElementById(tabName);
    if (tabSeleccionado) {
        tabSeleccionado.classList.add('active');
    }
    
    // Activar el botón seleccionado
    event.target.classList.add('active');
}
