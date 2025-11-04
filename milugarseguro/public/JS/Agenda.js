/**
 * Agenda.js - Sistema de gestión de agenda y estado de ánimo
 * Ubicación: /JS/Agenda.js
 * 
 * NOTA: La verificación de autenticación la hace auth.js
 */

const API_URL = '/milugarseguro/api/agenda.php';

// Variables globales
let eventos = [];
let currentDate = new Date();
let usuarioActual = null;

// ==================== DATOS ESTADOS DE ÁNIMO ====================
const moods = [
    { emoji: '😢', label: 'Triste', nivel: 1 },
    { emoji: '😔', label: 'Mal', nivel: 2 },
    { emoji: '😐', label: 'Neutral', nivel: 3 },
    { emoji: '🙂', label: 'Bien', nivel: 4 },
    { emoji: '😊', label: 'Muy bien', nivel: 5 },
    { emoji: '😄', label: 'Excelente', nivel: 6 }
];

// ==================== FUNCIONES API ====================
async function apiCall(endpoint, metodo = 'GET', data = null) {
    try {
        const options = {
            method: metodo,
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include'
        };

        if (data && metodo !== 'GET') {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(`${API_URL}?accion=${endpoint}`, options);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.mensaje || 'Error en la operación');
        }
        
        return result;
    } catch (error) {
        console.error('Error API:', error);
        showNotification(error.message, 'error');
        throw error;
    }
}

// ==================== FUNCIONES EVENTOS ====================
async function cargarEventos() {
    try {
        // Cargar eventos normales
        const resultEventos = await apiCall('eventos', 'GET');
        eventos = resultEventos.data || [];
        
        // Cargar citas desde la API de citas
        await cargarCitas();
        
        renderCalendar();
        renderSchedule();
    } catch (error) {
        console.error('Error cargando eventos:', error);
    }
}

// ==================== FUNCIÓN PARA CARGAR CITAS ====================
async function cargarCitas() {
    try {
        const usuario = JSON.parse(sessionStorage.getItem('usuario'));
        if (!usuario || !usuario.id) {
            console.log('ℹ️ No hay usuario en sesión para cargar citas');
            return;
        }
        
        const response = await fetch(`/milugarseguro/api/citas.php?usuario_id=${usuario.id}`);
        const result = await response.json();
        
        if (result.success && result.citas) {
            // Convertir citas a formato de eventos
            const citasComoEventos = result.citas.map(cita => ({
                id: `cita_${cita.id}`,
                titulo: `📅 CITA: ${cita.motivo || 'Consulta psicológica'}`,
                fecha_hora: `${cita.fecha} ${cita.hora}`,
                descripcion: `Paciente: ${cita.paciente_nombre || 'Sin nombre'}\nEstado: ${cita.estado}`,
                tipo: 'cita',
                estado: cita.estado,
                es_cita: true
            }));
            
            // Agregar citas al array de eventos
            eventos = [...eventos, ...citasComoEventos];
            
            console.log('✅ Citas cargadas:', citasComoEventos.length);
        }
    } catch (error) {
        console.error('❌ Error cargando citas:', error);
    }
}

async function agregarEvento() {
    const scheduleTitleInput = document.getElementById('scheduleTitle');
    const scheduleDateTimeInput = document.getElementById('scheduleDateTime');
    const scheduleDescriptionInput = document.getElementById('scheduleDescription');
    
    const titulo = scheduleTitleInput.value.trim();
    const fechaHora = scheduleDateTimeInput.value;
    const descripcion = scheduleDescriptionInput.value.trim();

    if (!titulo) {
        showNotification('El título es obligatorio', 'error');
        return;
    }
    
    if (!fechaHora) {
        showNotification('La fecha y hora son obligatorias', 'error');
        return;
    }

    try {
        const fechaHoraMySQL = convertirFechaAMySQL(fechaHora);
        
        await apiCall('crear_evento', 'POST', {
            titulo,
            fecha_hora: fechaHoraMySQL,
            descripcion,
            tipo: 'tarea'
        });

        scheduleTitleInput.value = '';
        scheduleDateTimeInput.value = '';
        scheduleDescriptionInput.value = '';
        
        showNotification('✅ Evento agregado correctamente', 'success');
        cargarEventos();
    } catch (error) {
        console.error('❌ Error agregando evento:', error);
        showNotification('Error al agregar evento: ' + error.message, 'error');
    }
}

async function eliminarEvento(id) {
    if (!confirm('¿Eliminar este evento?')) return;

    try {
        await apiCall('eliminar_evento', 'DELETE', { id });
        showNotification('Evento eliminado', 'success');
        cargarEventos();
    } catch (error) {
        console.error('Error eliminando evento:', error);
    }
}

// ==================== FUNCIONES ESTADO DE ÁNIMO ====================
async function registrarAnimo(nivel, label) {
    try {
        await apiCall('registrar_animo', 'POST', {
            nivel_animo: nivel,
            notas: label
        });
        showNotification(`Ánimo registrado: ${label}`, 'success');
    } catch (error) {
        console.error('Error registrando ánimo:', error);
    }
}

