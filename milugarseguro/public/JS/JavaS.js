// ===============================
// 👁️ MOSTRAR / OCULTAR CONTRASEÑA
// ===============================
const togglePassword = document.getElementById("togglePassword");
const password = document.getElementById("password");

if (togglePassword && password) {
  togglePassword.addEventListener("click", function () {
    const type = password.getAttribute("type") === "password" ? "text" : "password";
    password.setAttribute("type", type);
    this.classList.toggle("bx-show");
    this.classList.toggle("bx-hide");
  });
}

// ===============================
// 🔐 REDIRECCIÓN LOGIN Y REGISTRO
// ===============================
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    // No redirigir aquí, Login.js manejará la autenticación
  });
}

const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    // No redirigir aquí, Registro.js manejará el registro
  });
}


// ===============================
// 🔄 SCROLL SUAVE ENTRE SECCIONES
// ===============================
document.addEventListener("DOMContentLoaded", function () {
  const btnIniciar = document.getElementById("btnIniciar");
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".section");

  function scrollToSection(targetId) {
    const target = document.querySelector(targetId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  if (btnIniciar) {
    btnIniciar.addEventListener("click", () => scrollToSection("#info"));
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", function (e) {
      if (this.getAttribute("href").startsWith("#")) {
        e.preventDefault();
        scrollToSection(this.getAttribute("href"));
      }
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
          });
        }
      });
    },
    { rootMargin: "-70px 0px -50% 0px" }
  );

  sections.forEach((section) => observer.observe(section));
});

// ===============================
// 🧑‍💼 BIENVENIDA CON NOMBRE Y ROL
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  const nombre = localStorage.getItem("nombreUsuario");
  const rol = localStorage.getItem("rolUsuario");
  const bienvenida = document.getElementById("bienvenida");

  if (bienvenida) {
    bienvenida.textContent = nombre && rol
      ? `Bienvenido/a ${rol}: ${nombre}`
      : "Bienvenido/a al sistema";
  }

  if (rol === "Administrador" || rol === "Psicólogo") {
    activarEdicion();
  } else {
    soloLectura();
  }
});

// ===============================
// 📅 GESTIÓN DE AGENDA
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  const tablaAgenda = document.getElementById("tablaAgenda");

  if (tablaAgenda && localStorage.getItem("agendaGuardada")) {
    tablaAgenda.innerHTML = localStorage.getItem("agendaGuardada");
  }

  const btnGuardar = document.getElementById("btnGuardar");
  const btnAgregarFila = document.getElementById("btnAgregarFila");
  const btnEliminarFila = document.getElementById("btnEliminarFila");

  btnGuardar?.addEventListener("click", () => {
    localStorage.setItem("agendaGuardada", tablaAgenda.innerHTML);
    alert("Cambios guardados correctamente");
  });

  btnAgregarFila?.addEventListener("click", () => {
    const tbody = tablaAgenda.querySelector("tbody");
    const nuevaFila = document.createElement("tr");

    for (let i = 0; i < 5; i++) {
      const celda = document.createElement("td");
      celda.textContent = "Nuevo espacio";
      celda.setAttribute("contenteditable", "true");
      nuevaFila.appendChild(celda);
    }

    tbody.appendChild(nuevaFila);
  });

  btnEliminarFila?.addEventListener("click", () => {
    const tbody = tablaAgenda.querySelector("tbody");
    if (tbody.rows.length > 0) {
      tbody.deleteRow(tbody.rows.length - 1);
    } else {
      alert("No hay filas para eliminar");
    }
  });
});

// ===============================
// ✏️ CONTROL DE EDICIÓN SEGÚN ROL
// ===============================
function activarEdicion() {
  document.querySelectorAll("#tablaAgenda td").forEach(td =>
    td.setAttribute("contenteditable", "true")
  );

  ["btnGuardar", "btnAgregarFila", "btnEliminarFila"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "inline-block";
  });
}

function soloLectura() {
  document.querySelectorAll("#tablaAgenda td").forEach(td =>
    td.setAttribute("contenteditable", "false")
  );

  ["btnGuardar", "btnAgregarFila", "btnEliminarFila"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
}

// ===============================
// 🔄 CAMBIO DE VISTA
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  const btnCronograma = document.getElementById("btnCronograma");
  const bienvenidaBox = document.getElementById("bienvenidaBox");
  const cronogramaBox = document.getElementById("cronogramaBox");

  btnCronograma?.addEventListener("click", () => {
    bienvenidaBox.style.display = "none";
    cronogramaBox.style.display = "block";
  });
});

// Función para salir
function salir() {
  localStorage.clear();
  sessionStorage.clear();
  // RUTA ACTUALIZADA
  window.location.href = "../index.html";
}

// ===============================
// 📩 SOLICITUD DE HISTORIAL CLÍNICO
// ===============================
// Esta sección se ha eliminado porque ahora usamos un enlace directo en el HTML

function showCustomAlert(message) {
  const alert = document.createElement("div");
  alert.className = "custom-alert";
  alert.innerHTML = `
    <span>${message}</span>
    <button class="close-btn" aria-label="Cerrar alerta">&times;</button>
  `;

  alert.querySelector(".close-btn").addEventListener("click", () => closeAlert(alert));
  document.body.appendChild(alert);

  setTimeout(() => alert.classList.add("show"), 100);
  setTimeout(() => closeAlert(alert), 4000);
}

function closeAlert(alertEl) {
  alertEl.classList.remove("show");
  setTimeout(() => alertEl.remove(), 300);
}

// ===============================
// 🧭 EFECTO HOVER EN OPCIONES
// ===============================
document.querySelectorAll('.option').forEach(option => {
  option.addEventListener('mouseenter', () => option.style.transform = 'translateY(-3px)');
  option.addEventListener('mouseleave', () => option.style.transform = 'translateY(0)');
});

// ===============================
// 📤 FUNCIONALIDAD DE SUBIR ARCHIVO
// ===============================
function subirArchivo() {
  alert("Funcionalidad de subir archivo implementada");
}

// ===============================
// 🧪 LOG DE CARGA INICIAL
// ===============================
window.addEventListener("DOMContentLoaded", () => {
  console.log("Bienvenido a Mi Lugar Seguro");
});

// Tab navigation
function showTab(tabName) {
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.classList.remove('active'));

    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => btn.classList.remove('active'));

    document.getElementById(tabName).classList.add('active');
    event.target.closest('.tab-btn').classList.add('active');
}

// Mood toggle
let currentMood = 0;
const moods = ['😊', '😌', '🤔', '😔', '😴', '🌟'];
const moodNames = ['Feliz', 'Relajado', 'Pensativo', 'Melancólico', 'Cansado', 'Inspirado'];

function toggleMood() {
    currentMood = (currentMood + 1) % moods.length;
    document.getElementById('moodEmoji').textContent = moods[currentMood];
    showNotification(`Estado de ánimo: ${moodNames[currentMood]}`);
}

function addAppointment() {
    showNotification('Nueva cita agregada correctamente');
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #38AAB3;
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(56, 170, 179, 0.3);
        z-index: 1001;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);

    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll('.calendar-day').forEach(day => {
        day.addEventListener('click', function() {
            if (this.classList.contains('has-appointment')) {
                showNotification('Ver detalles de la cita del día ' + this.textContent);
            } else {
                showNotification('Agregar nueva cita para el día ' + this.textContent);
            }
        });
    });

    document.querySelectorAll('.appointment-card').forEach(card => {
        card.addEventListener('click', function() {
            const patient = this.querySelector('.appointment-patient').textContent;
            showNotification(`Abriendo perfil de ${patient}`);
        });
    });

   
});