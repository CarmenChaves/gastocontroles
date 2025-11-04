<?php
/**
 * database.php - Configuración de Base de Datos
 * Ubicación: C:\xampp\htdocs\milugarseguro\config\database.php
 * 
 * Sistema híbrido compatible con MySQLi y PDO
 */

// ==================== CONFIGURACIÓN ====================
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'milugarseguro');
define('DB_CHARSET', 'utf8mb4');

// Configurar zona horaria
date_default_timezone_set('America/Bogota');

// ==================== CONEXIÓN MySQLi (Principal) ====================
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Verificar conexión
if ($conn->connect_error) {
    error_log("Error de conexión MySQLi: " . $conn->connect_error);
    http_response_code(500);
    die(json_encode([
        'success' => false,
        'mensaje' => 'Error de conexión a la base de datos'
    ], JSON_UNESCAPED_UNICODE));
}

// Configurar charset UTF-8
$conn->set_charset(DB_CHARSET);

// ==================== CONEXIÓN PDO (Alternativa para db.php) ====================
/**
 * Función para obtener conexión PDO
 * Usada por citas.php y otros archivos que necesiten PDO
 */
function getConnection() {
    $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
    
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    
    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        return $pdo;
    } catch (PDOException $e) {
        error_log("Error de conexión PDO: " . $e->getMessage());
        return null;
    }
}

// ==================== FUNCIONES AUXILIARES MySQLi ====================

/**
 * Ejecutar query de forma segura
 * @param mysqli $conn Conexión a la base de datos
 * @param string $sql Query SQL
 * @param string $tipos Tipos de parámetros (i=integer, s=string, d=double, b=blob)
 * @param array $params Parámetros para bind
 * @return mysqli_stmt Statement ejecutado
 */
function ejecutarQuery($conn, $sql, $tipos = '', $params = []) {
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        error_log("Error preparando query: " . $conn->error);
        throw new Exception("Error en la consulta");
    }
    
    if ($tipos && !empty($params)) {
        $stmt->bind_param($tipos, ...$params);
    }
    
    if (!$stmt->execute()) {
        error_log("Error ejecutando query: " . $stmt->error);
        throw new Exception("Error ejecutando consulta");
    }
    
    return $stmt;
}

/**
 * Obtener un solo registro
 * @param mysqli $conn Conexión
 * @param string $sql Query SQL
 * @param string $tipos Tipos de parámetros
 * @param array $params Parámetros
 * @return array|null Registro encontrado o null
 */
function obtenerUno($conn, $sql, $tipos = '', $params = []) {
    try {
        $stmt = ejecutarQuery($conn, $sql, $tipos, $params);
        $result = $stmt->get_result();
        return $result->fetch_assoc();
    } catch (Exception $e) {
        error_log("Error en obtenerUno: " . $e->getMessage());
        return null;
    }
}

/**
 * Obtener múltiples registros
 * @param mysqli $conn Conexión
 * @param string $sql Query SQL
 * @param string $tipos Tipos de parámetros
 * @param array $params Parámetros
 * @return array Array de registros
 */
function obtenerTodos($conn, $sql, $tipos = '', $params = []) {
    try {
        $stmt = ejecutarQuery($conn, $sql, $tipos, $params);
        $result = $stmt->get_result();
        $datos = [];
        
        while ($row = $result->fetch_assoc()) {
            $datos[] = $row;
        }
        
        return $datos;
    } catch (Exception $e) {
        error_log("Error en obtenerTodos: " . $e->getMessage());
        return [];
    }
}

/**
 * Insertar registro y obtener ID
 * @param mysqli $conn Conexión
 * @param string $sql Query SQL INSERT
 * @param string $tipos Tipos de parámetros
 * @param array $params Parámetros
 * @return int|false ID insertado o false si falla
 */
function insertarYObtenerID($conn, $sql, $tipos = '', $params = []) {
    try {
        $stmt = ejecutarQuery($conn, $sql, $tipos, $params);
        return $conn->insert_id;
    } catch (Exception $e) {
        error_log("Error en insertarYObtenerID: " . $e->getMessage());
        return false;
    }
}

/**
 * Contar registros
 * @param mysqli $conn Conexión
 * @param string $tabla Nombre de la tabla
 * @param string $condicion Condición WHERE (opcional)
 * @param string $tipos Tipos de parámetros
 * @param array $params Parámetros
 * @return int Cantidad de registros
 */
