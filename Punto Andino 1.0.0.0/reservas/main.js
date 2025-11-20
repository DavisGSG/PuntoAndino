// --- Cancelar reserva ---
document.addEventListener('DOMContentLoaded', function() {
  const btnCancelar = document.getElementById('btn-cancelar-reserva');
  if (btnCancelar) {
    btnCancelar.onclick = function() {
      mostrarPopupCancelarReserva();
    };
  }
});

function mostrarPopupCancelarReserva() {
  if (document.querySelector('.popup-mesa-bg')) return;
  const bg = document.createElement('div');
  bg.className = 'popup-mesa-bg';
  const modal = document.createElement('div');
  modal.className = 'popup-mesa';
  modal.style.maxWidth = '400px';
  modal.innerHTML = `
    <span class="popup-cerrar">&times;</span>
    <h2 style="margin-bottom:10px;">Cancelar Reserva</h2>
    <form id="form-cancelar-reserva">
      <label style="display:block;margin-bottom:8px;">Código de cancelación
        <input type="text" name="codigo" required maxlength="12" style="width:100%;padding:6px;margin-top:2px;">
      </label>
      <label style="display:block;margin-bottom:8px;">DNI
        <input type="text" name="dni" required maxlength="8" style="width:100%;padding:6px;margin-top:2px;">
      </label>
      <button type="submit" style="margin-top:8px;padding:7px 18px;">Buscar reserva</button>
    </form>
    <div id="cancelar-reserva-resultado" style="margin-top:12px;"></div>
  `;
  bg.appendChild(modal);
  document.body.appendChild(bg);
  modal.querySelector('.popup-cerrar').onclick = () => bg.remove();
  bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
  modal.querySelector('#form-cancelar-reserva').onsubmit = function(e) {
    e.preventDefault();
    const codigo = modal.querySelector('input[name="codigo"]').value.trim().toUpperCase();
    const dni = modal.querySelector('input[name="dni"]').value.trim();
    buscarYMostrarReservaParaCancelar(codigo, dni, modal.querySelector('#cancelar-reserva-resultado'), bg);
  };
}

function buscarYMostrarReservaParaCancelar(codigo, dni, resultadoDiv, bg) {
  let reservas = [];
  try { reservas = JSON.parse(localStorage.getItem('reservas_punto_andino') || '[]'); } catch { reservas = []; }
  const reserva = reservas.find(r => r.codigo_valid === codigo && r.dni === dni);
  if (!reserva) {
    resultadoDiv.innerHTML = '<span style="color:#b00;">No se encontró ninguna reserva con esos datos.</span>';
    return;
  }
  // Verificar restricción de 2 días de anticipación
  const partes = reserva.fecha.split('/');
  const fechaReserva = new Date(parseInt(partes[2]), parseInt(partes[1])-1, parseInt(partes[0]));
  const hoy = new Date();
  hoy.setHours(0,0,0,0);
  const minCancel = new Date(hoy);
  minCancel.setDate(minCancel.getDate() + 2);
  if (fechaReserva < minCancel) {
    resultadoDiv.innerHTML = '<span style="color:#b00;">Solo se puede cancelar con mínimo 2 días de anticipación.</span>';
    return;
  }
  resultadoDiv.innerHTML = `
    <div style="margin-bottom:10px;">Reserva encontrada:<br>
      <b>Mesa:</b> ${reserva.mesa}<br>
      <b>Fecha:</b> ${reserva.fecha}<br>
      <b>Hora:</b> ${reserva.hora}<br>
      <b>Cliente:</b> ${reserva.apellido} ${reserva.nombre} (DNI: ${reserva.dni})
    </div>
    <button id="btn-confirmar-cancelar" style="padding:7px 18px;background:#e6c200;color:#7a5a00;border:none;border-radius:6px;font-weight:600;">Cancelar reserva</button>
  `;
  resultadoDiv.querySelector('#btn-confirmar-cancelar').onclick = function() {
    if (confirm('¿Está seguro de cancelar esta reserva?')) {
      cancelarReserva(reserva, bg);
    }
  };
}

