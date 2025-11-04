/**
 * Login.js - Autenticación con redirección al index
 * Ubicación: /JS/Login.js
 */


const API_URL = '/milugarseguro/api/login.php';

function togglePasswordVisibility(inputId, iconId) {
    const passwordInput = document.getElementById(inputId);
    const toggleIcon = document.getElementById(iconId);

    if (!passwordInput || !toggleIcon) return;

    toggleIcon.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        toggleIcon.classList.toggle('bx-show');
        toggleIcon.classList.toggle('bx-hide');
    });
}

async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.querySelector('input[type="email"]').value;
    const identificacion = document.querySelector('input[placeholder="Identificación"]').value;
    const password = document.getElementById('password').value;
    const rol = document.querySelector('select').value;
    
    if (!email || !identificacion || !password || !rol) {
        alert('Por favor complete todos los campos');
        return;
    }
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'login',
                email: email,
                identificacion: identificacion,
                password: password,
                rol: rol
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Guardar usuario en sessionStorage
            sessionStorage.setItem('usuario', JSON.stringify(data.user));
            
            console.log('✅ Login exitoso:', data.user);
            alert(`¡Bienvenido ${data.user.nombre_completo || data.user.nombre}!`);
            
            // SIEMPRE redirigir al index después del login
            window.location.href = '../index.html';
            
        } else {
            alert(data.error || 'Error al iniciar sesión');
        }
        
    } catch (error) {
        console.error('Error de conexión:', error);
        alert('Error de conexión. Verifica que XAMPP esté corriendo.');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    togglePasswordVisibility('password', 'togglePassword');
    
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
});