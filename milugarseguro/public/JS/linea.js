// ===============================
// 📩 LÍNEA DE EMERGENCIA - MI LUGAR SEGURO
// ===============================

// Esperar a que el DOM esté completamente cargado
document.addEventListener("DOMContentLoaded", function() {
  
  // ===============================
  // BOTÓN SOLICITAR HISTORIAL
  // ===============================
  const btnSolicitarHistorial = document.querySelector('.history-button');
  
  if (btnSolicitarHistorial) {
    console.log('✅ Botón encontrado, agregando evento...');
    
    btnSolicitarHistorial.addEventListener('click', function(e) {
      e.preventDefault(); // Prevenir comportamiento por defecto
      console.log('🔄 Redirigiendo a historial...');
      
      // Redirección directa
      window.location.href = 'historial.html';
    });
  } else {
    console.log('ℹ️ Botón de historial no encontrado en esta página');
  }

  // ===============================
  // 🧭 EFECTO HOVER EN OPCIONES
  // ===============================
  const opciones = document.querySelectorAll('.option');
  
  opciones.forEach(option => {
    option.addEventListener('mouseenter', function() {
      this.style.transform = 'translateY(-3px)';
    });
    
    option.addEventListener('mouseleave', function() {
      this.style.transform = 'translateY(0)';
    });
  });

  // ===============================
  // 📱 LOG DE CARGA
  // ===============================
  console.log('✅ Línea de Emergencia cargada correctamente');
  console.log('📍 Ruta actual:', window.location.pathname);
});

// ===============================
// 🚨 FUNCIÓN DE EMERGENCIA ALTERNATIVA
// ===============================
function redirigirHistorial() {
  console.log('Función alternativa activada');
  window.location.href = 'historial.html';
}

// ===============================
// 🔄 VERIFICACIÓN DE RUTA
// ===============================
window.addEventListener('load', function() {
  console.log('Página completamente cargada');
  console.log('URL completa:', window.location.href);
});