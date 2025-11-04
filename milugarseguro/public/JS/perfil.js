/**
 * perfil.js - Gestión de la página de perfil
 * Ubicación: /JS/perfil.js
 */

const API_URL = '/milugarseguro/api/perfil.php';

// Formatear rol para mostrar
function formatearRol(rol) {
  const roles = {
    'estudiante': 'Estudiante',
    'docente': 'Docente',
    'psicologa': 'Psicóloga',
    'administrador': 'Administrador',
    'paciente': 'Paciente'
  };
  return roles[rol] || rol;
}

// Formatear fecha
function formatearFecha(fecha) {
  if (!fecha) return 'No disponible';
  
  try {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch (error) {
    return 'No disponible';
  }
}

// Formatear fecha corta (para citas)
function formatearFechaCorta(fecha) {
  if (!fecha) return '';
  
  try {
    const date = new Date(fecha + 'T00:00:00');
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch (error) {
    return fecha;
  }
}

// Formatear hora (de HH:MM:SS a HH:MM)
function formatearHora(hora) {
  if (!hora) return '';
  return hora.substring(0, 5); // Obtiene solo HH:MM
}

// ✅ FUNCIÓN PRINCIPAL: Cargar datos completos del perfil desde la API
async function cargarPerfilCompleto() {
  try {
    // Llamar a la API para obtener TODOS los datos
    const response = await fetch(API_URL, {
      method: 'GET',
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error('Error al cargar el perfil');
    }

    const data = await response.json();

    if (data.success && data.usuario) {
      const usuario = data.usuario;
      
      // 1️⃣ Actualizar datos básicos
      document.getElementById('profileName').textContent = 
        usuario.nombre_completo || 'Usuario';
      
      document.getElementById('profileRole').textContent = 
        formatearRol(usuario.rol);

      // 2️⃣ Actualizar información personal
      document.getElementById('profileEmail').textContent = 
        usuario.email || '---';
      
      document.getElementById('profileId').textContent = 
        usuario.identificacion || '---';
      
      document.getElementById('profilePhone').textContent = 
        usuario.telefono || 'No disponible';
      
      document.getElementById('profileBirthdate').textContent = 
        formatearFecha(usuario.fecha_nacimiento);

      // 3️⃣ Mostrar citas pendientes
      const citasPendientesEl = document.getElementById('profileCitasPendientes');
      
      if (data.tiene_citas && data.cantidad > 0) {
        let citasHTML = '';
        
        data.citas.forEach((cita, index) => {
          const fechaFormateada = formatearFechaCorta(cita.fecha);
          const horaFormateada = formatearHora(cita.hora);
          
          citasHTML += `
            <div class="cita-item" style="margin-top: ${index > 0 ? '8px' : '0'};">
              <strong>📅 ${fechaFormateada}</strong> a las <strong>🕐 ${horaFormateada}</strong>
              ${cita.motivo ? `<br><small style="color: #666;">Motivo: ${cita.motivo}</small>` : ''}
            </div>
          `;
        });
        
        citasPendientesEl.innerHTML = citasHTML;
        citasPendientesEl.style.color = '#333';
      } else {
        citasPendientesEl.textContent = 'No tienes citas pendientes';
        citasPendientesEl.style.color = '#2a9d8f';
      }

      // 4️⃣ Mostrar sección académica para estudiantes
      if (usuario.rol === 'estudiante') {
        document.getElementById('studentSection').style.display = 'block';
        document.getElementById('profileGrade').textContent = usuario.grado || '---';
        document.getElementById('profileGroup').textContent = usuario.grupo || '---';
      }

      // 5️⃣ Actualizar sessionStorage con los datos completos
      sessionStorage.setItem('usuario', JSON.stringify(usuario));

    } else {
      throw new Error(data.message || 'Error al cargar los datos');
    }

  } catch (error) {
    console.error('Error al cargar el perfil:', error);
    alert('Error al cargar los datos del perfil. Por favor, intenta nuevamente.');
  }
}

// Función para editar perfil
function editProfile() {
  window.location.href = '/milugarseguro/public/HTML/editar.html';
}

// Función para cambiar contraseña
function changePassword() {
  const usuario = JSON.parse(sessionStorage.getItem('usuario'));
  
  if (!usuario) return;
  
  const nuevaPassword = prompt('Ingresa tu nueva contraseña:');
  
  if (nuevaPassword && nuevaPassword.length >= 6) {
    alert('Funcionalidad de cambio de contraseña en desarrollo.');
    console.log('Solicitud de cambio de contraseña para:', usuario.email);
  } else if (nuevaPassword) {
    alert('La contraseña debe tener al menos 6 caracteres');
  }
}

// Función para cerrar sesión
function logout() {
  if (confirm('¿Estás seguro de cerrar sesión?')) {
    sessionStorage.clear();
    localStorage.clear();
    alert('Sesión cerrada exitosamente');
    window.location.href = '../HTML/Login.html';
  }
}

// ✅ EVENTO PRINCIPAL - Cargar perfil cuando la página esté lista
document.addEventListener('DOMContentLoaded', async () => {
  const usuario = JSON.parse(sessionStorage.getItem('usuario'));

  // Verificar si hay sesión activa
  if (!usuario) {
    alert('No hay sesión activa. Serás redirigido a inicio.');
    window.location.href = '../index.html';
    return;
  }

  // Cargar datos completos desde la API
  await cargarPerfilCompleto();
});