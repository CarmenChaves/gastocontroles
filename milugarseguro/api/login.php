<?php
/**
 * login.php - Sistema de Autenticación
 * Ubicación: C:\xampp\htdocs\milugarseguro\api\login.php
 * 
 * IMPORTANTE: Este archivo usa tu database.php existente
 */

// Iniciar sesión PHP
session_start();

// Headers CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=UTF-8');

// Manejar preflight OPTIONS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Incluir tu archivo de base de datos existente
require_once '../config/database.php';

// ==================== FUNCIONES ====================

/**
 * Función de login
 */
function login($data, $conn) {
    // Validar que todos los campos vengan llenos
    if (empty($data->email) || empty($data->identificacion) || 
        empty($data->password) || empty($data->rol)) {
        return [
            'success' => false, 
            'error' => 'Por favor complete todos los campos'
        ];
    }
    
    try {
        // Buscar usuario en la base de datos usando tu función obtenerUno()
        $usuario = obtenerUno(
            $conn,
            "SELECT id, nombre_completo, email, identificacion, password, rol, estado 
             FROM usuarios 
             WHERE email = ? AND identificacion = ? AND rol = ?",
            'sss',
            [$data->email, $data->identificacion, $data->rol]
        );
        
        // Verificar si el usuario existe
        if (!$usuario) {
            return [
                'success' => false, 
                'error' => 'Credenciales incorrectas. Verifique su email, identificación y rol.'
            ];
        }
        
        // Verificar que la cuenta esté activa
        if ($usuario['estado'] !== 'activo') {
            return [
                'success' => false, 
                'error' => 'Su cuenta está inactiva. Contacte al administrador.'
            ];
        }
        
        // Verificar la contraseña
        if (!password_verify($data->password, $usuario['password'])) {
            return [
                'success' => false, 
                'error' => 'Contraseña incorrecta.'
            ];
        }
        
        // ✅ LOGIN EXITOSO - Guardar datos en sesión PHP
        $_SESSION['usuario_id'] = $usuario['id'];
        $_SESSION['usuario_email'] = $usuario['email'];
        $_SESSION['usuario_rol'] = $usuario['rol'];
        $_SESSION['usuario_nombre'] = $usuario['nombre_completo'];
        
        // Actualizar último acceso (opcional pero recomendado)
        try {
            ejecutarQuery(
                $conn,
                "UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?",
                'i',
                [$usuario['id']]
            );
        } catch (Exception $e) {
            // No es crítico si falla la actualización de último acceso
            error_log("Advertencia: No se pudo actualizar ultimo_acceso: " . $e->getMessage());
        }
        
        // Retornar datos del usuario (sin contraseña)
        return [
            'success' => true,
            'message' => '¡Inicio de sesión exitoso!',
            'user' => [
                'id' => $usuario['id'],
                'nombre_completo' => $usuario['nombre_completo'],
                'nombre' => explode(' ', $usuario['nombre_completo'])[0], // Primer nombre
                'email' => $usuario['email'],
                'identificacion' => $usuario['identificacion'],
                'rol' => $usuario['rol']
            ]
        ];
        
    } catch (Exception $e) {
        error_log("Error en login: " . $e->getMessage());
        return [
            'success' => false, 
            'error' => 'Error en el servidor. Por favor intente nuevamente.'
        ];
    }
}

/**
 * Función de logout
 */
function logout() {
    session_unset();
    session_destroy();
    return [
        'success' => true, 
        'message' => 'Sesión cerrada correctamente'
    ];
}

/**
 * Verificar si hay sesión activa
 */
function verificarSesion() {
    if (isset($_SESSION['usuario_id'])) {
        return [
            'success' => true,
            'authenticated' => true,
            'user' => [
                'id' => $_SESSION['usuario_id'],
                'email' => $_SESSION['usuario_email'],
                'rol' => $_SESSION['usuario_rol'],
                'nombre' => $_SESSION['usuario_nombre']
            ]
        ];
    }
    
    return [
        'success' => false, 
        'authenticated' => false
    ];
}

// ==================== PROCESAR SOLICITUD ====================

// Manejar solicitudes GET (verificar sesión)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $action = $_GET['action'] ?? '';
    
    if ($action === 'verify') {
        echo json_encode(verificarSesion(), JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'error' => 'Acción no válida'
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Solo permitir POST para login/logout
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false, 
        'error' => 'Método no permitido'
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Leer datos JSON del cuerpo de la solicitud
$rawData = file_get_contents('php://input');
$data = json_decode($rawData);

// Verificar que el JSON sea válido
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'error' => 'Datos JSON inválidos'
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Verificar que venga la acción
if (!isset($data->action)) {
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'error' => 'Acción no especificada'
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Procesar según la acción
$response = [];

switch ($data->action) {
    case 'login':
        $response = login($data, $conn);
        break;
    
    case 'logout':
        $response = logout();
        break;
    
    default:
        http_response_code(400);
        $response = [
            'success' => false, 
            'error' => 'Acción no válida: ' . $data->action
        ];
        break;
}

// Establecer código HTTP apropiado
http_response_code($response['success'] ? 200 : 400);

// Enviar respuesta JSON
echo json_encode($response, JSON_UNESCAPED_UNICODE);

// Cerrar conexión (opcional, PHP lo hace automáticamente)
// cerrarConexion($conn);
?>