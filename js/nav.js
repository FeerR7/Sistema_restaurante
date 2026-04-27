/* ════════════════════════════════════════════════════════════════════
   nav.js
   ────────────────────────────────────────────────────────────────────
   Inicializa el menú hamburguesa de manera universal.
   Funciona en cualquier página que tenga:
     <header>
       <nav class="navbar">
         <div class="menu-toggle" id="menuToggle">☰</div>
         <ul id="menu"> ... </ul>
       </nav>
     </header>

   Comportamiento:
     • Click en hamburguesa → abre/cierra menú
     • Click en un enlace dentro del menú → cierra
     • Click fuera del menú → cierra
     • Tecla ESC → cierra
     • En desktop el CSS muestra el menú siempre; este JS solo
       gestiona el estado en la vista móvil/tablet.
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("menuToggle");
    const menu = document.getElementById("menu");
    if (!toggle || !menu) return;

    const cerrar = () => menu.classList.remove("open");
    const abrir = () => menu.classList.add("open");
    const alt = (e) => {
      e.stopPropagation();
      menu.classList.toggle("open");
    };

    toggle.addEventListener("click", alt);

    // Cerrar al hacer click en cualquier enlace del menú
    menu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => cerrar());
    });

    // Cerrar al hacer click fuera
    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target) && !toggle.contains(e.target)) cerrar();
    });

    // Cerrar con tecla ESC
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") cerrar();
    });

    // Cerrar al cambiar a vista de escritorio
    window.addEventListener("resize", () => {
      if (window.innerWidth > 768) cerrar();
    });
  });
})();
