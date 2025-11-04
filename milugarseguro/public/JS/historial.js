document.getElementById('medicalHistoryForm').addEventListener('submit', function(e) {
    e.preventDefault();
   
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const requestReason = document.getElementById('requestReason').value;
   
    if (fullName && email && requestReason) {
        alert('Solicitud enviada correctamente.\n\nTe contactaremos pronto al correo proporcionado.');
        this.reset();
    } else {
        alert('Por favor, completa todos los campos.');
    }
});

const inputs = document.querySelectorAll('input, textarea');
inputs.forEach(input => {
    input.addEventListener('focus', function() {
        this.style.borderColor = '#80d4e0';
    });
   
    input.addEventListener('blur', function() {
        if (!this.value) {
            this.style.borderColor = '#e0e0e0';
        }
    });
});

document.getElementById('medicalHistoryForm').addEventListener('submit', function(e) {
    e.preventDefault();
   
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const requestReason = document.getElementById('requestReason').value;
   
    if (fullName && email && requestReason) {
        // Mostrar indicador de carga
        const btnSubmit = document.querySelector('.btn-submit');
        const textoOriginal = btnSubmit.textContent;
        btnSubmit.textContent = 'Enviando...';
        btnSubmit.disabled = true;
        
        // Enviar datos al servidor PHP
        fetch('../PHP/guardar_historial.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                fullName: fullName,
                email: email,
                requestReason: requestReason
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('✓ ' + data.message);
                this.reset();
            } else {
                alert('✗ Error: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Error al enviar la solicitud. Por favor, intenta de nuevo.');
        })
        .finally(() => {
            // Restaurar botón
            btnSubmit.textContent = textoOriginal;
            btnSubmit.disabled = false;
        });
    } else {
        alert('Por favor, completa todos los campos.');
    }
});