function cancelarReserva(reserva, bg) {
  // Guardar registro de cancelación en localStorage (historial de cancelaciones)
  try {
    const cancelKey = 'cancelaciones_punto_andino';
    const raw = localStorage.getItem(cancelKey) || '[]';
    const historial = JSON.parse(raw);
    const ahora = new Date();
    const cancelId = 'C' + Date.now() + Math.floor(Math.random() * 1000);
    const registro = {
      cancel_id: cancelId,
      fecha_cancelacion: ahora.toLocaleDateString(),
      hora_cancelacion: ahora.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      nombre: (reserva.apellido || '') + ' ' + (reserva.nombre || '')
    };
    historial.push(registro);
    localStorage.setItem(cancelKey, JSON.stringify(historial));
  } catch (err) {
    console.warn('No se pudo registrar la cancelación en localStorage:', err);
  }
  // Eliminar de reservas
  let reservas = [];
  try { reservas = JSON.parse(localStorage.getItem('reservas_punto_andino') || '[]'); } catch { reservas = []; }
  reservas = reservas.filter(r => !(r.codigo_valid === reserva.codigo_valid && r.dni === reserva.dni));
  localStorage.setItem('reservas_punto_andino', JSON.stringify(reservas));
  // Eliminar de recibos
  let recibos = [];
  try { recibos = JSON.parse(localStorage.getItem('recibos_punto_andino') || '[]'); } catch { recibos = []; }
  recibos = recibos.filter(r => !(r.codigo_valid === reserva.codigo_valid && r.dni === reserva.dni));
  localStorage.setItem('recibos_punto_andino', JSON.stringify(recibos));
  // Liberar en mesas_trab
  let mesasTrab = [];
  try { mesasTrab = JSON.parse(localStorage.getItem('mesas_trab') || '[]'); } catch { mesasTrab = []; }
  const mesa = mesasTrab.find(m => m.nombre === reserva.mesa);
  if (mesa) {
    mesa.estado = 'Libre';
    mesa.hora = '';
    mesa.fecha = '';
    mesa.cliente = '';
    mesa.apellido = '';
    mesa.nombreCliente = '';
    mesa.dni = '';
    mesa.telefono = '';
    mesa.personas = '';
    mesa.tieneAlergias = false;
    mesa.alergias = '';
    mesa.tiempoRestante = 0;
  }
  localStorage.setItem('mesas_trab', JSON.stringify(mesasTrab));
  // Mostrar confirmación y descargar comprobante de cancelación automáticamente
  // Crear modal de notificación breve
  const confirmBg = document.createElement('div');
  confirmBg.className = 'popup-mesa-bg';
  const confirmModal = document.createElement('div');
  confirmModal.className = 'popup-mesa';
  confirmModal.style.maxWidth = '420px';
  confirmModal.innerHTML = `
    <div style="text-align:center;padding:20px 0;">
      <h2 style="margin-bottom:20px;color:#e74c3c;">✓ Reserva Cancelada</h2>
      <div style="font-size:1.05em;line-height:1.6;margin-bottom:10px;color:#fff;">
        <p style="margin:10px 0;">La reserva fue cancelada correctamente.</p>
        <p style="margin:10px 0;color:#e67e22;font-weight:600;">📥 Descargando comprobante de cancelación...</p>
      </div>
    </div>
  `;
  document.body.appendChild(confirmBg);
  confirmBg.appendChild(confirmModal);
  // Cerrar modal automáticamente
  setTimeout(() => {
    if (confirmBg && confirmBg.parentNode) confirmBg.remove();
  }, 3000);
  // Disparar descarga automática del comprobante de cancelación
  setTimeout(() => {
    descargarPDFCancelacion(reserva);
  }, 500);
  // Cerrar el modal que mostraba la reserva (si existe)
  if (bg && bg.parentNode) bg.remove();
}
// Utilidad para generar código aleatorio
function generarCodigoValidacion(longitud = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < longitud; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Utilidad para generar un ID único (timestamp + random)
function generarReciboID() {
  return 'R' + Date.now() + Math.floor(Math.random() * 1000);
}

// Mostrar recibo y descargar PDF automáticamente
function mostrarRecibo(reserva, recibo) {
  // Crear modal con mensaje de éxito
  const bg = document.createElement('div');
  bg.className = 'popup-mesa-bg';
  const modal = document.createElement('div');
  modal.className = 'popup-mesa';
  modal.style.maxWidth = '420px';
  modal.innerHTML = `
    <div style="text-align:center;padding:20px 0;">
      <h2 style="margin-bottom:20px;color:#27ae60;">✓ Reserva Realizada con Éxito</h2>
      <div style="font-size:1.1em;line-height:2;margin-bottom:20px;color:#555;">
        <p style="margin:10px 0;">Tu reserva ha sido confirmada correctamente.</p>
        <p style="margin:10px 0;color:#e67e22;font-weight:600;">📥 Descargando tu voucher...</p>
      </div>
      <div style="margin-top:20px;padding:15px;background:#181818;border-radius:8px;color:#fff;font-size:0.95em;">
        <p>Se está enviando tu voucher de reserva.<br>Si no se descarga automáticamente, intenta nuevamente.</p>
      </div>
    </div>
  `;
  bg.appendChild(modal);
  document.body.appendChild(bg);
  
  // Cerrar modal automáticamente después de 3 segundos
  setTimeout(() => {
    if (bg && bg.parentNode) {
      bg.remove();
    }
  }, 3000);
  
  // Descargar PDF automáticamente
  setTimeout(() => {
    descargarPDFRecibo(reserva, recibo);
  }, 500);
}

// Función para descargar el PDF del recibo con diseño profesional
function descargarPDFRecibo(reserva, recibo) {
  const win = window.open('', '', 'width=600,height=900');
  const fechaActual = new Date();
  const horaActual = fechaActual.toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'});
  
  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Voucher de Reserva - Punto Andino</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background-color: #f5f5f5;
          padding: 20px;
        }
        .voucher-container {
          max-width: 600px;
          margin: 0 auto;
          background: white;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
          border-radius: 8px;
          overflow: hidden;
        }
        .voucher-header {
          background: linear-gradient(135deg, #8B4513 0%, #A0522D 100%);
          color: white;
          padding: 30px 20px;
          text-align: center;
          border-bottom: 3px solid #6B3410;
        }
        .voucher-header h1 {
          font-size: 2.2em;
          font-weight: 700;
          margin-bottom: 5px;
          letter-spacing: 1px;
        }
        .voucher-header p {
          font-size: 0.95em;
          opacity: 0.95;
          margin-bottom: 8px;
        }
        .voucher-tagline {
          font-size: 0.85em;
          font-style: italic;
          opacity: 0.9;
          border-top: 1px solid rgba(255,255,255,0.3);
          padding-top: 8px;
          margin-top: 8px;
        }
        .divider {
          height: 1px;
          background: linear-gradient(to right, transparent, #ddd 10%, #ddd 90%, transparent);
          margin: 20px 0;
        }
        .divider-thick {
          height: 2px;
          background: #8B4513;
          margin: 15px 0;
        }
        .section {
          padding: 20px;
        }
        .section-title {
          font-size: 0.75em;
          font-weight: 700;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          margin-bottom: 12px;
          border-left: 3px solid #8B4513;
          padding-left: 8px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 10px;
          font-size: 0.95em;
        }
        .info-label {
          font-weight: 600;
          color: #333;
          min-width: 150px;
        }
        .info-value {
          color: #555;
          text-align: right;
          flex: 1;
          padding-left: 20px;
        }
        .highlight-box {
          background: #FFF8E7;
          border: 2px solid #8B4513;
          border-radius: 6px;
          padding: 15px;
          margin: 20px 0;
          text-align: center;
        }
        .highlight-box .code-label {
          font-size: 0.75em;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 8px;
          display: block;
        }
        .highlight-box .code {
          font-family: 'Courier New', monospace;
          font-size: 1.4em;
          font-weight: 700;
          color: #8B4513;
          letter-spacing: 2px;
          word-break: break-all;
        }
        .grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          margin-bottom: 10px;
        }
        .info-box {
          background: #f9f9f9;
          border: 1px solid #e0e0e0;
          border-radius: 4px;
          padding: 12px;
        }
        .info-box .info-row {
          margin-bottom: 8px;
        }
        .info-box .info-label {
          min-width: auto;
          font-size: 0.85em;
        }
        .info-box .info-value {
          font-size: 0.85em;
        }
        .reservation-details {
          background: linear-gradient(to right, #FFF8E7, white);
          border-left: 4px solid #8B4513;
          padding: 15px;
          border-radius: 4px;
          margin: 15px 0;
        }
        .footer-section {
          background: #f9f9f9;
          padding: 20px;
          text-align: center;
          border-top: 1px solid #e0e0e0;
          font-size: 0.9em;
          color: #666;
        }
        .important-notice {
          background: #FFF3E0;
          border-left: 4px solid #FF9800;
          padding: 12px;
          margin: 15px 0;
          border-radius: 4px;
          font-size: 0.9em;
          color: #E65100;
        }
        .qr-placeholder {
          text-align: center;
          font-size: 0.8em;
          color: #999;
          margin: 15px 0;
          padding: 15px;
          border: 2px dashed #ddd;
          border-radius: 4px;
        }
        .contact-info {
          background: #f5f5f5;
          padding: 12px;
          border-radius: 4px;
          text-align: center;
          font-size: 0.85em;
          color: #666;
          margin-top: 15px;
        }
        @media print {
          body { background: white; padding: 0; }
          .voucher-container { box-shadow: none; border-radius: 0; }
        }
      </style>
    </head>
    <body>
      <div class="voucher-container">
        <!-- HEADER -->
        <div class="voucher-header">
          <h1>🍽️ PUNTO ANDINO</h1>
          <p>Gastronomía Inspirada en los Andes</p>
          <div class="voucher-tagline">Auténtica experiencia andina en cada plato</div>
        </div>

        <!-- VOUCHER ID Y FECHA -->
        <div class="section">
          <div class="info-row">
            <div class="info-label">ID VOUCHER</div>
            <div class="info-value" style="font-family: monospace; font-weight: 600;">${recibo.recibo_id}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Fecha Emisión</div>
            <div class="info-value">${recibo.fecha_emision}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Hora Emisión</div>
            <div class="info-value">${horaActual}</div>
          </div>
          <div class="divider-thick"></div>
        </div>

        <!-- CÓDIGO DE CANCELACIÓN DESTACADO -->
        <div class="section">
          <div class="highlight-box">
            <span class="code-label">Código de Cancelación</span>
            <div class="code">${recibo.codigo_valid}</div>
          </div>
        </div>

        <!-- DATOS DEL CLIENTE -->
        <div class="section">
          <div class="section-title">Datos del Cliente</div>
          <div class="info-box">
            <div class="info-row">
              <div class="info-label">Nombre</div>
              <div class="info-value">${reserva.apellido.toUpperCase()} ${reserva.nombre}</div>
            </div>
            <div class="info-row">
              <div class="info-label">DNI</div>
              <div class="info-value">${reserva.dni}</div>
            </div>
            <div class="info-row">
              <div class="info-label">Teléfono</div>
              <div class="info-value">${reserva.telefono}</div>
            </div>
          </div>
          <div class="divider"></div>
        </div>

        <!-- DETALLES DE LA RESERVA -->
        <div class="section">
          <div class="section-title">Detalles de la Reserva</div>
          <div class="reservation-details">
            <div class="grid-2">
              <div class="info-box">
                <div class="info-row">
                  <div class="info-label">Mesa</div>
                  <div class="info-value">${reserva.mesa}</div>
                </div>
              </div>
              <div class="info-box">
                <div class="info-row">
                  <div class="info-label">Personas</div>
                  <div class="info-value">${reserva.personas}</div>
                </div>
              </div>
            </div>
            <div class="grid-2">
              <div class="info-box">
                <div class="info-row">
                  <div class="info-label">Fecha</div>
                  <div class="info-value">${reserva.fecha}</div>
                </div>
              </div>
              <div class="info-box">
                <div class="info-row">
                  <div class="info-label">Hora</div>
                  <div class="info-value">${reserva.hora}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="divider"></div>
        </div>

        <!-- INFORMACIÓN DE ALERGIAS -->
        <div class="section">
          <div class="section-title">Información Especial</div>
          ${reserva.alergias ? 
            `<div class="info-box">
              <div class="info-row">
                <div class="info-label">Alergias</div>
                <div class="info-value">${reserva.alergias}</div>
              </div>
            </div>` 
            : 
            `<div class="info-box">
              <div class="info-row">
                <div class="info-label">Alergias</div>
                <div class="info-value">No especificadas</div>
              </div>
            </div>`
          }
          <div class="divider"></div>
        </div>

        <!-- AVISOS IMPORTANTES -->
        <div class="section">
          <div class="important-notice">
            <strong>⚠️ IMPORTANTE:</strong> Este código de cancelación es único e intransferible. Guárdelo en un lugar seguro. Será necesario para cualquier modificación o cancelación de la reserva.
          </div>
          
          <div class="important-notice" style="border-left-color: #4CAF50; background: #F1F8E9; color: #33691E;">
            <strong>✓ CONFIRMACIÓN:</strong> Su reserva ha sido confirmada. Por favor, llegue 10 minutos antes de la hora reservada.
          </div>
        </div>

        <!-- INFORMACIÓN DE CONTACTO -->
        <div class="section">
          <div class="contact-info">
            <div style="margin-bottom: 8px;"><strong>PUNTO ANDINO</strong></div>
            <div>Teléfono: +51 1 (123) 456-7890</div>
            <div>Email: reservas@puntoandino.com</div>
            <div style="margin-top: 8px; font-size: 0.8em;">www.puntoandino.com</div>
          </div>
        </div>

        <!-- FOOTER -->
        <div class="footer-section">
          <p style="margin-bottom: 8px;"><strong>PUNTO ANDINO © 2024</strong></p>
          <p>Gastronomía Inspirada en los Andes</p>
          <p style="margin-top: 10px; font-size: 0.8em; color: #999;">Este documento es un comprobante de reserva válido</p>
        </div>
      </div>
    </body>
    </html>
  `);
  win.document.close();
  win.print();
}

// Función para descargar comprobante de cancelación (automático)
function descargarPDFCancelacion(reserva) {
  const win = window.open('', '', 'width=600,height=900');
  const fechaActual = new Date();
  const horaActual = fechaActual.toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'});
  const cancelId = 'C' + Date.now();
  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Comprobante de Cancelación - Punto Andino</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding:20px; background:#f5f5f5 }
        .box { max-width:600px; margin:0 auto; background:#fff; padding:20px; border-radius:8px; box-shadow:0 8px 24px rgba(0,0,0,0.08); }
        h1 { margin-bottom:6px; font-size:1.6em; }
        .muted { color:#666; font-size:0.95em }
        .code { font-family: monospace; background:#f0f0f0; padding:6px 10px; border-radius:4px; }
        .section { margin-top:14px; }
        .label { font-weight:700; color:#333; width:160px; display:inline-block }
      </style>
    </head>
    <body>
      <div class="box">
        <h1>Comprobante de Cancelación</h1>
        <div class="muted">Punto Andino - Gastronomía Inspirada en los Andes</div>
        <div class="section">
          <div><span class="label">ID Cancelación:</span> <span class="code">${cancelId}</span></div>
          <div><span class="label">Fecha emisión:</span> ${fechaActual.toLocaleDateString()}</div>
          <div><span class="label">Hora emisión:</span> ${horaActual}</div>
        </div>
        <div class="section">
          <div><span class="label">Código original:</span> <span class="code">${reserva.codigo_valid}</span></div>
          <div><span class="label">ID Recibo:</span> ${reserva.recibo_id || 'N/A'}</div>
        </div>
        <div class="section">
          <div><span class="label">Cliente:</span> ${reserva.apellido} ${reserva.nombre}</div>
          <div><span class="label">DNI:</span> ${reserva.dni}</div>
          <div><span class="label">Teléfono:</span> ${reserva.telefono}</div>
        </div>
        <div class="section">
          <div><span class="label">Mesa:</span> ${reserva.mesa}</div>
          <div><span class="label">Fecha reserva:</span> ${reserva.fecha}</div>
          <div><span class="label">Hora reserva:</span> ${reserva.hora}</div>
          <div><span class="label">Personas:</span> ${reserva.personas}</div>
        </div>
        <div class="section" style="margin-top:20px;">
          <strong>Nota:</strong> Esta cancelación confirma que la reserva ha sido anulada en el sistema. Guarde este comprobante para futuras referencias.
        </div>
        <div style="margin-top:22px;text-align:center;color:#999;font-size:0.9em;">PUNTO ANDINO © 2024</div>
      </div>
    </body>
    </html>
  `);
  win.document.close();
  win.print();
}
// JS para la página de reservas
console.log('Reservas cargado');

document.addEventListener('DOMContentLoaded', function() {
  const mesas = document.querySelectorAll('.mesa');
  mesas.forEach(mesa => {
    mesa.addEventListener('click', function(e) {
      e.stopPropagation();
      mostrarPopupMesa(mesa);
    });
  });
});

function mostrarPopupMesa(mesa) {
  if (document.querySelector('.popup-mesa-bg')) return;
  const bg = document.createElement('div');
  bg.className = 'popup-mesa-bg';
  const popup = document.createElement('div');
  popup.className = 'popup-mesa';
  // Información personalizada por mesa
  const info = obtenerInfoMesa(mesa);
  popup.classList.add('emergente-normal');
  popup.innerHTML = `
    <span class=\"popup-cerrar\">&times;</span>
    <h2 class=\"popup-vip-titulo\">${info.titulo}</h2>
    <p class=\"popup-vip-desc\">${info.descripcion}</p>
    <div id=\"calendario-vip-normal\"></div>
  `;
  bg.appendChild(popup);
  document.body.appendChild(bg);
  document.querySelector('.popup-cerrar').onclick = () => bg.remove();
  bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
  renderCalendarioVIPNormal(document.getElementById('calendario-vip-normal'));
}

// Copia de renderCalendarioVIP para la ventana emergente normal
function renderCalendarioVIPNormal(container) {
  // Copia exacta de renderCalendarioVIP (puedes modificarla luego para diferenciarla)
  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  const dias = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  let fecha = new Date();
  fecha.setDate(1);
  let diaSeleccionado = null;
  function render() {
    container.innerHTML = '';
    const year = fecha.getFullYear();
    const month = fecha.getMonth();
    const titulo = document.createElement('div');
    titulo.className = 'calendario-vip-titulo';
    titulo.innerHTML = `
      <span class="calendario-vip-mes">${meses[month]} ${year}</span>
      <button class="cal-btn cal-prev">&#60;</button>
      <button class="cal-btn cal-next">&#62;</button>
    `;
    container.appendChild(titulo);
    const diasRow = document.createElement('div');
    diasRow.className = 'calendario-vip-dias';
    dias.forEach(d => {
      const el = document.createElement('span');
      el.textContent = d;
      diasRow.appendChild(el);
    });
    container.appendChild(diasRow);
    const grid = document.createElement('div');
    grid.className = 'calendario-vip-grid';
    const primerDia = new Date(year, month, 1).getDay();
    const diasEnMes = new Date(year, month + 1, 0).getDate();
    for (let i = 0; i < primerDia; i++) {
      const empty = document.createElement('span');
      empty.className = 'cal-vip-empty';
      grid.appendChild(empty);
    }
    const hoy = new Date();
    hoy.setHours(0,0,0,0);
    // Restricción: mínimo 2 días de anticipación
    const minReserva = new Date(hoy);
    minReserva.setDate(minReserva.getDate() + 2);
    const maxFecha = new Date(hoy);
    maxFecha.setDate(maxFecha.getDate() + 60);
    for (let d = 1; d <= diasEnMes; d++) {
      const fechaActual = new Date(year, month, d);
      const esDomingo = fechaActual.getDay() === 0;
      const esPasado = fechaActual < minReserva;
      const esFuturoLejano = fechaActual > maxFecha;
      const deshabilitado = esDomingo || esPasado || esFuturoLejano;
      const diaBtn = document.createElement('button');
      diaBtn.className = 'calendario-vip-dia';
      diaBtn.textContent = d;
      if (deshabilitado) {
        diaBtn.disabled = true;
        diaBtn.style.opacity = '0.4';
        diaBtn.style.cursor = 'not-allowed';
      } else {
        diaBtn.onclick = () => {
          diaSeleccionado = { dia: d, mes: month, anio: year };
          render();
          mostrarSeleccionHorasNormal(container, d, month, year);
        };
      }
      if (diaSeleccionado && diaSeleccionado.dia === d && diaSeleccionado.mes === month && diaSeleccionado.anio === year) {
        diaBtn.classList.add('cal-hoy');
      }
      grid.appendChild(diaBtn);
    }
    container.appendChild(grid);
    titulo.querySelector('.cal-prev').onclick = () => {
      fecha.setMonth(fecha.getMonth() - 1);
      render();
    };
    titulo.querySelector('.cal-next').onclick = () => {
      fecha.setMonth(fecha.getMonth() + 1);
      render();
    };
  }
  render();
}

function getReservasGuardadas() {
  try {
    return JSON.parse(localStorage.getItem('reservas_punto_andino') || '[]');
  } catch {
    return [];
  }
}

function guardarReserva(reserva) {
  const reservas = getReservasGuardadas();
  reservas.push(reserva);
  localStorage.setItem('reservas_punto_andino', JSON.stringify(reservas));
  // También sincroniza con la tabla del trabajador
  sincronizarConTrabajador(reserva);
}

function sincronizarConTrabajador(reserva) {
  // Cargar mesas actuales
  let mesasTrab = [];
  try {
    mesasTrab = JSON.parse(localStorage.getItem('mesas_trab') || '[]');
  } catch { mesasTrab = []; }
  // Buscar la mesa por nombre
  const mesa = mesasTrab.find(m => m.nombre === reserva.mesa);
  if (mesa) {
    mesa.estado = 'Ocupada';
    mesa.hora = reserva.hora;
    mesa.fecha = reserva.fecha;
    mesa.cliente = reserva.apellido + ' ' + reserva.nombre;
    mesa.apellido = reserva.apellido;
    mesa.nombreCliente = reserva.nombre;
    mesa.dni = reserva.dni;
    mesa.telefono = reserva.telefono;
    mesa.personas = reserva.personas;
    mesa.tieneAlergias = !!reserva.alergias;
    mesa.alergias = reserva.alergias;
    mesa.tiempoRestante = 60 * 60 * 1000;
  }
  localStorage.setItem('mesas_trab', JSON.stringify(mesasTrab));
}

function mostrarSeleccionHorasNormal(container, dia, mes, anio) {
  let old = container.querySelector('.horas-vip-section');
  if (old) old.remove();
  old = container.querySelector('.form-vip-section');
  if (old) old.remove();
  const horas = [];
  for (let h = 12; h < 22; h++) {
    horas.push(`${h.toString().padStart(2, '0')}:00`);
  }
  // Obtener nombre de la mesa seleccionada
  const popup = container.closest('.popup-mesa');
  let mesaNombre = '';
  if (popup) {
    const titulo = popup.querySelector('.popup-vip-titulo');
    if (titulo) mesaNombre = titulo.textContent.trim();
  }
  // Formato de fecha: dd/mm/yyyy
  const fechaStr = `${dia.toString().padStart(2,'0')}/${(mes+1).toString().padStart(2,'0')}/${anio}`;
  // Buscar reservas existentes para esa mesa y fecha
  const reservas = getReservasGuardadas().filter(r => r.mesa === mesaNombre && r.fecha === fechaStr);
  const horasOcupadas = reservas.map(r => r.hora);
  const horasDiv = document.createElement('div');
  horasDiv.className = 'horas-vip-section';
  horasDiv.innerHTML = `<div class="horas-vip-titulo">Selecciona la hora</div>`;
  const horasGrid = document.createElement('div');
  horasGrid.className = 'horas-vip-grid';
  horas.forEach(hora => {
    const btn = document.createElement('button');
    btn.className = 'hora-vip-btn';
    btn.textContent = hora;
    if (horasOcupadas.includes(hora)) {
      btn.disabled = true;
      btn.style.opacity = '0.4';
      btn.style.cursor = 'not-allowed';
      btn.title = 'Hora ocupada';
    } else {
      btn.onclick = () => {
        mostrarFormularioVIPNormal(container, dia, mes, anio, hora);
      };
    }
    horasGrid.appendChild(btn);
  });
  horasDiv.appendChild(horasGrid);
  container.appendChild(horasDiv);
}

function mostrarFormularioVIPNormal(container, dia, mes, anio, hora) {
  let old = container.querySelector('.form-vip-section');
  if (old) old.remove();
  const formDiv = document.createElement('div');
  formDiv.className = 'form-vip-section';
  formDiv.innerHTML = `
    <div class="form-vip-titulo">Datos de la reserva</div>
    <form class="form-vip-reserva">
      <label class="form-vip-label">DNI
        <input type="text" name="dni" required maxlength="8" minlength="8" pattern="\\d{8}" class="form-vip-input" autocomplete="off" inputmode="numeric" title="Ingrese 8 dígitos" />
      </label>
      <label class="form-vip-label">Teléfono
        <input type="text" name="telefono" required maxlength="9" minlength="9" pattern="\\d{9}" class="form-vip-input" autocomplete="off" inputmode="numeric" title="Ingrese 9 dígitos" />
      </label>
      <label class="form-vip-label">Apellido
        <input type="text" name="apellido" required class="form-vip-input" autocomplete="off">
      </label>
      <label class="form-vip-label">Nombre
        <input type="text" name="nombre" required class="form-vip-input" autocomplete="off">
      </label>
      <label class="form-vip-label">Personas
        <input type="number" name="personas" required min="1" max="12" class="form-vip-input" autocomplete="off">
      </label>
      <div class="form-vip-row form-vip-alergia">
        <label class="form-vip-label form-vip-alergia-label">
          <input type="checkbox" name="alergia" id="alergiaCheck"> ¿Algún asistente tiene alergia?
        </label>
        <textarea name="alergias" id="alergiasInput" placeholder="Especifique las alergias" disabled class="form-vip-input form-vip-textarea"></textarea>
      </div>
      <div class="form-vip-row form-vip-confirm">
        <button type="submit" class="btn-vip-reserva">Confirmar Reserva</button>
      </div>
    </form>
    <div class="form-vip-info">Reserva para el <b>${dia}/${mes+1}/${anio}</b> a las <b>${hora}</b> (1 hora)</div>
  `;
  container.appendChild(formDiv);
  const check = formDiv.querySelector('#alergiaCheck');
  const input = formDiv.querySelector('#alergiasInput');
  check.addEventListener('change', function() {
    input.disabled = !this.checked;
    if (!this.checked) input.value = '';
  });
  formDiv.querySelector('form').onsubmit = function(e) {
    e.preventDefault();
    const dni = formDiv.querySelector('input[name="dni"]').value.trim();
    const telefono = formDiv.querySelector('input[name="telefono"]').value.trim();
    const apellido = formDiv.querySelector('input[name="apellido"]').value.trim();
    const nombre = formDiv.querySelector('input[name="nombre"]').value.trim();
    const personas = formDiv.querySelector('input[name="personas"]').value.trim();
    const alergias = formDiv.querySelector('textarea[name="alergias"]').value.trim();
    if (!/^\d{8}$/.test(dni)) {
      alert('El DNI debe tener exactamente 8 dígitos numéricos.');
      return;
    }
    if (!/^\d{9}$/.test(telefono)) {
      alert('El teléfono debe tener exactamente 9 dígitos numéricos.');
      return;
    }
    const dniInt = parseInt(dni, 10);
    const telefonoInt = parseInt(telefono, 10);
    if (isNaN(dniInt) || isNaN(telefonoInt)) {
      alert('DNI y Teléfono deben ser números válidos.');
      return;
    }
    // Obtener nombre de la mesa
    const popup = container.closest('.popup-mesa');
    let mesaNombre = '';
    if (popup) {
      const titulo = popup.querySelector('.popup-vip-titulo');
      if (titulo) mesaNombre = titulo.textContent.trim();
    }
    // Formato de fecha: dd/mm/yyyy
    const fechaStr = `${dia.toString().padStart(2,'0')}/${(mes+1).toString().padStart(2,'0')}/${anio}`;
    // Generar recibo
    const now = new Date();
    const recibo = {
      recibo_id: generarReciboID(),
      fecha_emision: now.toLocaleDateString(),
      hora_emision: now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),
      codigo_valid: generarCodigoValidacion(8)
    };
    const reservaObj = {
      mesa: mesaNombre,
      fecha: fechaStr,
      hora,
      apellido,
      nombre,
      dni,
      telefono,
      personas,
      alergias,
      recibo_id: recibo.recibo_id,
      codigo_valid: recibo.codigo_valid
    };
    guardarReserva(reservaObj);
    // Guardar recibo en localStorage (opcional, para consulta)
    let recibos = [];
    try { recibos = JSON.parse(localStorage.getItem('recibos_punto_andino') || '[]'); } catch { recibos = []; }
    recibos.push({ ...recibo, ...reservaObj });
    localStorage.setItem('recibos_punto_andino', JSON.stringify(recibos));
    mostrarRecibo(reservaObj, recibo);
  };
}
// Renderiza un calendario simple tipo el de la imagen
function renderCalendarioVIP(container) {
  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  // Días de la semana: Domingo a Sábado
  const dias = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  let fecha = new Date();
  fecha.setDate(1);
  // No preseleccionar ningún día
  let diaSeleccionado = null;

  function render() {
    container.innerHTML = '';
    const year = fecha.getFullYear();
    const month = fecha.getMonth();
    // Título mes
    const titulo = document.createElement('div');
    titulo.className = 'calendario-vip-titulo';
    titulo.innerHTML = `
      <span class="calendario-vip-mes">${meses[month]} ${year}</span>
      <button class="cal-btn cal-prev">&#60;</button>
      <button class="cal-btn cal-next">&#62;</button>
    `;
    container.appendChild(titulo);
    // Días de la semana
    const diasRow = document.createElement('div');
    diasRow.className = 'calendario-vip-dias';
    dias.forEach(d => {
      const el = document.createElement('span');
      el.textContent = d;
      diasRow.appendChild(el);
    });
    container.appendChild(diasRow);
    // Días del mes
    const grid = document.createElement('div');
    grid.className = 'calendario-vip-grid';
    const primerDia = new Date(year, month, 1).getDay(); // 0=Domingo
    const diasEnMes = new Date(year, month + 1, 0).getDate();
    // Espacios vacíos para alinear el primer día
    for (let i = 0; i < primerDia; i++) {
      const empty = document.createElement('span');
      empty.className = 'cal-vip-empty';
      grid.appendChild(empty);
    }
    // Restricciones de fechas
    const hoy = new Date();
    hoy.setHours(0,0,0,0);
    // Restricción: mínimo 2 días de anticipación
    const minReserva = new Date(hoy);
    minReserva.setDate(minReserva.getDate() + 2);
    const maxFecha = new Date(hoy);
    maxFecha.setDate(maxFecha.getDate() + 60); // 60 días adelante
    for (let d = 1; d <= diasEnMes; d++) {
      const fechaActual = new Date(year, month, d);
      const esDomingo = fechaActual.getDay() === 0;
      const esPasado = fechaActual < minReserva;
      const esFuturoLejano = fechaActual > maxFecha;
      const deshabilitado = esDomingo || esPasado || esFuturoLejano;
      const diaBtn = document.createElement('button');
      diaBtn.className = 'calendario-vip-dia';
      diaBtn.textContent = d;
      if (deshabilitado) {
        diaBtn.disabled = true;
        diaBtn.style.opacity = '0.4';
        diaBtn.style.cursor = 'not-allowed';
      } else {
        diaBtn.onclick = () => {
          diaSeleccionado = { dia: d, mes: month, anio: year };
          render();
          mostrarSeleccionHoras(container, d, month, year);
        };
      }
      // Resaltar seleccionado
      if (diaSeleccionado && diaSeleccionado.dia === d && diaSeleccionado.mes === month && diaSeleccionado.anio === year) {
        diaBtn.classList.add('cal-hoy');
      }
      grid.appendChild(diaBtn);
    }
    container.appendChild(grid);
    // Navegación
    titulo.querySelector('.cal-prev').onclick = () => {
      fecha.setMonth(fecha.getMonth() - 1);
      render();
    };
    titulo.querySelector('.cal-next').onclick = () => {
      fecha.setMonth(fecha.getMonth() + 1);
      render();
    };
  }
  render();
}

