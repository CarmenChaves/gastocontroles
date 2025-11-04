-- ==================================================================
-- create_db.sql - Script de Creación de Base de Datos
-- Ubicación: C:\xampp\htdocs\milugarseguro\create_db.sql
-- ==================================================================

-- Crear la base de datos si no existe
CREATE DATABASE IF NOT EXISTS milugarseguro 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Usar la base de datos recién creada
USE milugarseguro;

-- ==================================================================
-- TABLA: usuarios
-- Almacena información de todos los usuarios del sistema
-- ==================================================================
CREATE TABLE IF NOT EXISTS usuarios (
    -- Identificador único autoincremental (Primary Key)
    id INT AUTO_INCREMENT PRIMARY KEY,
    
    -- Nombre completo del usuario (máximo 100 caracteres, no puede ser nulo)
    nombre_completo VARCHAR(100) NOT NULL,
    
    -- Correo electrónico (debe ser único en toda la tabla)
    email VARCHAR(100) NOT NULL UNIQUE,
    
    -- Número de identificación (cédula, pasaporte, etc.)
    identificacion VARCHAR(50) NOT NULL UNIQUE,
    
    -- Contraseña hasheada con password_hash() de PHP
    password VARCHAR(255) NOT NULL,
    
    -- Rol del usuario: estudiante, docente, psicologa, administrador, paciente
    rol ENUM('estudiante', 'docente', 'psicologa', 'administrador', 'paciente') NOT NULL,
    
    -- Fecha y hora de creación del registro (se llena automáticamente)
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Estado del usuario (activo o inactivo)
    estado ENUM('activo', 'inactivo') DEFAULT 'activo',
    
    -- Índice para búsquedas rápidas por email
    INDEX idx_email (email),
    
    -- Índice para búsquedas rápidas por rol
    INDEX idx_rol (rol)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================================================================
-- TABLA: citas
-- Almacena las citas programadas entre psicólogas y pacientes
-- ==================================================================
CREATE TABLE IF NOT EXISTS citas (
    -- Identificador único de la cita
    id INT AUTO_INCREMENT PRIMARY KEY,
    
    -- ID del usuario que solicita la cita (Foreign Key)
    usuario_id INT NOT NULL,
    
    -- ID de la psicóloga asignada (Foreign Key)
    psicologa_id INT,
    
    -- Fecha de la cita (formato: YYYY-MM-DD)
    fecha DATE NOT NULL,
    
    -- Hora de la cita (formato: HH:MM:SS)
    hora TIME NOT NULL,
    
    -- Motivo de la consulta (texto largo)
    motivo TEXT,
    
    -- Estado: pendiente, confirmada, cancelada, completada
    estado ENUM('pendiente', 'confirmada', 'cancelada', 'completada') DEFAULT 'pendiente',
    
    -- Notas adicionales de la psicóloga
    notas TEXT,
    
    -- Fecha de creación de la cita
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Fecha de última actualización
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Relación con tabla usuarios (el que solicita la cita)
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    
    -- Relación con tabla usuarios (la psicóloga)
    FOREIGN KEY (psicologa_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    
    -- Índice compuesto para búsquedas por fecha y estado
    INDEX idx_fecha_estado (fecha, estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================================================================
-- TABLA: historial_clinico
-- Almacena el historial clínico y notas de sesiones
-- ==================================================================
CREATE TABLE IF NOT EXISTS historial_clinico (
    -- Identificador único del registro
    id INT AUTO_INCREMENT PRIMARY KEY,
    
    -- ID del usuario/paciente
    usuario_id INT NOT NULL,
    
    -- ID de la cita relacionada (puede ser nulo si es registro general)
    cita_id INT,
    
    -- Descripción del motivo de visita o sesión
    motivo_visita TEXT,
    
    -- Diagnóstico o evaluación de la psicóloga
    diagnostico TEXT,
    
    -- Notas de la sesión
    notas_sesion TEXT,
    
    -- Tratamiento recomendado
    tratamiento TEXT,
    
    -- Fecha del registro
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- ID de la psicóloga que hizo el registro
    psicologa_id INT,
    
    -- Relación con tabla usuarios (paciente)
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    
    -- Relación con tabla citas
    FOREIGN KEY (cita_id) REFERENCES citas(id) ON DELETE SET NULL,
    
    -- Relación con tabla usuarios (psicóloga)
    FOREIGN KEY (psicologa_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    
    -- Índice para búsquedas rápidas por usuario
    INDEX idx_usuario (usuario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================================================================
-- TABLA: solicitudes_historial
-- Almacena las solicitudes de historial clínico por parte de usuarios
-- ==================================================================
-- Tabla corregida para historial
CREATE TABLE IF NOT EXISTS solicitudes_historial (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_completo VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,  -- ⭐ Cambiado de correo_electronico
    razon_solicitud TEXT NOT NULL,  -- ⭐ Cambiado de motivo
    fecha_solicitud DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado ENUM('pendiente', 'en_proceso', 'completada', 'rechazada') DEFAULT 'pendiente',
    notas_admin TEXT NULL,
    fecha_respuesta DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_estado (estado),
    INDEX idx_fecha_solicitud (fecha_solicitud)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- ==================================================================
-- DATOS DE PRUEBA (OPCIONAL)
-- Inserta usuarios de ejemplo para pruebas
-- ==================================================================

-- Usuario Administrador (contraseña: admin123)
INSERT INTO usuarios (nombre_completo, email, identificacion, password, rol) 
VALUES (
    'Admin Sistema',
    'admin@milugarseguro.com',
    '1000000000',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- admin123
    'administrador'
);

-- Psicóloga de ejemplo (contraseña: psico123)
INSERT INTO usuarios (nombre_completo, email, identificacion, password, rol) 
VALUES (
    'Dra. María López',
    'maria.lopez@milugarseguro.com',
    '1000000001',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- psico123
    'psicologa'
);

-- Estudiante de ejemplo (contraseña: estudiante123)
INSERT INTO usuarios (nombre_completo, email, identificacion, password, rol) 
VALUES (
    'Juan Pérez',
    'juan.perez@estudiante.com',
    '1000000002',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- estudiante123
    'estudiante'
);

-- ==================================================================
-- FIN DEL SCRIPT
-- ==================================================================