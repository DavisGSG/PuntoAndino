// Lógica para gestión de flyers de eventos
// Almacenamiento local (localStorage) para pruebas

document.addEventListener('DOMContentLoaded', () => {
    // Configurar restricciones de fechas
    const hoy = new Date().toISOString().slice(0,10);
    const inicioInput = document.getElementById('flyer-inicio');
    const finInput = document.getElementById('flyer-fin');
    inicioInput.setAttribute('min', hoy);
    inicioInput.addEventListener('change', function() {
        finInput.value = '';
        finInput.setAttribute('min', this.value);
    });
    finInput.setAttribute('min', hoy);

    renderFlyers();
    renderVistaPrevia();

    document.getElementById('form-flyer').addEventListener('submit', agregarFlyer);
});

function getFlyers() {
    return JSON.parse(localStorage.getItem('flyers') || '[]');
}

function setFlyers(flyers) {
    localStorage.setItem('flyers', JSON.stringify(flyers));
}

function agregarFlyer(e) {
    e.preventDefault();
    const imagenInput = document.getElementById('flyer-imagen');
    const inicio = document.getElementById('flyer-inicio').value;
    const fin = document.getElementById('flyer-fin').value;
    if (!imagenInput.files[0]) return alert('Selecciona una imagen');
    const reader = new FileReader();
    reader.onload = function(evt) {
        const flyers = getFlyers();
        flyers.push({
            id: Date.now(),
            imagen: evt.target.result,
            inicio,
            fin
        });
        setFlyers(flyers);
        renderFlyers();
        renderVistaPrevia();
        document.getElementById('form-flyer').reset();
    };
    reader.readAsDataURL(imagenInput.files[0]);
}

function renderFlyers() {
    const flyers = getFlyers();
    const cont = document.getElementById('flyers-container');
    cont.innerHTML = '';
    if (flyers.length === 0) {
        cont.innerHTML = '<p>No hay flyers cargados.</p>';
        return;
    }
    flyers.forEach(flyer => {
        const div = document.createElement('div');
        div.className = 'flyer-item';
        div.innerHTML = `
            <img src="${flyer.imagen}" alt="Flyer" width="150"><br>
            <b>Vigencia:</b> ${flyer.inicio} a ${flyer.fin}<br>
            <button onclick="eliminarFlyer(${flyer.id})">Eliminar</button>
            <button onclick="editarFechas(${flyer.id})">Editar fechas</button>
        `;
        cont.appendChild(div);
    });
}

function eliminarFlyer(id) {
    if (!confirm('¿Eliminar este flyer?')) return;
    let flyers = getFlyers();
    flyers = flyers.filter(f => f.id !== id);
    setFlyers(flyers);
    renderFlyers();
    renderVistaPrevia();
}

function editarFechas(id) {
    const flyers = getFlyers();
    const flyer = flyers.find(f => f.id === id);
    const nuevoInicio = prompt('Nueva fecha de inicio (YYYY-MM-DD):', flyer.inicio);
    const nuevoFin = prompt('Nueva fecha de fin (YYYY-MM-DD):', flyer.fin);
    if (nuevoInicio && nuevoFin) {
        flyer.inicio = nuevoInicio;
        flyer.fin = nuevoFin;
        setFlyers(flyers);
        renderFlyers();
        renderVistaPrevia();
    }
}

function renderVistaPrevia() {
    const flyers = getFlyers();
    const hoy = new Date().toISOString().slice(0,10);
    const actual = flyers.find(f => f.inicio <= hoy && f.fin >= hoy);
    const flyerActualCont = document.getElementById('flyer-actual-contenido');
    if (actual) {
        flyerActualCont.innerHTML = `<img src="${actual.imagen}" alt="Flyer actual" width="250">`;
    } else {
        flyerActualCont.innerHTML = `<div class='proximamente'>Próximamente</div>`;
    }
    const pasados = flyers.filter(f => f.fin < hoy);
    const pasadosCont = document.getElementById('flyers-pasados-contenido');
    pasadosCont.innerHTML = '';
    if (pasados.length === 0) {
        pasadosCont.innerHTML = '<p>No hay flyers pasados.</p>';
    } else {
        pasados.forEach(f => {
            const div = document.createElement('div');
            div.className = 'flyer-pasado';
            div.innerHTML = `<img src="${f.imagen}" alt="Flyer pasado" width="120"><br><span>${f.inicio} a ${f.fin}</span>`;
            pasadosCont.appendChild(div);
        });
    }
}

// Exponer funciones globales para botones inline
window.eliminarFlyer = eliminarFlyer;
window.editarFechas = editarFechas;
