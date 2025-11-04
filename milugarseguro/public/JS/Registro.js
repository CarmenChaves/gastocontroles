/**
 * Registro.js - Manejo de registro
 */

const API_URL = '/milugarseguro/api/registro.php';

let fullNameInput, emailInput, identificationInput, passwordInput, confirmPasswordInput, userTypeSelect, termsCheckbox;

async function handleRegister(event) {
    event.preventDefault();
    
    // 🔒 Obtener el botón de submit para deshabilitarlo
    const submitButton = event.submitter || document.querySelector('#registerForm button[type="submit"]');
    
    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim();
    const identification = identificationInput.value.trim();
    const password = passwordInput.value.trim();
    const confirmPassword = confirmPasswordInput.value.trim();
    const userType = userTypeSelect.value;
    const termsAccepted = termsCheckbox.checked;

    // Validaciones
    if (!fullName) {
        alert('Por favor, ingresa tu nombre completo.');
        return;
    }

    if (!email) {
        alert('Por favor, ingresa tu correo electronico.');
        return;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
        alert('Por favor, ingresa un correo valido.');
        return;
    }

    if (!identification) {
        alert('Por favor, ingresa tu identificacion.');
        return;
    }

    if (password.length < 6) {
        alert('La contraseña debe tener al menos 6 caracteres.');
        return;
    }

    if (password !== confirmPassword) {
        alert('Las contraseñas no coinciden.');
        return;
    }

    if (!userType) {
        alert('Por favor, selecciona tu tipo de persona.');
        return;
    }

    if (!termsAccepted) {
        alert('Debes aceptar los terminos y condiciones.');
        return;
    }

    // 🔒 Deshabilitar el botón y cambiar texto para evitar doble envío
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Registrando...';
    }

    try {
        console.log('=== INICIO DE REGISTRO ===');
        console.log('URL:', API_URL);
        console.log('Datos a enviar:', {
            action: 'register',
            nombre_completo: fullName,
            email: email,
            identificacion: identification,
            rol: userType
        });
        
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'register',
                nombre_completo: fullName,
                email: email,
                identificacion: identification,
                password: password,
                rol: userType
            })
        });

        console.log('Status de respuesta:', response.status);
        console.log('Headers:', response.headers);

        // Leer respuesta como texto primero
        const textResponse = await response.text();
        console.log('Respuesta como texto:', textResponse);

        // Intentar parsear como JSON
        let data;
        try {
            data = JSON.parse(textResponse);
            console.log('Datos parseados:', data);
        } catch (parseError) {
            console.error('Error al parsear JSON:', parseError);
            console.error('Texto recibido:', textResponse);
            alert('Error: El servidor no devolvio JSON valido.\n\nVerifica:\n1. Que auth.php exista\n2. Que no tenga errores de sintaxis\n3. Los logs de Apache en C:\\xampp\\apache\\logs\\error.log');
            
            // 🔓 Rehabilitar botón en caso de error
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Registrarse';
            }
            return;
        }

        if (data.success) {
            // ✅ Registro exitoso
            console.log('✅ Usuario registrado:', data.user);
            
            // 🔑 GUARDAR USUARIO EN SESSIONSTORAGE (esto faltaba)
            sessionStorage.setItem('usuario', JSON.stringify(data.user));
            console.log('✅ Usuario guardado en sessionStorage');
            
            alert('¡Registro exitoso! Bienvenido/a ' + data.user.nombre_completo + '. Serás redirigido en unos segundos.');
            
            setTimeout(() => {
                window.location.href = '/milugarseguro/public/index.html';
            }, 2000);
            
        } else {
            alert('Error: ' + (data.error || 'Error desconocido'));
            
            // 🔓 Rehabilitar botón si hay error de validación
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Registrarse';
            }
        }

    } catch (error) {
        console.error('=== ERROR COMPLETO ===');
        console.error('Tipo:', error.name);
        console.error('Mensaje:', error.message);
        console.error('Stack:', error.stack);
        
        alert('Error de conexion:\n\n' + error.message + '\n\nVerifica:\n1. XAMPP esta corriendo\n2. Apache esta activo (verde)\n3. MySQL esta activo (verde)\n4. La URL es correcta: ' + API_URL);
        
        // 🔓 Rehabilitar botón en caso de error de red
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = 'Registrarse';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    fullNameInput = document.getElementById('fullName');
    emailInput = document.getElementById('email');
    identificationInput = document.getElementById('identification');
    passwordInput = document.getElementById('password');
    confirmPasswordInput = document.getElementById('confirmPassword');
    userTypeSelect = document.getElementById('userType');
    termsCheckbox = document.getElementById('terms');
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Toggle passwords
    const togglePassword = document.getElementById('togglePassword');
    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            togglePassword.classList.toggle('bx-show');
            togglePassword.classList.toggle('bx-hide');
        });
    }
    
    const toggleConfirmPassword = document.getElementById('toggleConfirmPassword');
    if (toggleConfirmPassword && confirmPasswordInput) {
        toggleConfirmPassword.addEventListener('click', () => {
            const type = confirmPasswordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            confirmPasswordInput.setAttribute('type', type);
            toggleConfirmPassword.classList.toggle('bx-show');
            toggleConfirmPassword.classList.toggle('bx-hide');
        });
    }
});