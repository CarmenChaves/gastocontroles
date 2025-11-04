<?php
/**
 * registro.php - Autenticación Registro
 * Ubicación: /api/registro.php
 */
// Iniciar sesión
session_start();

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
// ========================
// REGISTRO
// ========================
function registrar($data) {
    $pdo = getConnection();
    if (!$pdo) return ['success' => false, 'error' => 'Error de conexión'];
    
    // Validar campos
    if (empty($data->nombre_completo) || empty($data->email) || 
        empty($data->identificacion) || empty($data->password) || empty($data->rol)) {
        return ['success' => false, 'error' => 'Todos los campos son requeridos'];
    }
    
    // Validar email
    if (!filter_var($data->email, FILTER_VALIDATE_EMAIL)) {
        return ['success' => false, 'error' => 'Email inválido'];
    }
    
    // Validar contraseña
    if (strlen($data->password) < 6) {
        return ['success' => false, 'error' => 'Contraseña mínimo 6 caracteres'];
    }
    
    // Validar rol
    $rolesValidos = ['estudiante', 'docente', 'psicologa', 'administrador', 'paciente'];
    if (!in_array($data->rol, $rolesValidos)) {
        return ['success' => false, 'error' => 'Rol no válido'];
    }
    
    try {
        // Verificar email existente
        $stmt = $pdo->prepare("SELECT id FROM usuarios WHERE email = ?");
        $stmt->execute([$data->email]);
        if ($stmt->fetch()) {
            return ['success' => false, 'error' => 'Email ya registrado'];
        }
        
        // Verificar identificación existente
        $stmt = $pdo->prepare("SELECT id FROM usuarios WHERE identificacion = ?");
        $stmt->execute([$data->identificacion]);
        if ($stmt->fetch()) {
            return ['success' => false, 'error' => 'Identificación ya registrada'];
        }
        
        // Hashear contraseña
        $passwordHash = password_hash($data->password, PASSWORD_DEFAULT);
        
        // Insertar usuario
        $sql = "INSERT INTO usuarios (nombre_completo, email, identificacion, password, rol) 
                VALUES (?, ?, ?, ?, ?)";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $data->nombre_completo,
            $data->email,
            $data->identificacion,
            $passwordHash,
            $data->rol
        ]);
        
        $userId = $pdo->lastInsertId();
        
        return [
            'success' => true,
            'message' => 'Usuario registrado exitosamente',
            'user' => [
                'id' => $userId,
                'nombre_completo' => $data->nombre_completo,
                'email' => $data->email,
                'rol' => $data->rol
            ]
        ];
        
    } catch (PDOException $e) {
        error_log("Error registro: " . $e->getMessage());
        return ['success' => false, 'error' => 'Error al registrar'];
    }
}

// ========================
// PROCESAR SOLICITUD
// ========================
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Método no permitido']);
    exit();
}

$rawData = file_get_contents('php://input');
$data = json_decode($rawData);

if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'JSON inválido']);
    exit();
}

if (!isset($data->action) || $data->action !== 'register') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Acción no válida']);
    exit();
}

$response = registrar($data);

http_response_code($response['success'] ? 200 : 400);
echo json_encode($response, JSON_UNESCAPED_UNICODE);
?>