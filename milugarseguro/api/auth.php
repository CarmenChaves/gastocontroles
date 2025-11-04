<?php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: ' . ($_SERVER['HTTP_ORIGIN'] ?? '*'));
header('Access-Control-Allow-Credentials: true');

// Acción: verificar si hay una sesión activa
if (isset($_GET['accion']) && $_GET['accion'] === 'verificar_sesion') {
    if (isset($_SESSION['usuario_id'])) {
        // Devolver datos del usuario desde la sesión
        echo json_encode([
            'success' => true,
            'usuario' => [
                'id' => $_SESSION['usuario_id'],
                'nombre' => $_SESSION['nombre'] ?? '',
                'nombre_completo' => $_SESSION['nombre_completo'] ?? '',
                'rol' => $_SESSION['rol'] ?? 'paciente'
            ]
        ]);
    } else {
        echo json_encode(['success' => false, 'mensaje' => 'No autenticado']);
    }
    exit;
}

// Acción: cerrar sesión (opcional, para logout desde frontend)
if (isset($_GET['accion']) && $_GET['accion'] === 'logout') {
    session_destroy();
    echo json_encode(['success' => true, 'mensaje' => 'Sesión cerrada']);
    exit;
}

// Si llega aquí, no se reconoce la acción
http_response_code(400);
echo json_encode(['success' => false, 'mensaje' => 'Acción no válida']);
?>