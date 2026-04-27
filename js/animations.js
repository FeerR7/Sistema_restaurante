/* ════════════════════════════════════════════════════════════════════
   animations.js
   ────────────────────────────────────────────────────────────────────
   Animaciones suaves de scroll y aparición de secciones.
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const elementos = document.querySelectorAll(".animado");

    function activarAnimaciones() {
      const trigger = window.innerHeight * 0.85;
      elementos.forEach((el) => {
        const top = el.getBoundingClientRect().top;
        if (top < trigger) el.classList.add("mostrar");
      });
    }

    window.addEventListener("scroll", activarAnimaciones, { passive: true });
    window.addEventListener("load", activarAnimaciones);
    activarAnimaciones();

    // Scroll suave para enlaces internos
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", function (e) {
        const href = this.getAttribute("href");
        if (href === "#" || href.length < 2) return;
        const destino = document.querySelector(href);
        if (!destino) return;
        e.preventDefault();

        const inicio = window.pageYOffset;
        const fin = destino.offsetTop;
        const duracion = 1000;
        let inicioTiempo = null;

        const easeInOutCubic = (t) =>
          t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        function paso(tiempoActual) {
          if (!inicioTiempo) inicioTiempo = tiempoActual;
          const t = tiempoActual - inicioTiempo;
          const progreso = Math.min(t / duracion, 1);
          window.scrollTo(
            0,
            inicio + (fin - inicio) * easeInOutCubic(progreso),
          );
          if (t < duracion) requestAnimationFrame(paso);
          else activarAnimaciones();
        }
        requestAnimationFrame(paso);
      });
    });
  });
})();
