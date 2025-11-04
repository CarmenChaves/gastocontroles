<?php
/**
 * agenda.php - API de Gestión de Agenda y Estado de Ánimo
 * Ubicación: /milugarseguro/api/agenda.php
 */

// ==================== CONFIGURACIÓN ====================
session_start();

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Conexión a la base de datos
require_once '../config/database.php';

// ==================== FUNCIONES AUXILIARES ====================
function responder($success, $data = null, $mensaje = '') {
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'mensaje' => $mensaje
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

function validarSesion() {
    // Verificar sesión PHP
    if (!isset($_SESSION['usuario_id'])) {
        responder(false, null, 'Sesión no válida. Por favor inicie sesión.');
    }
    return $_SESSION['usuario_id'];
}

function obtenerRolUsuario($conn, $usuario_id) {
    $sql = "SELECT rol FROM usuarios WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $usuario_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $usuario = $result->fetch_assoc();
    return $usuario ? $usuario['rol'] : null;
}

// ==================== OBTENER MÉTODO Y ACCIÓN ====================
$metodo = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$accion = $_GET['accion'] ?? '';

// ==================== RUTAS DE LA API ====================

try {
    switch ($metodo) {
        case 'GET':
            switch ($accion) {
                case 'eventos':
                    obtenerEventos($conn);
                    break;
                
                case 'metricas':
                    obtenerMetricas($conn);
                    break;
                
                case 'registros_animo':
                    obtenerRegistrosAnimo($conn);
                    break;
                
                case 'verificar_sesion':
                    $usuario_id = validarSesion();
                    responder(true, ['usuario_id' => $usuario_id], 'Sesión válida');
                    break;
                
                default:
                    responder(false, null, 'Acción no válida');
            }
            break;

        case 'POST':
            switch ($accion) {
                case 'crear_evento':
                    crearEvento($conn, $input);
                    break;
                
                case 'registrar_animo':
                    registrarAnimo($conn, $input);
                    break;
                
                default:
                    responder(false, null, 'Acción no válida');
            }
            break;

        case 'PUT':
            switch ($accion) {
                case 'actualizar_evento':
                    actualizarEvento($conn, $input);
                    break;
                
                default:
                    responder(false, null, 'Acción no válida');
            }
            break;

        case 'DELETE':
            switch ($accion) {
                case 'eliminar_evento':
                    eliminarEvento($conn, $input);
                    break;
                
                default:
                    responder(false, null, 'Acción no válida');
            }
            break;

        default:
            responder(false, null, 'Método no permitido');
    }
} catch (Exception $e) {
    error_log("Error en agenda.php: " . $e->getMessage());
    responder(false, null, 'Error: ' . $e->getMessage());
}

// ==================== FUNCIONES DE EVENTOS ====================

function obtenerEventos($conn) {
    $usuario_id = validarSesion();
    
    $sql = "SELECT id, titulo, descripcion, fecha_hora, tipo, estado, created_at
            FROM eventos_agenda 
            WHERE usuario_id = ? 
            ORDER BY fecha_hora ASC";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $usuario_id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $eventos = [];
    while ($row = $result->fetch_assoc()) {
        $eventos[] = $row;
    }
    
    responder(true, $eventos, 'Eventos obtenidos correctamente');
}
function crearEvento($conn, $data) {
    $usuario_id = validarSesion();
    
    // Validar título
    if (empty($data['titulo'])) {
        responder(false, null, 'El título es obligatorio');
    }
    
    // Validar fecha_hora
    if (empty($data['fecha_hora'])) {
        responder(false, null, 'La fecha y hora son obligatorias');
    }
    
    // Procesar fecha_hora - Aceptar múltiples formatos
    $fecha_hora = trim($data['fecha_hora']);
    
    // Log para debug (puedes eliminarlo después)
    error_log("Fecha recibida: " . $fecha_hora);
    
    // Convertir T a espacio si existe (por si viene del frontend sin procesar)
    $fecha_hora = str_replace('T', ' ', $fecha_hora);
    
    // Agregar :00 si solo tiene HH:MM
    if (strlen($fecha_hora) == 16 && preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/', $fecha_hora)) {
        $fecha_hora .= ':00';
    }
    
    // Validar formato final (debe ser YYYY-MM-DD HH:MM:SS)
    if (!preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', $fecha_hora)) {
        error_log("Formato inválido después de procesar: " . $fecha_hora);
        responder(false, null, 'Formato de fecha inválido después de procesar');
    }
    
    // Validar que sea una fecha válida
    $fecha_obj = DateTime::createFromFormat('Y-m-d H:i:s', $fecha_hora);
    if (!$fecha_obj || $fecha_obj->format('Y-m-d H:i:s') !== $fecha_hora) {
        error_log("Fecha no válida: " . $fecha_hora);
        responder(false, null, 'La fecha proporcionada no es válida');
    }
    
    // Preparar otros campos
    $titulo = trim($data['titulo']);
    $descripcion = isset($data['descripcion']) ? trim($data['descripcion']) : '';
    $tipo = 'tarea'; // Valor por defecto
    
    if (isset($data['tipo']) && in_array($data['tipo'], ['tarea', 'cita', 'recordatorio'])) {
        $tipo = $data['tipo'];
    }
    
    // Insertar en base de datos
    $sql = "INSERT INTO eventos_agenda (usuario_id, titulo, descripcion, fecha_hora, tipo, estado) 
            VALUES (?, ?, ?, ?, ?, 'pendiente')";
    
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        error_log("Error preparando query: " . $conn->error);
        responder(false, null, 'Error interno del servidor');
    }
    
    $stmt->bind_param('issss', $usuario_id, $titulo, $descripcion, $fecha_hora, $tipo);
    
    if ($stmt->execute()) {
        $evento_id = $conn->insert_id;
        
        // Obtener el evento recién creado
        $sql_get = "SELECT id, titulo, descripcion, fecha_hora, tipo, estado, created_at 
                    FROM eventos_agenda WHERE id = ?";
        $stmt_get = $conn->prepare($sql_get);
        $stmt_get->bind_param('i', $evento_id);
        $stmt_get->execute();
        $result = $stmt_get->get_result();
        $evento = $result->fetch_assoc();
        
        error_log("Evento creado exitosamente ID: " . $evento_id);
        responder(true, $evento, 'Evento creado correctamente');
        
    } else {
        error_log("Error ejecutando INSERT: " . $stmt->error);
        responder(false, null, 'Error al guardar el evento: ' . $stmt->error);
    }
}
function actualizarEvento($conn, $data) {
    $usuario_id = validarSesion();
    
    if (empty($data['id'])) {
        responder(false, null, 'ID del evento es obligatorio');
    }
    
    $sql = "UPDATE eventos_agenda 
            SET titulo = ?, descripcion = ?, fecha_hora = ?, estado = ? 
            WHERE id = ? AND usuario_id = ?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param(
        'ssssii',
        $data['titulo'],
        $data['descripcion'],
        $data['fecha_hora'],
        $data['estado'],
        $data['id'],
        $usuario_id
    );
    
    if ($stmt->execute()) {
        responder(true, null, 'Evento actualizado correctamente');
    } else {
        error_log("Error al actualizar evento: " . $stmt->error);
        responder(false, null, 'Error al actualizar evento');
    }
}

