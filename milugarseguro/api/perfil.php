<?php
session_start();
header('Content-Type: application/json');

// Deshabilitar la salida de errores HTML
error_reporting(E_ALL);
ini_set('display_errors', 0);

try {
    // Incluye tu archivo de conexión a la base de datos
    include_once '../config/database.php';

    // Verificar que el usuario esté logueado
    if (!isset($_SESSION['usuario_id'])) {
        echo json_encode(['success' => false, 'message' => 'No autorizado']);
        exit;
    }

    // Verificar que la conexión exista
    if (!isset($conn)) {
        echo json_encode(['success' => false, 'message' => 'Error de conexión a la base de datos']);
        exit;
    }

    $usuario_id = $_SESSION['usuario_id'];

    // ==================== GET: Obtener datos del usuario Y citas pendientes ====================
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        
        // 1️⃣ Consultar datos completos del usuario
        $sql_usuario = "SELECT id, nombre_completo, email, identificacion, telefono, 
                        fecha_nacimiento, rol, grado, grupo, estado
                        FROM usuarios 
                        WHERE id = ?";
        
        $stmt_usuario = $conn->prepare($sql_usuario);
        
        if (!$stmt_usuario) {
            throw new Exception("Error en la preparación de la consulta de usuario: " . $conn->error);
        }
        
        $stmt_usuario->bind_param("i", $usuario_id);
        $stmt_usuario->execute();
        $resultado_usuario = $stmt_usuario->get_result();
        
        if ($resultado_usuario->num_rows === 0) {
            echo json_encode(['success' => false, 'message' => 'Usuario no encontrado']);
            exit;
        }
        
        $usuario = $resultado_usuario->fetch_assoc();
        $stmt_usuario->close();
        
        // 2️⃣ Consultar citas pendientes con fecha y hora
        $sql_citas = "SELECT id, fecha, hora, motivo, estado 
                FROM citas 
                WHERE usuario_id = ? AND estado = 'pendiente' 
                ORDER BY fecha ASC, hora ASC";
        
        $stmt_citas = $conn->prepare($sql_citas);
        
        if (!$stmt_citas) {
            throw new Exception("Error en la preparación de la consulta de citas: " . $conn->error);
        }
        
        $stmt_citas->bind_param("i", $usuario_id);
        $stmt_citas->execute();
        $resultado_citas = $stmt_citas->get_result();
        
        $citas = [];
        while ($fila = $resultado_citas->fetch_assoc()) {
            $citas[] = [
                'id' => $fila['id'],
                'fecha' => $fila['fecha'],
                'hora' => $fila['hora'],
                'motivo' => $fila['motivo'],
                'estado' => $fila['estado']
            ];
        }
        
        $stmt_citas->close();

        // 3️⃣ Responder con TODO
        echo json_encode([
            'success' => true,
            'usuario' => $usuario,
            'tiene_citas' => count($citas) > 0,
            'cantidad' => count($citas),
            'citas' => $citas
        ]);
    }

    // ==================== POST: Actualizar perfil ====================
    elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        
        // Obtener datos JSON
        $input = file_get_contents('php://input');
        $datos = json_decode($input, true);

        if (!$datos) {
            echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
            exit;
        }
        
        // Validar campos requeridos
        if (empty($datos['nombre_completo'])) {
            echo json_encode(['success' => false, 'message' => 'El nombre es obligatorio']);
            exit;
        }

        // Preparar actualización
        $sql = "UPDATE usuarios SET 
                nombre_completo = ?,
                telefono = ?,
                fecha_nacimiento = ?";
        
        $params = [
            $datos['nombre_completo'],
            $datos['telefono'] ?? null,
            $datos['fecha_nacimiento'] ?? null
        ];
        $tipos = "sss";

        // Si es estudiante, actualizar grado y grupo
        if (isset($datos['grado']) && isset($datos['grupo'])) {
            $sql .= ", grado = ?, grupo = ?";
            $params[] = $datos['grado'];
            $params[] = $datos['grupo'];
            $tipos .= "ss";
        }

        $sql .= " WHERE id = ?";
        $params[] = $usuario_id;
        $tipos .= "i";

        // Ejecutar actualización
        $stmt = $conn->prepare($sql);
        
        if (!$stmt) {
            throw new Exception("Error preparando consulta: " . $conn->error);
        }

        $stmt->bind_param($tipos, ...$params);
        
        if ($stmt->execute()) {
            echo json_encode([
                'success' => true,
                'message' => 'Perfil actualizado exitosamente'
            ]);
        } else {
            throw new Exception("Error al actualizar: " . $stmt->error);
        }

        $stmt->close();
    }

    // ==================== Método no permitido ====================
    else {
        echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    }

} catch (Exception $e) {
    // Retornar error en formato JSON
    echo json_encode([
        'success' => false, 
        'message' => 'Error: ' . $e->getMessage()
    ]);
}
?>