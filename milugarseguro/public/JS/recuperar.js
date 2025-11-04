// ../JS/recuperar.js
document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('recoveryForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const messageDiv = document.getElementById('message');

        // Validar formato de correo
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            messageDiv.className = 'message error';
            messageDiv.textContent = 'Por favor ingresa un correo válido.';
            return;
        }

        // Simular base de datos
        const usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
        const usuario = usuarios.find(u => u.email === email);

        if (!usuario) {
            messageDiv.className = 'message error';
            messageDiv.textContent = 'No encontramos una cuenta asociada a este correo.';
            return;
        }

        // Generar token único (simulado)
        const token = btoa(email + Date.now()).substring(0, 20); // token simple
        const expira = Date.now() + 15 * 60 * 1000; // 15 minutos

        // Guardar token en localStorage
        localStorage.setItem('resetToken', JSON.stringify({
            token,
            email,
            expira
        }));

        // Mostrar mensaje de éxito
        messageDiv.className = 'message success';
        messageDiv.innerHTML = `
            ¡Listo! Hemos enviado un enlace a tu correo.<br>
            <small>Para probar, visita: <a href="restablecer.html?token=${token}" style="color:#38AAB3;">restablecer.html?token=${token}</a></small>
        `;
    });
});