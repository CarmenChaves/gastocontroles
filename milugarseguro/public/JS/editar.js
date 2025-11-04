// Cargar datos del usuario al abrir el modal
function cargarDatosUsuario() {
  const usuario = JSON.parse(sessionStorage.getItem('usuario'));
  
  if (!usuario) {
    window.location.href = '../HTML/Login.html';
    return;
  }

  document.getElementById('nombreCompleto').value = usuario.nombre_completo || usuario.nombre || '';
  document.getElementById('email').value = usuario.email || '';
  document.getElementById('identificacion').value = usuario.identificacion || '';
  document.getElementById('telefono').value = usuario.telefono || '';
  document.getElementById('fechaNacimiento').value = usuario.fecha_nacimiento || '';

  // Campos de estudiante
  if (usuario.rol === 'estudiante') {
    document.getElementById('studentFields').style.display = 'block';
    document.getElementById('grado').value = usuario.grado || '';
    document.getElementById('grupo').value = usuario.grupo || '';
  }
}

// Mostrar alerta
function mostrarAlerta(mensaje, tipo) {
  const alertContainer = document.getElementById('alertContainer');
  alertContainer.innerHTML = `
    <div class="alert alert-${tipo}">
      <i class='bx ${tipo === 'success' ? 'bx-check-circle' : tipo === 'error' ? 'bx-error' : 'bx-info-circle'}'></i>
      ${mensaje}
    </div>
  `;

  if (tipo === 'success') {
    setTimeout(() => {
      alertContainer.innerHTML = '';
    }, 3000);
  }
}

// Guardar cambios
document.getElementById('editProfileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const btnGuardar = document.getElementById('btnGuardar');
  btnGuardar.disabled = true;
  btnGuardar.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> Guardando...';

  const usuario = JSON.parse(sessionStorage.getItem('usuario'));
  
  const datosActualizados = {
    nombre_completo: document.getElementById('nombreCompleto').value,
    telefono: document.getElementById('telefono').value,
    fecha_nacimiento: document.getElementById('fechaNacimiento').value
  };

  // Agregar campos de estudiante si aplica
  if (usuario.rol === 'estudiante') {
    datosActualizados.grado = document.getElementById('grado').value;
    datosActualizados.grupo = document.getElementById('grupo').value;
  }

  try {
    const response = await fetch('/milugarseguro/api/perfil.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datosActualizados),
      credentials: 'include'
    });

    const data = await response.json();

    if (data.success) {
      const usuarioActualizado = { ...usuario, ...datosActualizados };
      sessionStorage.setItem('usuario', JSON.stringify(usuarioActualizado));

      mostrarAlerta('¡Perfil actualizado exitosamente!', 'success');
      
      setTimeout(() => {
        window.location.href = '../HTML/perfil.html';
      }, 1500);
    } else {
      mostrarAlerta(data.message || 'Error al actualizar el perfil', 'error');
      btnGuardar.disabled = false;
      btnGuardar.innerHTML = '<i class="bx bx-check"></i> Guardar Cambios';
    }
  } catch (error) {
    console.error('Error:', error);
    mostrarAlerta('Error de conexión. Intenta nuevamente.', 'error');
    btnGuardar.disabled = false;
    btnGuardar.innerHTML = '<i class="bx bx-check"></i> Guardar Cambios';
  }
});

function cancelar() {
  if (confirm('¿Deseas cancelar? Los cambios no guardados se perderán.')) {
    window.location.href = '../HTML/perfil.html';
  }
}

// Ejecutar al cargar
cargarDatosUsuario();
