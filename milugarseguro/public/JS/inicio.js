// Observador de intersección para animaciones al hacer scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            // Para animaciones CSS keyframes
            if (entry.target.style.animationPlayState !== undefined) {
                entry.target.style.animationPlayState = 'running';
            }
            // Para clases de fade-in suaves
            entry.target.classList.add('visible');
        }
    });
}, observerOptions);

// Observar todos los elementos animables
document.querySelectorAll(`
    .video-container,
    .text-container,
    .team-card,
    .team-header,
    .actividad-item
`).forEach(el => {
    observer.observe(el);
});

// Efecto parallax suave en tarjetas del equipo
document.querySelectorAll('.team-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = (y - centerY) / 20;
        const rotateY = (centerX - x) / 20;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-15px)`;
    });

    card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)';
    });
});