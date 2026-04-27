/* ════════════════════════════════════════════════════════════════════
   home.js
   ────────────────────────────────────────────────────────────────────
   Renderiza las cuatro secciones del menú en index.html (inicio).
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  const FB_IMG =
    (window.MenuData && window.MenuData.FB_IMG) ||
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80";

  /**
   * Crea el HTML de un item de menú.
   */
  function htmlItem(item) {
    return `
      <article class="menu-item">
        <div class="menu-item-titulo">${item.nombre}</div>
        <img class="menu-item-img"
             src="${item.img || FB_IMG}"
             alt="${item.nombre}"
             onerror="this.src='${FB_IMG}'">
        <div class="menu-item-desc">${item.desc || ""}</div>
        <div class="menu-item-precio">$${item.precio}</div>
      </article>
    `;
  }

  /**
   * Renderiza una categoría en su contenedor.
   */
  async function renderCategoria(catKey, contenedorId) {
    const cont = document.getElementById(contenedorId);
    if (!cont) return;
    try {
      const lista = await window.MenuData.getCategoria(catKey);
      cont.innerHTML = lista.map(htmlItem).join("");
    } catch (err) {
      console.error("[home] Error al cargar", catKey, err);
      cont.innerHTML =
        '<p style="color:#f87171;text-align:center;">Error al cargar el menú.</p>';
    }
  }

  /**
   * Renderiza todas las secciones de menú en paralelo.
   */
  async function renderTodo() {
    await Promise.all([
      renderCategoria("entradas", "entradas"),
      renderCategoria("platillos", "platillos"),
      renderCategoria("postres", "postres"),
      renderCategoria("bebidas", "bebidas"),
    ]);
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderTodo();
    // Re-renderiza si el admin modifica el menú en otra pestaña
    window.MenuData.onCambio(renderTodo);
  });
})();
