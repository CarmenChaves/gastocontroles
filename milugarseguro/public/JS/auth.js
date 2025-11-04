/**
 * auth.js - Sistema de autenticación robusto y seguro
 * Ubicación: /JS/auth.js
 * 
 * ✔ Protege rutas automáticamente
 * ✔ Gestiona roles y UI del usuario
 * ✔ Soporta rutas relativas desde / o /HTML/
 * ✔ Limpia sesión completamente al cerrar
 * 
 * IMPORTANTE: Incluir este script como el PRIMERO en <head> o al inicio de <body>
 */

(function () {
  // === 1. CONFIGURACIÓN ===
  const PAGINAS_PROTEGIDAS = ['Agenda.html', 'Citas.html', 'perfil.html']; // Agrega más si necesitas
  const ROL_EDITOR = ['psicologa', 'administrador'];

  // Determinar base de rutas según ubicación actual
  const ESTAMOS_EN_HTML = window.location.pathname.includes('/HTML/');
  const BASE_PATH = ESTAMOS_EN_HTML ? '' : 'HTML/';

  // === 2. VERIFICACIÓN INMEDIATA DE SESIÓN (ANTES DE RENDERIZAR) ===
  const usuario = sessionStorage.getItem('usuario');
  const rutaActual = window.location.pathname.split('/').pop() || 'index.html';

  console.log('🔒 auth.js ejecutándose...');
  console.log('📄 Archivo actual:', rutaActual);
  console.log('👤 Usuario en sesión:', usuario ? 'Sí' : 'No');

  // Si la página está protegida y no hay usuario → redirigir a login
  if (PAGINAS_PROTEGIDAS.includes(rutaActual) && !usuario) {
    console.log('❌ Acceso denegado - Redirigiendo a login...');

    // Opcional: guardar destino para redirigir después del login
    sessionStorage.setItem('redirectAfterLogin', window.location.pathname);

    window.location.replace(`${BASE_PATH}Login.html`);
    return; // Detiene ejecución limpia (sin throw)
  }

  // === 3. CLASE DE GESTIÓN DE AUTENTICACIÓN ===
  window.AuthManager = {
    getCurrentUser() {
      const u = sessionStorage.getItem('usuario');
      return u ? JSON.parse(u) : null;
    },

    isAuthenticated() {
      return sessionStorage.getItem('usuario') !== null;
    },

    isEditor(user = this.getCurrentUser()) {
      return user && ROL_EDITOR.includes(user.rol);
    },

    getRolDisplayName(rol) {
      const roles = {
        paciente: 'Paciente',
        psicologa: 'Psicóloga',
        administrador: 'Administrador',
        estudiante: 'Estudiante',
        docente: 'Docente'
      };
      return roles[rol] || rol;
    },

    logout() {
      sessionStorage.clear();
      localStorage.clear();
      window.location.replace(ESTAMOS_EN_HTML ? 'Login.html' : 'HTML/Login.html');
    }
  };

  // === 4. ACTUALIZAR INTERFAZ AL CARGAR DOM ===
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', actualizarInterfazUsuario);
  } else {
    actualizarInterfazUsuario();
  }

  function actualizarInterfazUsuario() {
    const user = AuthManager.getCurrentUser();
    const loginLink = document.querySelector('nav a[href*="Login.html"]');

    // Actualizar enlace de login/perfil
    if (loginLink) {
      if (user) {
        // Usuario logueado - mostrar GIF de perfil
        loginLink.innerHTML = '<img src="' + (ESTAMOS_EN_HTML ? '../Assets/user.gif' : 'Assets/user.gif') + '" alt="Mi Perfil" style="height: 70px; vertical-align: middle;">';
        loginLink.href = ESTAMOS_EN_HTML ? 'perfil.html' : 'HTML/perfil.html';
        loginLink.onclick = null; // Eliminar handlers anteriores
      } else {
        // Sin sesión - mostrar texto "Iniciar sesión"
        loginLink.textContent = 'Iniciar sesión';
        loginLink.href = ESTAMOS_EN_HTML ? 'Login.html' : 'HTML/Login.html';
      }
    }

    // Actualizar info en header (si existe un elemento con id="userRole")
    const userRoleEl = document.getElementById('userRole');
    if (user && userRoleEl) {
      userRoleEl.innerHTML = `
        <div style="text-align: right;">
          <p style="margin: 0; font-weight: 600;">${user.nombre_completo || user.nombre}</p>
          <p style="margin: 0; font-size: 0.9em; color: #666;">${AuthManager.getRolDisplayName(user.rol)}</p>
          <button onclick="AuthManager.logout()" 
                  style="margin-top: 5px; padding: 5px 15px; background: #e76f51; color: white; border: none; border-radius: 4px; cursor: pointer;">
            Cerrar Sesión
          </button>
        </div>
      `;
    }
  }
})();