function mostrarSeleccionHoras(container, dia, mes, anio) {
  // Eliminar secciones previas si existen
  let old = container.querySelector('.horas-vip-section');
  if (old) old.remove();
  old = container.querySelector('.form-vip-section');
  if (old) old.remove();

  // Horas disponibles (12:00 a 22:00)
  const horas = [];
  for (let h = 12; h < 22; h++) {
    horas.push(`${h.toString().padStart(2, '0')}:00`);
  }
  const horasDiv = document.createElement('div');
  horasDiv.className = 'horas-vip-section';
  horasDiv.innerHTML = `<div class="horas-vip-titulo">Selecciona la hora</div>`;
  const horasGrid = document.createElement('div');
  horasGrid.className = 'horas-vip-grid';
  horas.forEach(hora => {
    const btn = document.createElement('button');
    btn.className = 'hora-vip-btn';
    btn.textContent = hora;
    btn.onclick = () => {
      mostrarFormularioVIP(container, dia, mes, anio, hora);
    };
    horasGrid.appendChild(btn);
  });
  horasDiv.appendChild(horasGrid);
  container.appendChild(horasDiv);
}

function mostrarFormularioVIP(container, dia, mes, anio, hora) {
  let old = container.querySelector('.form-vip-section');
  if (old) old.remove();
  const formDiv = document.createElement('div');
  formDiv.className = 'form-vip-section';
  formDiv.innerHTML = `
    <div class="form-vip-titulo">Datos de la reserva</div>
    <form class="form-vip-reserva">
      <label class="form-vip-label">DNI
        <input type="text" name="dni" required maxlength="8" minlength="8" pattern="\\d{8}" class="form-vip-input" autocomplete="off" inputmode="numeric" title="Ingrese 8 dígitos" />
      </label>
      <label class="form-vip-label">Teléfono
        <input type="text" name="telefono" required maxlength="9" minlength="9" pattern="\\d{9}" class="form-vip-input" autocomplete="off" inputmode="numeric" title="Ingrese 9 dígitos" />
      </label>
      <label class="form-vip-label">Apellido
        <input type="text" name="apellido" required class="form-vip-input" autocomplete="off">
      </label>
      <label class="form-vip-label">Nombre
        <input type="text" name="nombre" required class="form-vip-input" autocomplete="off">
      </label>
      <div class="form-vip-row form-vip-alergia">
        <label class="form-vip-label form-vip-alergia-label">
          <input type="checkbox" name="alergia" id="alergiaCheck"> ¿Algún asistente tiene alergia?
        </label>
        <textarea name="alergias" id="alergiasInput" placeholder="Especifique las alergias" disabled class="form-vip-input form-vip-textarea"></textarea>
      </div>
      <div class="form-vip-row form-vip-confirm">
        <button type="submit" class="btn-vip-reserva">Confirmar Reserva</button>
      </div>
    </form>
    <div class="form-vip-info">Reserva para el <b>${dia}/${mes+1}/${anio}</b> a las <b>${hora}</b> (1 hora)</div>
  `;
  container.appendChild(formDiv);
  // Lógica de alergias
  const check = formDiv.querySelector('#alergiaCheck');
  const input = formDiv.querySelector('#alergiasInput');
  check.addEventListener('change', function() {
    input.disabled = !this.checked;
    if (!this.checked) input.value = '';
  });
  // Validación personalizada para DNI y Teléfono
  formDiv.querySelector('form').onsubmit = function(e) {
    e.preventDefault();
    const dni = formDiv.querySelector('input[name="dni"]').value.trim();
    const telefono = formDiv.querySelector('input[name="telefono"]').value.trim();
    if (!/^\d{8}$/.test(dni)) {
      alert('El DNI debe tener exactamente 8 dígitos numéricos.');
      return;
    }
    if (!/^\d{9}$/.test(telefono)) {
      alert('El teléfono debe tener exactamente 9 dígitos numéricos.');
      return;
    }
    // Convertir a int
    const dniInt = parseInt(dni, 10);
    const telefonoInt = parseInt(telefono, 10);
    if (isNaN(dniInt) || isNaN(telefonoInt)) {
      alert('DNI y Teléfono deben ser números válidos.');
      return;
    }
    alert('Reserva enviada (simulado)');
    document.querySelector('.popup-mesa-bg').remove();
  };
}

