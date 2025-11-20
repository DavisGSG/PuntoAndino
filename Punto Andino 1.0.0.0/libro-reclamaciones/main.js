// Validación dinámica del número de documento según el tipo seleccionado
document.addEventListener('DOMContentLoaded', function() {
	const tipoDocumento = document.getElementById('tipo_documento');
	const numeroDocumento = document.getElementById('numero_documento');

	function actualizarValidacionDocumento() {
		const tipo = tipoDocumento.value;
		if (tipo === 'dni') {
			numeroDocumento.maxLength = 8;
			numeroDocumento.minLength = 8;
			numeroDocumento.pattern = '\\d{8}';
			numeroDocumento.placeholder = 'Ej: 12345678';
			numeroDocumento.value = '';
		} else if (tipo === 'ce') {
			numeroDocumento.maxLength = 12;
			numeroDocumento.minLength = 9;
			numeroDocumento.pattern = '[A-Za-z0-9]{9,12}';
			numeroDocumento.placeholder = 'Ej: X12345678';
			numeroDocumento.value = '';
		} else if (tipo === 'pasaporte') {
			numeroDocumento.maxLength = 12;
			numeroDocumento.minLength = 6;
			numeroDocumento.pattern = '[A-Za-z0-9]{6,12}';
			numeroDocumento.placeholder = 'Ej: 1234567A';
			numeroDocumento.value = '';
		}
	}

	tipoDocumento.addEventListener('change', actualizarValidacionDocumento);
	actualizarValidacionDocumento();
});