// ==================== FUNCIONES MÉTRICAS ====================
async function cargarMetricas() {
    const esEditor = usuarioActual.rol === 'psicologa' || usuarioActual.rol === 'administrador';
    if (!esEditor) return;

    try {
        const result = await apiCall('metricas', 'GET');
        const metricas = result.data;

        document.querySelector('.metric-card:nth-child(1) .metric-value').textContent = 
            metricas.sesiones_completadas || 0;
        document.querySelector('.metric-card:nth-child(2) .metric-value').textContent = 
            metricas.pacientes_activos || 0;
        document.querySelector('.metric-card:nth-child(3) .metric-value').textContent = 
            metricas.tareas_pendientes || 0;
        document.querySelector('.metric-card:nth-child(4) .metric-value').textContent = 
            metricas.citas_proximas || 0;
    } catch (error) {
        console.error('Error cargando métricas:', error);
    }
}

// ==================== FUNCIONES AUXILIARES ====================
// Convertir de formato MySQL a Date
function convertirFechaDeMySQL(fechaHoraMySQL) {
    // Convierte "2025-10-24 14:30:00" a objeto Date
    if (!fechaHoraMySQL) return null;
    
    // Reemplazar espacio por T para formato ISO
    const fechaISO = fechaHoraMySQL.replace(' ', 'T');
    
    return new Date(fechaISO);
}

// Convertir de formato datetime-local a MySQL
function convertirFechaAMySQL(fechaHoraLocal) {
    // Convierte "2025-10-22T14:30" (datetime-local) a "2025-10-22 14:30:00" (MySQL)
    if (!fechaHoraLocal) return null;
    
    const fechaConEspacio = fechaHoraLocal.replace('T', ' ');
    
    if (fechaConEspacio.length === 16) {
        return fechaConEspacio + ':00';
    }
    
    return fechaConEspacio;
}

// ==================== FUNCIONES UI ====================
function updateVisibility() {
    const metricsSection = document.getElementById('metricsSection');
    const scheduleSection = document.getElementById('scheduleSection');
    
    const esEditor = usuarioActual.rol === 'psicologa' || usuarioActual.rol === 'administrador';
    metricsSection.classList.toggle('hidden', !esEditor);
    scheduleSection.classList.toggle('hidden', !esEditor);
    
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userRoleDisplay = document.getElementById('userRoleDisplay');
    
    if (userNameDisplay) {
        userNameDisplay.textContent = usuarioActual.nombre_completo || usuarioActual.nombre;
    }
    
    if (userRoleDisplay) {
        const rolCapitalizado = usuarioActual.rol.charAt(0).toUpperCase() + usuarioActual.rol.slice(1);
        userRoleDisplay.textContent = `Rol: ${rolCapitalizado}`;
    }
}

function showNotification(msg, tipo = 'info') {
    const notificacionesAnteriores = document.querySelectorAll('.notification');
    notificacionesAnteriores.forEach(n => n.remove());
    
    const div = document.createElement('div');
    div.className = `notification ${tipo}`;
    div.textContent = msg;
    document.body.appendChild(div);
    
    setTimeout(() => {
        if (div.parentNode) {
            div.remove();
        }
    }, 3000);
}

function initMoodContainer() {
    const moodContainer = document.getElementById('moodContainer');
    if (!moodContainer) return;
    
    moodContainer.innerHTML = '';
    moods.forEach(mood => {
        const btn = document.createElement('button');
        btn.className = 'mood-button';
        btn.textContent = mood.emoji;
        btn.title = mood.label;
        btn.onclick = () => registrarAnimo(mood.nivel, mood.label);
        moodContainer.appendChild(btn);
    });
}