function obtenerInfoMesa(mesa) {
  // Puedes personalizar la info según la clase de la mesa
  if (mesa.classList.contains('mesa-vip1')) {
    return { titulo: 'Mesa VIP 1', descripcion: 'Mesa redonda cerca del escenario, ideal para grupos y eventos especiales.', capacidad: '4 personas', zona: 'VIP' };
  }
  if (mesa.classList.contains('mesa-vip2')) {
    return { titulo: 'Mesa VIP 2', descripcion: 'Mesa redonda cerca del escenario, ideal para grupos y eventos especiales.', capacidad: '4 personas', zona: 'VIP' };
  }
  if (mesa.classList.contains('mesa-vip3')) {
    return { titulo: 'Mesa VIP 3', descripcion: 'Mesa redonda en zona VIP, ambiente privado y cómodo.', capacidad: '4 personas', zona: 'VIP' };
  }
  if (mesa.classList.contains('mesa-vip4')) {
    return { titulo: 'Mesa VIP 4', descripcion: 'Mesa redonda en zona VIP, ambiente privado y cómodo.', capacidad: '4 personas', zona: 'VIP' };
  }
  // Mesas normales
  if (mesa.classList.contains('mesa-normal1')) {
    return { titulo: 'Mesa Normal 1', descripcion: 'Mesa cuadrada para 4 personas, ambiente familiar.', capacidad: '4 personas', zona: 'Normal' };
  }
  if (mesa.classList.contains('mesa-normal2')) {
    return { titulo: 'Mesa Normal 2', descripcion: 'Mesa cuadrada para 4 personas, ambiente familiar.', capacidad: '4 personas', zona: 'Normal' };
  }
  if (mesa.classList.contains('mesa-normal3')) {
    return { titulo: 'Mesa Normal 3', descripcion: 'Mesa cuadrada para 2 personas, ideal para parejas.', capacidad: '2 personas', zona: 'Normal' };
  }
  if (mesa.classList.contains('mesa-normal4')) {
    return { titulo: 'Mesa Normal 4', descripcion: 'Mesa cuadrada para 2 personas, ideal para parejas.', capacidad: '2 personas', zona: 'Normal' };
  }
  if (mesa.classList.contains('mesa-normal5')) {
    return { titulo: 'Mesa Normal 5', descripcion: 'Mesa rectangular para 6 personas, perfecta para grupos grandes.', capacidad: '6 personas', zona: 'Normal' };
  }
  if (mesa.classList.contains('mesa-normal6')) {
    return { titulo: 'Mesa Normal 6', descripcion: 'Mesa rectangular para 6 personas, perfecta para grupos grandes.', capacidad: '6 personas', zona: 'Normal' };
  }
  if (mesa.classList.contains('mesa-normal7')) {
    return { titulo: 'Mesa Normal 7', descripcion: 'Mesa cuadrada para 4 personas, ambiente familiar.', capacidad: '4 personas', zona: 'Normal' };
  }
  if (mesa.classList.contains('mesa-normal8')) {
    return { titulo: 'Mesa Normal 8', descripcion: 'Mesa cuadrada para 4 personas, ambiente familiar.', capacidad: '4 personas', zona: 'Normal' };
  }
  // Por defecto
  return { titulo: 'Mesa', descripcion: 'Información de la mesa.', capacidad: '-', zona: '-' };
}
