// --- Configuración inicial de mesas ---
const MESAS_DEFAULT = [
    { id: 1, nombre: 'Mesa 1', tipo: 'VIP', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 2, nombre: 'Mesa 2', tipo: 'VIP', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 3, nombre: 'Mesa 3', tipo: 'VIP', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 4, nombre: 'Mesa 4', tipo: 'VIP', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 5, nombre: 'Mesa 5', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 6, nombre: 'Mesa 6', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 7, nombre: 'Mesa 7', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 8, nombre: 'Mesa 8', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 9, nombre: 'Mesa 9', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 10, nombre: 'Mesa 10', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 11, nombre: 'Mesa 11', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
    { id: 12, nombre: 'Mesa 12', tipo: 'Normal', estado: 'Libre', cliente: '', apellido: '', nombreCliente: '', dni: '', telefono: '', personas: '', hora: '', fecha: '', alergias: '', tieneAlergias: false, tiempoRestante: 0 },
];

let mesas = [];
let temporizadores = {};
let notificacionActiva = null;
let fechaSeleccionada = null;

// --- Funciones de gestión de mesas ---
function cargarMesas() {
    const guardadas = localStorage.getItem('mesas_trab');
    let parsed = [];
    try {
        parsed = guardadas ? JSON.parse(guardadas) : [];
    } catch {
        parsed = [];
    }
    if (!Array.isArray(parsed) || parsed.length !== 12 || !parsed[0] || !('tipo' in parsed[0])) {
        mesas = MESAS_DEFAULT.map(m => ({...m}));
        guardarMesas();
    } else {
        mesas = parsed;
    }
}

function guardarMesas() {
    localStorage.setItem('mesas_trab', JSON.stringify(mesas));
}

// --- Inicialización del calendario con Flatpickr ---
function initCalendario() {
    const calendario = document.getElementById('calendario-trabajador');
    if (!calendario) return;

    const hoy = new Date();
    
    const fp = flatpickr(calendario, {
        locale: 'es',
        dateFormat: "d/m/Y",
        disableMobile: true,
        theme: "material_yellow",
        defaultDate: 'today',
        minDate: 'today', // deshabilitar fechas pasadas
        onChange: function(selectedDates, dateStr) {
            fechaSeleccionada = dateStr;
            renderTabla();
            mostrarBtnHoy();
        },
        onReady: function(selectedDates, dateStr) {
            fechaSeleccionada = dateStr;
            renderTabla();
            mostrarBtnHoy();
        }
    });

    // Configurar el botón "Hoy"
    const btnHoy = document.getElementById('btn-hoy');
    if (btnHoy) {
        btnHoy.onclick = () => {
            fp.setDate(hoy);
            fechaSeleccionada = flatpickr.formatDate(hoy, "d/m/Y");
            renderTabla();
            mostrarBtnHoy();
        };
    }
}

function mostrarBtnHoy() {
    const btn = document.getElementById('btn-hoy');
    const hoy = flatpickr.formatDate(new Date(), "d/m/Y");
    btn.style.display = fechaSeleccionada !== hoy ? 'block' : 'none';
}

// --- Funciones de renderizado y gestión de reservas ---
function getReservasPorFecha(fechaStr) {
    try {
        const reservas = loadReservas();
        return reservas.filter(r => r.fecha === fechaStr);
    } catch {
        return [];
    }
}

// Generar id simple único
function generateId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,9);
}

// Cargar reservas y asegurar que cada reserva tenga un id único (migración automática)
function loadReservas(){
    let reservas = [];
    try {
        reservas = JSON.parse(localStorage.getItem('reservas_punto_andino') || '[]');
    } catch { reservas = []; }
    let modified = false;
    reservas = reservas.map(r => {
        if (!r.id) { r.id = generateId(); modified = true; }
        return r;
    });
    if (modified) {
        localStorage.setItem('reservas_punto_andino', JSON.stringify(reservas));
    }
    return reservas;
}

