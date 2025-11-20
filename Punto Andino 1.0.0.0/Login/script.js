document.querySelectorAll('.role-card').forEach(function(card) {
    card.addEventListener('click', function() {
        var role = card.querySelector('span').textContent.trim().toLowerCase();
        if (role === 'trabajador') {
            window.location.href = 'trabajador.html';
        } else if (role === 'administrador') {
            window.location.href = 'administrador.html';
        }
    });
});