function renderCalendar() {
    const calendarGrid = document.getElementById('calendarGrid');
    const currentMonthSpan = document.getElementById('currentMonth');
    
    if (!calendarGrid || !currentMonthSpan) return;
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    currentMonthSpan.textContent = currentDate.toLocaleString('es-ES', { 
        month: 'long', 
        year: 'numeric' 
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    calendarGrid.innerHTML = '';

    // Días vacíos
    for (let i = 0; i < firstDay; i++) {
        const div = document.createElement('div');
        div.className = 'calendar-day empty';
        calendarGrid.appendChild(div);
    }

    // Días del mes
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const div = document.createElement('div');
        div.className = 'calendar-day';
        div.textContent = day;

        if (year === today.getFullYear() && month === today.getMonth() && day === today.getDate()) {
            div.classList.add('today');
        }

        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const eventosDelDia = eventos.filter(e => {
            if (!e.fecha_hora) return false;
            const fechaEvento = e.fecha_hora.split(' ')[0];
            return fechaEvento === dateStr;
        });
        
        if (eventosDelDia.length > 0) {
            div.classList.add('has-event');
            const badge = document.createElement('span');
            badge.className = 'event-badge';
            badge.textContent = eventosDelDia.length;
            badge.style.cssText = `
                position: absolute;
                top: 2px;
                right: 2px;
                background: #e76f51;
                color: white;
                border-radius: 50%;
                width: 18px;
                height: 18px;
                font-size: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
            `;
            div.style.position = 'relative';
            div.appendChild(badge);
        }

        div.onclick = () => {
            const date = new Date(year, month, day);
            const formatted = date.toLocaleDateString('es-ES', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
            if (eventosDelDia.length > 0) {
                const citasDelDia = eventosDelDia.filter(e => e.es_cita);
                const msg = citasDelDia.length > 0 
                    ? `${formatted} - ${citasDelDia.length} cita(s) + ${eventosDelDia.length - citasDelDia.length} evento(s)`
                    : `${formatted} - ${eventosDelDia.length} evento(s)`;
                showNotification(msg, 'info');
            } else {
                showNotification(`Día: ${formatted}`, 'info');
            }
        };

        calendarGrid.appendChild(div);
    }
}

function renderSchedule() {
    const scheduleList = document.getElementById('scheduleList');
    if (!scheduleList) return;
    
    scheduleList.innerHTML = '';
    
    if (eventos.length === 0) {
        scheduleList.innerHTML = '<p style="text-align:center;color:#999;">Sin eventos programados</p>';
        return;
    }

    const eventosOrdenados = [...eventos].sort((a, b) => {
        const fechaA = convertirFechaDeMySQL(a.fecha_hora);
        const fechaB = convertirFechaDeMySQL(b.fecha_hora);
        return fechaA - fechaB;
    });

    eventosOrdenados.forEach(evento => {
        const date = convertirFechaDeMySQL(evento.fecha_hora);
        
        if (!date || isNaN(date.getTime())) {
            console.error('Fecha inválida:', evento.fecha_hora);
            return;
        }
        
        const formatted = date.toLocaleString('es-ES', { 
            weekday: 'short', 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit' 
        });

        const div = document.createElement('div');
        div.className = 'schedule-item';
        
        // Icono especial para citas
        const icono = evento.es_cita ? '📅' : '📝';
        
        div.innerHTML = `
            <div class="schedule-item-content">
                <h3>${icono} ${escapeHtml(evento.titulo)}</h3>
                <p><strong>Fecha:</strong> ${formatted}</p>
                ${evento.descripcion ? `<p><strong>Descripción:</strong> ${escapeHtml(evento.descripcion)}</p>` : ''}
                <span class="badge ${evento.estado}" style="
                    display: inline-block;
                    padding: 4px 10px;
                    border-radius: 12px;
                    font-size: 11px;
                    font-weight: 600;
                    margin-top: 5px;
                    ${evento.estado === 'pendiente' ? 'background: #fff3cd; color: #856404;' : ''}
                    ${evento.estado === 'completado' ? 'background: #d4edda; color: #155724;' : ''}
                    ${evento.estado === 'cancelado' ? 'background: #f8d7da; color: #721c24;' : ''}
                ">${evento.estado || 'pendiente'}</span>
                ${evento.es_cita ? '<span style="margin-left:8px;font-size:11px;color:#666;">(Cita médica)</span>' : ''}
            </div>
            ${!evento.es_cita ? `<button onclick="eliminarEvento(${evento.id})">Eliminar</button>` : ''}
        `;
        scheduleList.appendChild(div);
    });
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// ==================== INICIALIZACIÓN ====================
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 Inicializando Agenda...');
    
    const usuario = sessionStorage.getItem('usuario');
    
    if (!usuario) {
        console.error('❌ Error crítico: No hay usuario en sesión');
        showNotification('No hay sesión activa. Redirigiendo...', 'error');
        setTimeout(() => {
            window.location.href = '../index.html';
        }, 2000);
        return;
    }
    
    try {
        usuarioActual = JSON.parse(usuario);
        console.log('✅ Agenda cargada - Usuario:', usuarioActual.nombre_completo || usuarioActual.nombre);
        console.log('📋 Rol:', usuarioActual.rol);
    } catch (error) {
        console.error('❌ Error al parsear usuario:', error);
        showNotification('Error al cargar sesión', 'error');
        return;
    }
    
    updateVisibility();
    initMoodContainer();
    renderCalendar();
    cargarEventos();
    cargarMetricas();

    const prevMonthBtn = document.getElementById('prevMonth');
    const nextMonthBtn = document.getElementById('nextMonth');
    const addScheduleBtn = document.getElementById('addScheduleBtn');

    if (prevMonthBtn) {
        prevMonthBtn.onclick = () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        };
    }

    if (nextMonthBtn) {
        nextMonthBtn.onclick = () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        };
    }

    if (addScheduleBtn) {
        addScheduleBtn.onclick = agregarEvento;
    }
    
    console.log('✅ Agenda inicializada correctamente');
});

window.eliminarEvento = eliminarEvento;