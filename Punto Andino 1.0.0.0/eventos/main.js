// --- ZOOM MULTINIVEL Y MOVER FLYER EN MODAL ---
let zoomLevel = 1;
const ZOOM_MIN = 1;
const ZOOM_MAX = 3.2;
const ZOOM_STEP = 0.6;

function setZoomFlyer(level) {
	const img = document.querySelector('.flyer-modal-img');
	if (!img) return;
	zoomLevel = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, level));
	if (zoomLevel > 1) {
		img.classList.add('zoom');
		img.style.cursor = 'move';
	} else {
		img.classList.remove('zoom');
		img.style.cursor = 'grab';
		img.style.left = img.style.top = '';
	}
	img.style.transform = `scale(${zoomLevel})`;
	img.style.transition = 'transform 0.2s, left 0.2s, top 0.2s';
}

document.addEventListener('DOMContentLoaded', () => {
	// Botones de zoom
	const zoomInBtn = document.getElementById('zoom-in');
	const zoomOutBtn = document.getElementById('zoom-out');
	const modalImg = document.querySelector('.flyer-modal-img');
	if (zoomInBtn && zoomOutBtn && modalImg) {
		zoomInBtn.addEventListener('click', e => {
			e.stopPropagation();
			setZoomFlyer(zoomLevel + ZOOM_STEP);
		});
		zoomOutBtn.addEventListener('click', e => {
			e.stopPropagation();
			setZoomFlyer(zoomLevel - ZOOM_STEP);
		});
	}

	// Mover imagen con mouse cuando está en zoom
	let dragging = false;
	let startX, startY, startLeft, startTop;
	if (modalImg) {
		modalImg.addEventListener('mousedown', function(e) {
			if (zoomLevel <= 1) return;
			dragging = true;
			startX = e.clientX;
			startY = e.clientY;
			startLeft = parseInt(modalImg.style.left || 0);
			startTop = parseInt(modalImg.style.top || 0);
			modalImg.style.transition = 'none';
			document.body.style.userSelect = 'none';
		});
		document.addEventListener('mousemove', function(e) {
			if (dragging && zoomLevel > 1) {
				let dx = e.clientX - startX;
				let dy = e.clientY - startY;
				// Limitar el movimiento para que la imagen no sobresalga del modal
				const modal = document.querySelector('.flyer-modal-content');
				if (modal) {
					const imgRect = modalImg.getBoundingClientRect();
					const modalRect = modal.getBoundingClientRect();
					let maxLeft = (zoomLevel - 1) * modalRect.width / 2;
					let maxTop = (zoomLevel - 1) * modalRect.height / 2;
					let newLeft = Math.max(-maxLeft, Math.min(maxLeft, startLeft + dx));
					let newTop = Math.max(-maxTop, Math.min(maxTop, startTop + dy));
					modalImg.style.left = newLeft + 'px';
					modalImg.style.top = newTop + 'px';
				}
			}
		});
		document.addEventListener('mouseup', function() {
			dragging = false;
			document.body.style.userSelect = '';
		});
	}

	// Reset zoom al cerrar modal
	const modal = document.getElementById('flyer-modal');
	if (modal) {
		modal.addEventListener('transitionend', function() {
			if (!modal.classList.contains('open')) {
				setZoomFlyer(1);
				if (modalImg) {
					modalImg.style.left = modalImg.style.top = '';
				}
			}
		});
	}
});
// --- MODAL FLYER DETALLE ---
function abrirModalFlyer(src, alt) {
	const modal = document.getElementById('flyer-modal');
	const modalImg = modal.querySelector('.flyer-modal-img');
	modalImg.src = src;
	modalImg.alt = alt || '';
	modal.classList.add('open');
}

function cerrarModalFlyer() {
	const modal = document.getElementById('flyer-modal');
	modal.classList.remove('open');
	setTimeout(() => {
		modal.querySelector('.flyer-modal-img').src = '';
	}, 200);
}

