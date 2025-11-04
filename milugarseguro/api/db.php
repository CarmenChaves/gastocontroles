<?php
/**
 * ==================================================================
 * db.php - Archivo de Conexión a la Base de Datos
 * Ubicación: C:\xampp\htdocs\milugarseguro\db.php
 * ==================================================================
 * 
 * Este archivo proporciona una función centralizada para conectarse
 * a la base de datos MySQL usando PDO (PHP Data Objects).
 * 
 * ¿Por qué usar PDO?
 * - Seguridad: Soporte nativo para prepared statements (previene SQL injection)
 * - Portabilidad: Funciona con diferentes bases de datos (MySQL, PostgreSQL, etc.)
 * - Manejo de errores: Mejor control con excepciones
 * - Modernidad: Es el estándar recomendado en PHP moderno
 */

/**
 * Función para obtener una conexión PDO a la base de datos
 * 
 * @return PDO|null Retorna objeto PDO si la conexión es exitosa, null si falla
 */
function getConnection() {
    // Configuración de la base de datos
    // IMPORTANTE: Cambia estos valores si usas otro usuario/contraseña
    $host = 'localhost';        // Servidor de la base de datos (normalmente localhost en XAMPP)
    $dbname = 'milugarseguro';  // Nombre de la base de datos
    $username = 'root';         // Usuario de MySQL (por defecto 'root' en XAMPP)
    $password = '';             // Contraseña de MySQL (vacía por defecto en XAMPP)
    $charset = 'utf8mb4';       // Codificación de caracteres (soporta emojis y caracteres especiales)
    
    // DSN (Data Source Name): String de conexión que especifica el tipo de DB y parámetros
    $dsn = "mysql:host=$host;dbname=$dbname;charset=$charset";
    
    // Opciones de configuración de PDO
    $options = [
        // ERRMODE_EXCEPTION: Lanza excepciones en caso de error (mejor para debugging)
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        
        // DEFAULT_FETCH_MODE: Los resultados de queries se devuelven como arrays asociativos
        // Ejemplo: ['id' => 1, 'nombre' => 'Juan'] en lugar de [0 => 1, 1 => 'Juan']
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        
        // EMULATE_PREPARES: Desactivado para usar prepared statements reales del servidor
        // Esto mejora la seguridad y el rendimiento
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    
    try {
        // Intentar crear una nueva conexión PDO
        $pdo = new PDO($dsn, $username, $password, $options);
        
        // Retornar el objeto PDO si la conexión fue exitosa
        return $pdo;
        
    } catch (PDOException $e) {
        // Si hay un error de conexión, capturarlo y manejarlo
        
        // Registrar el error en el log de errores de PHP
        error_log("Error de conexión a la base de datos: " . $e->getMessage());
        
        // En producción, NO mostrar detalles del error al usuario
        // En desarrollo, puedes descomentar la siguiente línea para ver el error:
        // echo "Error de conexión: " . $e->getMessage();
        
        // Retornar null para indicar que la conexión falló
        return null;
    }
}

/**
 * ==================================================================
 * NOTAS IMPORTANTES:
 * ==================================================================
 * 
 * 1. SEGURIDAD EN PRODUCCIÓN:
 *    - Cambia el usuario 'root' y establece una contraseña fuerte
 *    - No uses la cuenta root en producción
 *    - Crea un usuario específico con permisos limitados:
 *      CREATE USER 'milugarseguro_user'@'localhost' IDENTIFIED BY 'tu_contraseña_segura';
 *      GRANT SELECT, INSERT, UPDATE, DELETE ON milugarseguro.* TO 'milugarseguro_user'@'localhost';
 * 
 * 2. VARIABLES DE ENTORNO (recomendado para producción):
 *    - No guardes credenciales directamente en el código
 *    - Usa archivos .env o variables de entorno del servidor:
 *      $username = getenv('DB_USERNAME');
 *      $password = getenv('DB_PASSWORD');
 * 
 * 3. DEPURACIÓN:
 *    - Si la conexión falla, verifica:
 *      a) XAMPP (Apache y MySQL) estén corriendo
 *      b) El nombre de la base de datos sea correcto
 *      c) Las credenciales sean correctas
 *      d) El archivo create_db.sql se haya ejecutado
 * 
 * 4. PRUEBA DE CONEXIÓN:
 *    - Puedes crear un archivo test_connection.php en la raíz:
 *      <?php
 *      require_once 'db.php';
 *      $pdo = getConnection();
 *      echo $pdo ? "✓ Conexión exitosa" : "✗ Error de conexión";
 *      ?>
 */
?>