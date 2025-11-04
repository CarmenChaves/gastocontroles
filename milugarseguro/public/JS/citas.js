// URL del endpoint de la API

const API_URL = '/milugarseguro/api/citas.php';
// Variable para evitar envíos múltiples
let enviando = false;

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("formCita");
    
    if (!form) {
        console.error('No se encontró el formulario con id "formCita"');
        return;
    }
    
    // Establecer fecha mínima como hoy
    const fechaInput = document.getElementById("fecha");
    const hoy = new Date().toISOString().split('T')[0];
    fechaInput.setAttribute('min', hoy);

    // IMPORTANTE: Remover listeners anteriores si existen
    const nuevoForm = form.cloneNode(true);
    form.parentNode.replaceChild(nuevoForm, form);
    
    // Agregar el listener al nuevo form
    nuevoForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        event.stopPropagation();

        // Evitar envíos múltiples
        if (enviando) {
            console.log('Ya hay una solicitud en proceso...');
            return;
        }

        // Obtener valores del formulario
        const nombre = document.getElementById("nombre").value.trim();
        const identificacion = document.getElementById("identificacion").value.trim();
        const fecha = document.getElementById("fecha").value;
        const hora = document.getElementById("hora").value;
        const tipoConsulta = document.getElementById("tipoConsulta").value;

        // Validación básica
        if (!nombre || !identificacion || !fecha || !hora || !tipoConsulta) {
            alert("❌ Por favor completa todos los campos antes de continuar.");
            return;
        }

        // Validar que la fecha no sea en el pasado
        if (fecha < hoy) {
            alert("❌ No puedes agendar citas en fechas pasadas.");
            return;
        }

        // Preparar datos para enviar a la API
        // CAMBIO IMPORTANTE: Enviar identificacion en lugar de usuario_id
        const citaData = {
            identificacion: identificacion,  // Ahora enviamos la identificación
            fecha: fecha,
            hora: hora,
            motivo: `Consulta ${tipoConsulta} - Paciente: ${nombre}`
        };

        try {
            // Marcar que estamos enviando
            enviando = true;

            // Deshabilitar el botón para evitar doble envío
            const submitBtn = nuevoForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Agendando...';

            // Mostrar datos que se van a enviar (debug)
            console.log('=== INICIANDO ENVÍO DE CITA ===');
            console.log('Datos a enviar:', citaData);

            // Enviar solicitud POST a la API
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(citaData)
            });

            console.log('Status de respuesta:', response.status);
            
            const result = await response.json();
            console.log('Respuesta del servidor:', result);

            if (result.success) {
                // Éxito
                console.log('✅ CITA AGENDADA EXITOSAMENTE');
                
                alert(`✅ ¡Cita agendada con éxito!
                
📅 Fecha: ${formatearFecha(fecha)}
⏰ Hora: ${formatearHora(hora)}
👤 Paciente: ${nombre}
📋 Tipo: ${obtenerNombreConsulta(tipoConsulta)}
🆔 ID de cita: #${result.cita_id}
👥 Usuario ID: ${result.usuario_id}

La cita ha sido registrada en el sistema.`);

                // Limpiar formulario
                nuevoForm.reset();
                
            } else {
                // Error del servidor
                console.error('❌ Error del servidor:', result.error);
                alert(`❌ Error al agendar la cita: ${result.error}`);
            }

        } catch (error) {
            // Error de conexión
            console.error('❌ Error de conexión:', error);
            alert('❌ Error de conexión con el servidor. Por favor verifica que XAMPP esté corriendo y que la ruta de la API sea correcta.');
        } finally {
            // Rehabilitar el botón y permitir nuevos envíos
            enviando = false;
            const submitBtn = nuevoForm.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Agendar Cita';
            }
            console.log('=== FIN DEL PROCESO ===');
        }
    });
    
    console.log('✅ Formulario inicializado correctamente');
});

// Función para formatear fecha (YYYY-MM-DD -> DD/MM/YYYY)
function formatearFecha(fecha) {
    const [year, month, day] = fecha.split('-');
    return `${day}/${month}/${year}`;
}

// Función para formatear hora (HH:MM:SS -> HH:MM AM/PM)
function formatearHora(hora) {
    const [hours, minutes] = hora.split(':');
    const h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${minutes} ${ampm}`;
}

// Función para obtener el nombre completo del tipo de consulta
function obtenerNombreConsulta(tipo) {
    const tipos = {
        'psicologica': 'Consulta psicológica',
        'seguimiento': 'Seguimiento',
        'evaluacion': 'Evaluación inicial',
        'urgencia': 'Urgencia'
    };
    return tipos[tipo] || tipo;
}