function renderTabla() {
    const tbody = document.querySelector('#tabla-mesas tbody');
    tbody.innerHTML = '';

    // Aplicar estilos a la tabla
    const tabla = document.getElementById('tabla-mesas');
    if (tabla) {
        tabla.style.width = '100%';
        tabla.style.borderCollapse = 'collapse';
        tabla.style.background = '#fff';
        tabla.style.borderRadius = '12px';
        tabla.style.overflow = 'hidden';
        tabla.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)';
    }

    const thead = tabla.querySelector('thead');
    if (thead) {
        thead.style.background = '#f3f5fa';
        thead.style.fontWeight = '700';
        thead.style.fontSize = '1.07em';
    }

    // Determinar fecha a mostrar (si no hay selección, usar hoy)
    const fechaParaFiltro = fechaSeleccionada || flatpickr.formatDate(new Date(), "d/m/Y");
    // Obtener y mostrar reservas
    const reservas = getReservasPorFecha(fechaParaFiltro);
    const allReservas = loadReservas();
    reservas.forEach((reserva) => {
        const tr = document.createElement('tr');
        tr.className = 'ocupada';
        tr.style.background = '#fffbe7';
        tr.style.fontSize = '1.05em';
        tr.style.borderBottom = '1px solid #f3f5fa';
        tr.innerHTML = `
            <td class="ellipsis" title="${reserva.dni}" style='padding:10px 8px;'>${reserva.dni}</td>
            <td class="ellipsis" title="${reserva.apellido}" style='padding:10px 8px;'>${reserva.apellido}</td>
            <td class="ellipsis" title="${reserva.nombre}" style='padding:10px 8px;'>${reserva.nombre}</td>
            <td style='padding:10px 8px;'>${reserva.fecha}</td>
            <td style='padding:10px 8px;'>${reserva.hora}</td>
            <td style='padding:10px 8px;'>${reserva.mesa}</td>
            <td style='padding:10px 8px;'>
                <button onclick="viewDetails('${reserva.id}')" class="btn-detalle">Ver detalles</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Mostrar panel de detalle con todos los datos de la reserva
let _lastFocusedElement = null;

function viewDetails(id){
    const reservas = loadReservas();
    const reserva = reservas.find(r => r.id === id);
    if(!reserva) return;
    const cont = document.getElementById('detalle-reserva');
    // construir listado dinámico de todas las propiedades de la reserva como filas label/value
    const labelMap = {
        id: 'ID',
        cliente: 'Cliente',
        nombre: 'Nombre',
        apellido: 'Apellido',
        dni: 'DNI',
        telefono: 'Teléfono',
        personas: 'Personas',
        mesa: 'Mesa',
        fecha: 'Fecha',
        hora: 'Hora',
        alergias: 'Alergias',
        tieneAlergias: 'Tiene alergias',
        tiempoRestante: 'Tiempo restante',
        correo: 'Correo',
        email: 'Correo',
        observaciones: 'Observaciones'
    };

    function prettifyKey(k){
        return String(k).replace(/_/g,' ').replace(/\b\w/g, ch => ch.toUpperCase());
    }

    function formatTiempo(ms){
        if (!ms || isNaN(ms) || ms <= 0) return '-';
        const mins = Math.ceil(ms/60000);
        if (mins < 60) return `${mins} min`;
        const hrs = Math.floor(mins/60);
        const rem = mins % 60;
        return rem === 0 ? `${hrs} h` : `${hrs} h ${rem} min`;
    }

    function formatValue(key, raw){
        if (raw === '' || raw === null || raw === undefined) return '-';
        if (key === 'tieneAlergias' || key === 'tiene_alergias') return raw ? 'Sí' : 'No';
        if (key === 'tiempoRestante') return formatTiempo(Number(raw));
        if (key === 'fecha') return String(raw); // fecha ya en formato d/m/Y
        if (key === 'hora') return String(raw);
        return String(raw);
    }

    let detallesHTML = '';
    for (const key in reserva) {
        if (Object.prototype.hasOwnProperty.call(reserva, key)) {
            const raw = reserva[key];
            const val = formatValue(key, raw);
            const label = labelMap[key] || prettifyKey(key);
            // escapar texto mínimo
            const escLabel = String(label).replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const escVal = String(val).replace(/</g, '&lt;').replace(/>/g, '&gt;');
            detallesHTML += `
                <div class="detalle-row">
                    <div class="detalle-label">${escLabel}</div>
                    <div class="detalle-value">${escVal}</div>
                </div>
            `;
        }
    }

    // Guardar elemento enfocado para restaurarlo al cerrar
    _lastFocusedElement = document.activeElement;

    cont.classList.remove('oculto');
    cont.setAttribute('aria-hidden','false');
    cont.innerHTML = `
        <div class="detalle-card" role="dialog" aria-label="Detalle de reserva">
            <button class="volver-btn" id="volver-detalle">← Regresar</button>
            <h3>Detalle de la reserva</h3>
            <div class="detalle-grid">
                ${detallesHTML}
                <div class="detalle-row detalle-footer"><div class="detalle-label">Tiempo calculado</div><div class="detalle-value"><strong>${calcularTiempoRestante(reserva)}</strong></div></div>
            </div>
        </div>
    `;
    // activar animación
    requestAnimationFrame(() => {
        cont.classList.add('detalle-active');
    });
    // set focus to the volver button
    const volverBtn = document.getElementById('volver-detalle');
    if (volverBtn) {
        volverBtn.focus();
        volverBtn.onclick = hideDetails;
    }
    // ocultar la tabla principal y los controles (calendario + botón hoy)
    const tablaCont = document.querySelector('.tabla-contenedor');
    if (tablaCont) tablaCont.style.display = 'none';
    const controls = document.getElementById('controls-row');
    if (controls) {
        controls.classList.add('controls-hidden');
    }
    // cerrar Flatpickr si está abierto
    const calEl = document.getElementById('calendario-trabajador');
    if (calEl && calEl._flatpickr) calEl._flatpickr.close();
}

function hideDetails(){
    const cont = document.getElementById('detalle-reserva');
    // animar salida
    cont.classList.remove('detalle-active');
    cont.addEventListener('transitionend', function _onEnd(){
        cont.classList.add('oculto');
        cont.setAttribute('aria-hidden','true');
        cont.innerHTML = '';
        cont.removeEventListener('transitionend', _onEnd);
    });
    const tablaCont = document.querySelector('.tabla-contenedor');
    if (tablaCont) tablaCont.style.display = '';
    const controls = document.getElementById('controls-row');
    if (controls) {
        controls.classList.remove('controls-hidden');
    }
    // restaurar focus
    if (_lastFocusedElement && typeof _lastFocusedElement.focus === 'function') {
        _lastFocusedElement.focus();
    }
}

function getTipoMesa(mesaId) {
    const mesa = MESAS_DEFAULT.find(m => m.id === parseInt(mesaId));
    return mesa ? mesa.tipo : '-';
}

function calcularTiempoRestante(reserva) {
    // Implementar lógica de tiempo restante según tus necesidades
    return '-';
}

function liberarMesa(mesaId) {
    const reservas = JSON.parse(localStorage.getItem('reservas_punto_andino') || '[]');
    const nuevasReservas = reservas.filter(r => r.mesa !== mesaId.toString());
    localStorage.setItem('reservas_punto_andino', JSON.stringify(nuevasReservas));
    renderTabla();
}

// --- Inicialización ---
document.addEventListener('DOMContentLoaded', () => {
    cargarMesas();
    initCalendario();
    renderTabla();
    // enlace del botón ver mesas
    const btnVer = document.getElementById('btn-ver-mesas');
    if (btnVer) btnVer.onclick = viewMesas;
});

// Mostrar estado de mesas para la fecha seleccionada (o hoy)
function viewMesas(){
    // Forzar fecha de hoy (siempre mostrar mesas del día actual)
    const fecha = flatpickr.formatDate(new Date(), "d/m/Y");
    const reservas = loadReservas().filter(r => r.fecha === fecha);
    const cont = document.getElementById('mesas-estado');
    cont.classList.remove('oculto');
    cont.setAttribute('aria-hidden','false');
    // horas del rango de atención (12 a 21)
    const startHour = 12, endHour = 21;
    const now = new Date();
    const currentHour = now.getHours();
    // construir lista con timeline por mesa
    let html = `<div class="detalle-card"><button class="volver-btn" id="volver-mesas">← Regresar</button><h3>Estado de Mesas — Hoy (${fecha})</h3>`;
    // encabezado de horas
    html += `<div class="mesas-header"><div class="mesa-info-header">Mesa</div><div class="horas-row">`;
    for (let h = startHour; h <= endHour; h++) html += `<div class="hora-label">${h}:00</div>`;
    html += `</div><div class="mesa-actions-header">Acción</div></div>`;
    html += `<div class="mesas-timeline">`;
    MESAS_DEFAULT.forEach(m => {
        // estado actual de la mesa (ocupada con tiempo restante)
        const mesasActual = mesas.length ? mesas : MESAS_DEFAULT;
        const mesaEstado = mesasActual.find(x => x.id === m.id) || {};
        const ocupadoAhora = mesaEstado.estado === 'Ocupada' && mesaEstado.tiempoRestante && mesaEstado.tiempoRestante > 0;

    html += `<div class="mesa-row"><div class="mesa-info"><strong>${m.nombre}</strong><div class="muted">Tipo: ${m.tipo}</div></div><div class="mesa-slots">`;
        for (let h = startHour; h <= endHour; h++){
            // buscar reserva en la hora h para esta mesa
            const reservaEnHora = reservas.find(r => {
                const parts = (r.hora || '').split(':');
                const rh = parseInt(parts[0] || '0', 10);
                return r.mesa.toString() === m.id.toString() && rh === h;
            });
            let cls = 'slot free';
            let label = '';
            if (ocupadoAhora && h === currentHour) {
                cls = 'slot occupied';
                label = 'Ocupada';
            } else if (reservaEnHora) {
                cls = 'slot reserved';
                label = reservaEnHora.hora;
            }
            if (h === currentHour) cls += ' now';
            html += `<div class="${cls}">${label || ''}</div>`;
        }
        html += `</div>`;
        // acción: tomar ahora / desocupar
        // calcular si botón tomar ahora está habilitado
        const nextReserva = reservas.map(r=>r).filter(r=>r.mesa.toString()===m.id.toString() ).map(r=>{
            const parts = (r.hora||'').split(':'); return {r, h: parseInt(parts[0]||'0',10), m: parseInt(parts[1]||'0',10)};
        }).filter(x=>{
            const d = new Date(); d.setHours(x.h, x.m||0,0,0); return d.getTime() > Date.now();
        }).sort((a,b)=>{ return (a.h*60+(a.m||0)) - (b.h*60+(b.m||0)); });
        const next = nextReserva.length ? nextReserva[0] : null;
        let botonHTML = '';
        const mesaActual = mesas.find(x=>x.id===m.id);
        const estaOcupada = mesaActual && mesaActual.estado==='Ocupada' && mesaActual.tiempoRestante>0;
        if (estaOcupada) {
            botonHTML = `<div class="mesa-actions"><button class="btn-detalle" onclick="desocuparMesa(${m.id})">Desocupar</button></div>`;
        } else {
            // si hay próxima reserva, calcular minutos hasta
            let habilitar = true;
            if (next) {
                const dnext = new Date(); dnext.setHours(next.h, next.m||0,0,0);
                const mins = Math.round((dnext.getTime() - Date.now())/60000);
                habilitar = mins >= 60;
            }
            botonHTML = `<div class="mesa-actions"><button class="btn-detalle" ${habilitar?"":"disabled"} onclick="tomarMesaAhora(${m.id})">Tomar ahora</button></div>`;
        }
        html += botonHTML;
        html += `</div>`;
    });
    html += `</div></div>`;
    cont.innerHTML = html;
    // activar animación
    requestAnimationFrame(() => { cont.classList.add('detalle-active'); });
    // ocultar lista principal y controles
    const tablaCont = document.querySelector('.tabla-contenedor'); if (tablaCont) tablaCont.style.display = 'none';
    const controls = document.getElementById('controls-row'); if (controls) controls.classList.add('controls-hidden');
    // enlazar volver
    const volverBtn = document.getElementById('volver-mesas');
    if (volverBtn) volverBtn.onclick = hideMesas;
}

function hideMesas(){
    const cont = document.getElementById('mesas-estado');
    // animar salida
    cont.classList.remove('detalle-active');
    cont.addEventListener('transitionend', function _onEnd(){
        cont.classList.add('oculto');
        cont.setAttribute('aria-hidden','true');
        cont.innerHTML = '';
        cont.removeEventListener('transitionend', _onEnd);
    });
    const tablaCont = document.querySelector('.tabla-contenedor'); if (tablaCont) tablaCont.style.display = '';
    const controls = document.getElementById('controls-row'); if (controls) controls.classList.remove('controls-hidden');
}

// Tomar mesa ahora: marcar como ocupada por 60 minutos
function tomarMesaAhora(mesaId){
    // confirmar acción rápida
    const ok = confirm('¿Deseas ocupar esta mesa ahora por 60 minutos?');
    if (!ok) return;
    cargarMesas();
    const m = mesas.find(x=>x.id===mesaId);
    if (!m) return;
    m.estado = 'Ocupada';
    m.tiempoRestante = 60 * 60 * 1000; // 60 minutos en ms
    guardarMesas();
    renderTabla();
    // si estamos en la vista mesas, refrescarla
    if (document.getElementById('mesas-estado') && !document.getElementById('mesas-estado').classList.contains('oculto')) viewMesas();
}

function desocuparMesa(mesaId){
    const ok = confirm('¿Estás seguro que deseas desocupar esta mesa?');
    if (!ok) return;
    cargarMesas();
    const m = mesas.find(x=>x.id===mesaId);
    if (!m) return;
    m.estado = 'Libre';
    m.tiempoRestante = 0;
    guardarMesas();
    renderTabla();
    if (document.getElementById('mesas-estado') && !document.getElementById('mesas-estado').classList.contains('oculto')) viewMesas();
}

// Ticker: actualizar tiempo restante cada minuto
setInterval(()=>{
    cargarMesas();
    let changed = false;
    mesas.forEach(m=>{
        if (m.estado === 'Ocupada' && m.tiempoRestante && m.tiempoRestante > 0){
            m.tiempoRestante = Math.max(0, m.tiempoRestante - 60*1000);
            if (m.tiempoRestante === 0){ m.estado = 'Libre'; }
            changed = true;
        }
    });
    if (changed) guardarMesas();
    // actualizar vistas si están abiertas
    if (document.getElementById('mesas-estado') && !document.getElementById('mesas-estado').classList.contains('oculto')) viewMesas();
    // también actualizar tabla principal
    if (document.querySelector('#tabla-mesas')) renderTabla();
}, 60*1000);