document.addEventListener('DOMContentLoaded', () => {
	// Delegación para todos los flyers
	document.body.addEventListener('click', function(e) {
		const flyerImg = e.target.closest('.flyer-img');
		if (flyerImg) {
			abrirModalFlyer(flyerImg.src, flyerImg.alt);
		}
		// Cerrar modal
		const modal = document.getElementById('flyer-modal');
		if (modal && modal.classList.contains('open')) {
			if (
				e.target.classList.contains('flyer-modal-close') ||
				e.target.classList.contains('flyer-modal-bg')
			) {
				cerrarModalFlyer();
			}
		}
	});
	// Cerrar con Escape
	document.addEventListener('keydown', function(e) {
		if (e.key === 'Escape') cerrarModalFlyer();
	});
});

// Configuración de flyers: intentar cargar desde localStorage (clave 'flyers')
// Si no hay datos en localStorage, usar un array por defecto.
function getStoredFlyers() {
	try {
		const raw = localStorage.getItem('flyers');
		if (!raw) return null;
		const stored = JSON.parse(raw);
		if (!Array.isArray(stored)) return null;
		// El administrador guarda objetos con { id, imagen, inicio, fin }
		// Mapear al formato esperado por esta página: { src, alt, fechaInicio, fechaFin }
		return stored.map(f => ({
			src: f.imagen || f.src || '',
			alt: f.alt || `Flyer ${f.id || ''}`,
			fechaInicio: f.inicio || f.fechaInicio || f.from || '',
			fechaFin: f.fin || f.fechaFin || f.to || ''
		}));
	} catch (e) {
		console.warn('No se pudieron leer flyers desde localStorage:', e);
		return null;
	}
}

const defaultFlyers = [
	// Flyer actual (vigente)
	{
		src: 'images/Flyers/actual.jpg',
		alt: 'Flyer Actual',
		fechaInicio: '2025-09-20',
		fechaFin: '2025-09-30'
	},
	// Flyers pasados
	{
		src: 'images/Flyers/flyer1.jpg',
		alt: 'Flyer Evento 1',
		fechaInicio: '2025-08-01',
		fechaFin: '2025-08-10'
	},
	{
		src: 'images/Flyers/flyer2.jpg',
		alt: 'Flyer Evento 2',
		fechaInicio: '2025-07-10',
		fechaFin: '2025-07-15'
	},
	{
		src: 'images/Flyers/flyer3.jpg',
		alt: 'Flyer Evento 3',
		fechaInicio: '2025-06-01',
		fechaFin: '2025-06-05'
	}
];

const flyers = getStoredFlyers() || defaultFlyers;

const hoy = new Date();

// Determinar flyer vigente
let flyerActual = null;
const flyersPasados = [];
flyers.forEach(flyer => {
	const inicio = new Date(flyer.fechaInicio);
	const fin = new Date(flyer.fechaFin);
	if (hoy >= inicio && hoy <= fin && !flyerActual) {
		flyerActual = flyer;
	} else if (fin < hoy) {
		flyersPasados.push(flyer);
	}
});

// Renderizar flyer actual
const actualContainer = document.querySelector('.evento-actual-container');
if (actualContainer) {
	actualContainer.innerHTML = '';
	if (flyerActual) {
		actualContainer.innerHTML = `
			<div class="flyer-card flyer-actual">
				<img src="${flyerActual.src}" alt="${flyerActual.alt}" class="flyer-img">
			</div>
		`;
	} else {
		actualContainer.innerHTML = `
			<div class="flyer-card flyer-actual flyer-proximamente">
				<div class="flyer-prox-bg">
					<span class="flyer-prox-text">Próximamente</span>
				</div>
			</div>
		`;
	}
}

// Renderizar flyers pasados
const grid = document.querySelector('.eventos-grid');
if (grid) {
	grid.innerHTML = '';
	flyersPasados.forEach(flyer => {
		grid.innerHTML += `
			<div class="flyer-card">
				<img src="${flyer.src}" alt="${flyer.alt}" class="flyer-img">
			</div>
		`;
	});
}