function eliminarEvento($conn, $data) {
    $usuario_id = validarSesion();
    
    if (empty($data['id'])) {
        responder(false, null, 'ID del evento es obligatorio');
    }
    
    $sql = "DELETE FROM eventos_agenda WHERE id = ? AND usuario_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('ii', $data['id'], $usuario_id);
    
    if ($stmt->execute()) {
        responder(true, null, 'Evento eliminado correctamente');
    } else {
        error_log("Error al eliminar evento: " . $stmt->error);
        responder(false, null, 'Error al eliminar evento');
    }
}

// ==================== FUNCIONES DE ÁNIMO ====================

function registrarAnimo($conn, $data) {
    $usuario_id = validarSesion();
    
    if (empty($data['nivel_animo'])) {
        responder(false, null, 'Nivel de ánimo es obligatorio');
    }
    
    $sql = "INSERT INTO registros_animo (usuario_id, nivel_animo, notas, fecha_registro) 
            VALUES (?, ?, ?, NOW())";
    
    $stmt = $conn->prepare($sql);
    $notas = $data['notas'] ?? '';
    
    $stmt->bind_param('iis', $usuario_id, $data['nivel_animo'], $notas);
    
    if ($stmt->execute()) {
        responder(true, ['id' => $conn->insert_id], 'Ánimo registrado correctamente');
    } else {
        error_log("Error al registrar ánimo: " . $stmt->error);
        responder(false, null, 'Error al registrar ánimo');
    }
}

function obtenerRegistrosAnimo($conn) {
    $usuario_id = validarSesion();
    
    $sql = "SELECT nivel_animo, fecha_registro, notas 
            FROM registros_animo 
            WHERE usuario_id = ? 
            ORDER BY fecha_registro DESC 
            LIMIT 30";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $usuario_id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $registros = [];
    while ($row = $result->fetch_assoc()) {
        $registros[] = $row;
    }
    
    responder(true, $registros, 'Registros obtenidos correctamente');
}

// ==================== MÉTRICAS (PARA PSICÓLOGAS/ADMIN) ====================

function obtenerMetricas($conn) {
    $usuario_id = validarSesion();
    
    // Verificar que sea psicóloga o administrador
    $rol = obtenerRolUsuario($conn, $usuario_id);
    
    if (!in_array($rol, ['psicologa', 'administrador'])) {
        responder(false, null, 'No tienes permisos para ver métricas');
    }
    
    // Obtener métricas
    $metricas = [
        'sesiones_completadas' => obtenerSesionesCompletadas($conn, $usuario_id),
        'pacientes_activos' => obtenerPacientesActivos($conn, $usuario_id),
        'tareas_pendientes' => obtenerTareasPendientes($conn, $usuario_id),
        'citas_proximas' => obtenerCitasProximas($conn, $usuario_id)
    ];
    
    responder(true, $metricas, 'Métricas obtenidas correctamente');
}

function obtenerSesionesCompletadas($conn, $psicologa_id) {
    $sql = "SELECT COUNT(*) as total FROM citas 
            WHERE psicologa_id = ? AND estado = 'completada'";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $psicologa_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    return $row ? $row['total'] : 0;
}

function obtenerPacientesActivos($conn, $psicologa_id) {
    $sql = "SELECT COUNT(DISTINCT usuario_id) as total FROM citas 
            WHERE psicologa_id = ? AND estado IN ('pendiente', 'confirmada')";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $psicologa_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    return $row ? $row['total'] : 0;
}

function obtenerTareasPendientes($conn, $usuario_id) {
    $sql = "SELECT COUNT(*) as total FROM eventos_agenda 
            WHERE usuario_id = ? AND estado = 'pendiente' AND tipo = 'tarea'";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $usuario_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    return $row ? $row['total'] : 0;
}

function obtenerCitasProximas($conn, $psicologa_id) {
    $sql = "SELECT COUNT(*) as total FROM citas 
            WHERE psicologa_id = ? 
            AND estado IN ('pendiente', 'confirmada') 
            AND fecha >= CURDATE()";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $psicologa_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $row = $result->fetch_assoc();
    return $row ? $row['total'] : 0;
}
?>