function contarRegistros($conn, $tabla, $condicion = '', $tipos = '', $params = []) {
    $sql = "SELECT COUNT(*) as total FROM $tabla";
    
    if ($condicion) {
        $sql .= " WHERE $condicion";
    }
    
    $resultado = obtenerUno($conn, $sql, $tipos, $params);
    return $resultado ? (int)$resultado['total'] : 0;
}

/**
 * Verificar si existe un registro
 * @param mysqli $conn Conexión
 * @param string $tabla Nombre de la tabla
 * @param string $condicion Condición WHERE
 * @param string $tipos Tipos de parámetros
 * @param array $params Parámetros
 * @return bool True si existe, false si no
 */
function existeRegistro($conn, $tabla, $condicion, $tipos = '', $params = []) {
    $sql = "SELECT EXISTS(SELECT 1 FROM $tabla WHERE $condicion) as existe";
    $resultado = obtenerUno($conn, $sql, $tipos, $params);
    return $resultado && $resultado['existe'] == 1;
}

/**
 * Sanitizar entrada de texto
 * @param mysqli $conn Conexión
 * @param string $texto Texto a sanitizar
 * @return string Texto sanitizado
 */
function sanitizar($conn, $texto) {
    return $conn->real_escape_string(trim($texto));
}

/**
 * Cerrar conexión MySQLi
 * @param mysqli $conn Conexión a cerrar
 */
function cerrarConexion($conn) {
    if ($conn && $conn instanceof mysqli) {
        $conn->close();
    }
}

// ==================== FUNCIONES DE VALIDACIÓN ====================

/**
 * Validar email
 * @param string $email Email a validar
 * @return bool True si es válido
 */
function validarEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * Validar fecha en formato Y-m-d
 * @param string $fecha Fecha a validar
 * @return bool True si es válida
 */
function validarFecha($fecha) {
    $d = DateTime::createFromFormat('Y-m-d', $fecha);
    return $d && $d->format('Y-m-d') === $fecha;
}

/**
 * Validar fecha y hora en formato Y-m-d H:i:s
 * @param string $fechaHora Fecha y hora a validar
 * @return bool True si es válida
 */
function validarFechaHora($fechaHora) {
    $d = DateTime::createFromFormat('Y-m-d H:i:s', $fechaHora);
    return $d && $d->format('Y-m-d H:i:s') === $fechaHora;
}

// ==================== FUNCIONES DE RESPUESTA JSON ====================

/**
 * Enviar respuesta JSON exitosa
 * @param mixed $data Datos a enviar
 * @param string $mensaje Mensaje opcional
 */
function respuestaExito($data = null, $mensaje = '') {
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'data' => $data,
        'mensaje' => $mensaje
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

/**
 * Enviar respuesta JSON de error
 * @param string $mensaje Mensaje de error
 * @param int $codigo Código HTTP (default 400)
 */
function respuestaError($mensaje, $codigo = 400) {
    http_response_code($codigo);
    echo json_encode([
        'success' => false,
        'error' => $mensaje
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// ==================== LOGGING ====================

/**
 * Registrar actividad en log
 * @param string $tipo Tipo de log (INFO, ERROR, WARNING)
 * @param string $mensaje Mensaje del log
 * @param array $contexto Contexto adicional
 */
function registrarLog($tipo, $mensaje, $contexto = []) {
    $fecha = date('Y-m-d H:i:s');
    $logMensaje = "[$fecha] [$tipo] $mensaje";
    
    if (!empty($contexto)) {
        $logMensaje .= ' | Contexto: ' . json_encode($contexto, JSON_UNESCAPED_UNICODE);
    }
    
    error_log($logMensaje);
}

// ==================== VERIFICACIÓN DE TABLAS ====================

/**
 * Verificar que las tablas necesarias existan
 * @return bool True si todas existen
 */
function verificarTablas() {
    global $conn;
    
    $tablasRequeridas = ['usuarios', 'eventos_agenda', 'registros_animo', 'citas'];
    $tablasFaltantes = [];
    
    foreach ($tablasRequeridas as $tabla) {
        $sql = "SHOW TABLES LIKE '$tabla'";
        $result = $conn->query($sql);
        
        if ($result->num_rows == 0) {
            $tablasFaltantes[] = $tabla;
        }
    }
    
    if (!empty($tablasFaltantes)) {
        error_log("ADVERTENCIA: Tablas faltantes en la base de datos: " . implode(', ', $tablasFaltantes));
        return false;
    }
    
    return true;
}

// Verificar tablas al cargar (solo en desarrollo)
if (defined('VERIFICAR_TABLAS') && VERIFICAR_TABLAS) {
    verificarTablas();
}
?>