<?php
/**
 * api/citas.php - Endpoint de Gestión de Citas
 * Ubicación: C:\xampp\htdocs\milugarseguro\api\citas.php
 */

// 👇👇👇 NUEVO: Iniciar sesión y verificar autenticación
session_start();
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=UTF-8');

// Manejar preflight OPTIONS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Verificar que el usuario esté autenticado
if (!isset($_SESSION['usuario_id'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'mensaje' => 'Sesión no válida. Por favor inicie sesión.'
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Datos del usuario autenticado
$usuario_autenticado_id = $_SESSION['usuario_id'];
$usuario_autenticado_rol = $_SESSION['usuario_rol'] ?? 'paciente';

// ⭐ CORREGIDO: Usar ruta relativa correcta
require_once __DIR__ . '/../config/database.php';

// ===================================================================
// FUNCIÓN: Obtener Citas
// ===================================================================
// ===================================================================
// FUNCIÓN: Obtener Citas (SEGURA)
// ===================================================================
function obtenerCitas($usuario_autenticado_id, $usuario_autenticado_rol) {
    $pdo = getConnection();
    
    if (!$pdo) {
        return ['success' => false, 'error' => 'Error de conexión'];
    }
    
    try {
        // Obtener parámetros de filtro
        $usuario_id = isset($_GET['usuario_id']) ? $_GET['usuario_id'] : null;
        $psicologa_id = isset($_GET['psicologa_id']) ? $_GET['psicologa_id'] : null;
        $estado = isset($_GET['estado']) ? $_GET['estado'] : null;
        $fecha = isset($_GET['fecha']) ? $_GET['fecha'] : null;
        
        // 🔒 REGLA DE SEGURIDAD:
        // - Pacientes solo pueden ver SUS citas
        // - Psicólogas/Admin pueden ver citas de otros
        $es_editor = in_array($usuario_autenticado_rol, ['psicologa', 'administrador']);
        
        if (!$es_editor) {
            // Forzar que el paciente solo vea sus propias citas
            $usuario_id = $usuario_autenticado_id;
        } else {
            // Editores: si no se especifica usuario_id, mostrar todas
            // (o puedes forzar un filtro por defecto si lo prefieres)
        }
        
        // Construir consulta SQL
        $sql = "SELECT 
                    c.id,
                    c.fecha,
                    c.hora,
                    c.motivo,
                    c.estado,
                    c.notas,
                    u.nombre_completo as paciente_nombre,
                    u.email as paciente_email,
                    u.identificacion as paciente_identificacion,
                    p.nombre_completo as psicologa_nombre
                FROM citas c
                INNER JOIN usuarios u ON c.usuario_id = u.id
                LEFT JOIN usuarios p ON c.psicologa_id = p.id
                WHERE 1=1";
        
        $params = [];
        
        // Agregar filtro de usuario (ahora seguro)
        if ($usuario_id) {
            $sql .= " AND c.usuario_id = ?";
            $params[] = $usuario_id;
        }
        
        // Psicólogas solo ven sus propias citas (a menos que sean admin)
        if ($usuario_autenticado_rol === 'psicologa') {
            $sql .= " AND (c.psicologa_id = ? OR c.psicologa_id IS NULL)";
            $params[] = $usuario_autenticado_id;
        }
        
        if ($psicologa_id && $es_editor) {
            $sql .= " AND c.psicologa_id = ?";
            $params[] = $psicologa_id;
        }
        
        if ($estado) {
            $sql .= " AND c.estado = ?";
            $params[] = $estado;
        }
        
        if ($fecha) {
            $sql .= " AND c.fecha = ?";
            $params[] = $fecha;
        }
        
        $sql .= " ORDER BY c.fecha DESC, c.hora DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        
        $citas = $stmt->fetchAll();
        
        return [
            'success' => true,
            'citas' => $citas,
            'total' => count($citas)
        ];
        
    } catch (PDOException $e) {
        error_log("Error al obtener citas: " . $e->getMessage());
        return ['success' => false, 'error' => 'Error al obtener citas'];
    }
}

// ===================================================================
// FUNCIÓN: Crear Nueva Cita (CON BÚSQUEDA POR IDENTIFICACIÓN)
// ===================================================================
function crearCita($data) {
    $pdo = getConnection();
    
    if (!$pdo) {
        return ['success' => false, 'error' => 'Error de conexión a la base de datos'];
    }
    
    // Validar campos requeridos
    if (empty($data->identificacion) || empty($data->fecha) || empty($data->hora)) {
        return ['success' => false, 'error' => 'Datos incompletos (identificacion, fecha y hora son requeridos)'];
    }
    
    try {
        // BUSCAR usuario por IDENTIFICACIÓN
        $stmt = $pdo->prepare("SELECT id, nombre_completo FROM usuarios WHERE identificacion = ?");
        $stmt->execute([$data->identificacion]);
        $usuario = $stmt->fetch();
        
        if (!$usuario) {
            return [
                'success' => false, 
                'error' => 'Usuario no encontrado con identificación: ' . $data->identificacion . '. Debe estar registrado en el sistema.'
            ];
        }
        
        $usuario_id = $usuario['id'];
        
        // Verificar conflicto de horario
        $stmt = $pdo->prepare(
            "SELECT id FROM citas 
             WHERE fecha = ? AND hora = ? 
             AND estado NOT IN ('cancelada', 'completada')"
        );
        $stmt->execute([$data->fecha, $data->hora]);
        
        if ($stmt->fetch()) {
            return [
                'success' => false,
                'error' => 'Ya existe una cita en ese horario. Por favor, selecciona otra hora.'
            ];
        }
        
        // Insertar nueva cita
        $sql = "INSERT INTO citas 
                (usuario_id, psicologa_id, fecha, hora, motivo, estado) 
                VALUES (?, ?, ?, ?, ?, 'pendiente')";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $usuario_id,
            isset($data->psicologa_id) ? $data->psicologa_id : null,
            $data->fecha,
            $data->hora,
            isset($data->motivo) ? $data->motivo : null
        ]);
        
        $citaId = $pdo->lastInsertId();
        
        // Registrar en log
        error_log("✅ Cita creada: ID=$citaId, Usuario=$usuario_id, Fecha={$data->fecha} {$data->hora}");
        
        return [
            'success' => true,
            'message' => 'Cita creada exitosamente',
            'cita_id' => $citaId,
            'usuario_id' => $usuario_id,
            'paciente_nombre' => $usuario['nombre_completo']
        ];
        
    } catch (PDOException $e) {
        error_log("❌ Error al crear cita: " . $e->getMessage());
        return ['success' => false, 'error' => 'Error al crear cita: ' . $e->getMessage()];
    }
}

// ===================================================================
// FUNCIÓN: Actualizar Cita
// ===================================================================
function actualizarCita($data) {
    $pdo = getConnection();
    
    if (!$pdo) {
        return ['success' => false, 'error' => 'Error de conexión'];
    }
    
    if (empty($data->id)) {
        return ['success' => false, 'error' => 'ID de cita requerido'];
    }
    
    try {
        // Verificar que existe
        $stmt = $pdo->prepare("SELECT id FROM citas WHERE id = ?");
        $stmt->execute([$data->id]);
        if (!$stmt->fetch()) {
            return ['success' => false, 'error' => 'Cita no encontrada'];
        }
        
        // Construir UPDATE dinámico
        $camposActualizar = [];
        $params = [];
        
        if (isset($data->psicologa_id)) {
            $camposActualizar[] = "psicologa_id = ?";
            $params[] = $data->psicologa_id;
        }
        
        if (isset($data->fecha)) {
            $camposActualizar[] = "fecha = ?";
            $params[] = $data->fecha;
        }
        
        if (isset($data->hora)) {
            $camposActualizar[] = "hora = ?";
            $params[] = $data->hora;
        }
        
        if (isset($data->motivo)) {
            $camposActualizar[] = "motivo = ?";
            $params[] = $data->motivo;
        }
        
        if (isset($data->estado)) {
            $camposActualizar[] = "estado = ?";
            $params[] = $data->estado;
        }
        
        if (isset($data->notas)) {
            $camposActualizar[] = "notas = ?";
            $params[] = $data->notas;
        }
        
        if (empty($camposActualizar)) {
            return ['success' => false, 'error' => 'No hay datos para actualizar'];
        }
        
        $params[] = $data->id;
        
        $sql = "UPDATE citas SET " . implode(", ", $camposActualizar) . " WHERE id = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        
        return [
            'success' => true,
            'message' => 'Cita actualizada exitosamente'
        ];
        
    } catch (PDOException $e) {
        error_log("Error al actualizar cita: " . $e->getMessage());
        return ['success' => false, 'error' => 'Error al actualizar cita: ' . $e->getMessage()];
    }
}

// ===================================================================
// FUNCIÓN: Eliminar Cita
// ===================================================================
function eliminarCita($id) {
    $pdo = getConnection();
    
    if (!$pdo) {
        return ['success' => false, 'error' => 'Error de conexión'];
    }
    
    if (empty($id)) {
        return ['success' => false, 'error' => 'ID de cita requerido'];
    }
    
    try {
        $stmt = $pdo->prepare("SELECT id FROM citas WHERE id = ?");
        $stmt->execute([$id]);
        if (!$stmt->fetch()) {
            return ['success' => false, 'error' => 'Cita no encontrada'];
        }
        
        $stmt = $pdo->prepare("DELETE FROM citas WHERE id = ?");
        $stmt->execute([$id]);
        
        return [
            'success' => true,
            'message' => 'Cita eliminada exitosamente'
        ];
        
    } catch (PDOException $e) {
        error_log("Error al eliminar cita: " . $e->getMessage());
        return ['success' => false, 'error' => 'Error al eliminar cita: ' . $e->getMessage()];
    }
}

// ===================================================================
// PROCESAMIENTO DE LA SOLICITUD
// ===================================================================

$method = $_SERVER['REQUEST_METHOD'];
$response = [];

try {
    switch ($method) {
        case 'GET':
            $response = obtenerCitas($usuario_autenticado_id, $usuario_autenticado_rol);
            break;
            
        case 'POST':
            $rawData = file_get_contents('php://input');
            $data = json_decode($rawData);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                http_response_code(400);
                $response = ['success' => false, 'error' => 'JSON inválido: ' . json_last_error_msg()];
            } else {
                $response = crearCita($data);
            }
            break;
            
        case 'PUT':
            $rawData = file_get_contents('php://input');
            $data = json_decode($rawData);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                http_response_code(400);
                $response = ['success' => false, 'error' => 'JSON inválido'];
            } else {
                $response = actualizarCita($data);
            }
            break;
            
        case 'DELETE':
            $id = isset($_GET['id']) ? $_GET['id'] : null;
            $response = eliminarCita($id);
            break;
            
        default:
            http_response_code(405);
            $response = ['success' => false, 'error' => 'Método no permitido'];
            break;
    }
} catch (Exception $e) {
    error_log("Error general en citas.php: " . $e->getMessage());
    http_response_code(500);
    $response = ['success' => false, 'error' => 'Error interno del servidor'];
}

http_response_code($response['success'] ? 200 : 400);
echo json_encode($response, JSON_UNESCAPED_UNICODE);
?>