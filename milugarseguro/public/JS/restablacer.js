// ../JS/restablecer.js
document.addEventListener('DOMContentLoaded', function () {
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get("token");
    const messageDiv = document.getElementById('message');
    const form = document.getElementById('resetForm');

    if (!tokenFromUrl) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'Enlace inválido o caducado.';
        form.style.display = 'none';
        return;
    }

    // Validar token
    const tokenData = JSON.parse(localStorage.getItem('resetToken'));
    if (!tokenData || tokenData.token !== tokenFromUrl || Date.now() > tokenData.expira) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'Este enlace ha expirado o es inválido.';
        form.style.display = 'none';
        return;
    }

    // Manejar envío de nueva contraseña
    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (newPassword !== confirmPassword) {
            messageDiv.className = 'message error';
            messageDiv.textContent = 'Las contraseñas no coinciden.';
            return;
        }

        if (newPassword.length < 6) {
            messageDiv.className = 'message error';
            messageDiv.textContent = 'La contraseña debe tener al menos 6 caracteres.';
            return;
        }

        // Actualizar contraseña en "base de datos"
        let usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
        usuarios = usuarios.map(u => 
            u.email === tokenData.email ? { ...u, password: newPassword } : u
        );
        localStorage.setItem('usuarios', JSON.stringify(usuarios));

        // Limpiar token
        localStorage.removeItem('resetToken');

        messageDiv.className = 'message success';
        messageDiv.textContent = '¡Tu contraseña ha sido actualizada con éxito!';
        form.style.display = 'none';

        // Redirigir después de 2 segundos
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
    });
});