/* ════════════════════════════════════════════════════════════════════
   ordenar.js — con soporte de múltiples unidades por platillo
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const usuario = localStorage.getItem("usuarioActual") || "Invitado";

  // { nombre: { precio, categoria, cantidad } }
  let seleccionados = {};

  function limId(s) {
    return s.replace(/[^a-zA-Z0-9]/g, "_");
  }

  // ─── RENDER GRID ─────────────────────────────────────────────────
  function htmlCard(item) {
    const FB = window.MenuData.FB_IMG;
    const safeName = item.nombre.replace(/'/g, "\\'").replace(/"/g, "&quot;");
    const safeId = limId(item.nombre);
    return `
      <article class="menu-card" id="card-${safeId}"
               onclick="incrementarItem('${safeName}', ${item.precio}, '${item.cat}')">
        <div class="qty-badge" id="qty-${safeId}" style="display:none;">1</div>
        <img src="${item.img || FB}" alt="${item.nombre}"
             onerror="this.src='${FB}'">
        <div class="card-body">
          <div class="card-nombre">${item.nombre}</div>
          <div class="card-desc">${item.desc || ""}</div>
          <div class="card-footer-ord">
            <div class="card-precio">$${item.precio}</div>
            <button class="btn-qty-menos" id="menos-${safeId}"
                    onclick="decrementarItem('${safeName}', event)"
                    style="display:none;" title="Quitar uno">－</button>
          </div>
        </div>
      </article>`;
  }

  async function renderGridCat(catKey, gridId, catVisible) {
    const grid = $(gridId);
    if (!grid) return;
    const items = await window.MenuData.getCategoria(catKey);
    grid.innerHTML = items
      .map((it) => htmlCard({ ...it, cat: catVisible }))
      .join("");
  }

  async function renderTodasCategorias() {
    await Promise.all([
      renderGridCat("entradas", "grid-entradas", "Entradas"),
      renderGridCat("platillos", "grid-platos", "Platos Fuertes"),
      renderGridCat("postres", "grid-postres", "Postres"),
      renderGridCat("bebidas", "grid-bebidas", "Bebidas"),
    ]);
    // Restaurar badges si había seleccionados (al re-renderizar)
    Object.keys(seleccionados).forEach((nombre) => _actualizarBadge(nombre));
  }

  // ─── CONTROL DE CANTIDAD ─────────────────────────────────────────
  /**
   * Incrementa la cantidad del item en 1. Si no estaba seleccionado, lo agrega.
   */
  function incrementarItem(nombre, precio, cat) {
    if (seleccionados[nombre]) {
      seleccionados[nombre].cantidad++;
    } else {
      seleccionados[nombre] = { precio, categoria: cat, cantidad: 1 };
      const card = document.getElementById("card-" + limId(nombre));
      if (card) card.classList.add("seleccionado");
    }
    _actualizarBadge(nombre);
    actualizarResumen();
  }
  window.incrementarItem = incrementarItem;

  /**
   * Decrementa la cantidad en 1. Si llega a 0, elimina el item.
   */
  function decrementarItem(nombre, e) {
    if (e) e.stopPropagation();
    if (!seleccionados[nombre]) return;
    seleccionados[nombre].cantidad--;
    if (seleccionados[nombre].cantidad <= 0) {
      delete seleccionados[nombre];
      const card = document.getElementById("card-" + limId(nombre));
      if (card) card.classList.remove("seleccionado");
    }
    _actualizarBadge(nombre);
    actualizarResumen();
  }
  window.decrementarItem = decrementarItem;

  /** Actualiza el badge de cantidad y el botón "－" en la card. */
  function _actualizarBadge(nombre) {
    const id = limId(nombre);
    const badge = document.getElementById("qty-" + id);
    const menos = document.getElementById("menos-" + id);
    const sel = seleccionados[nombre];
    if (badge) {
      badge.textContent = sel ? sel.cantidad : "";
      badge.style.display = sel ? "flex" : "none";
    }
    if (menos) {
      menos.style.display = sel ? "inline-flex" : "none";
    }
  }

  // ─── RESUMEN DE ORDEN ────────────────────────────────────────────
  function actualizarResumen() {
    const items = Object.entries(seleccionados);
    const vacio = $("resumen-vacio");
    const lista = $("items-lista");
    const btnOk = $("btn-confirmar");

    vacio.style.display = items.length === 0 ? "flex" : "none";

    // Limpiar items previos (conservar el "vacio")
    [...lista.children].forEach((c) => {
      if (c !== vacio) c.remove();
    });

    const subs = { Entradas: 0, "Platos Fuertes": 0, Postres: 0, Bebidas: 0 };

    items.forEach(([nombre, data]) => {
      const subtotalItem = data.precio * data.cantidad;
      subs[data.categoria] = (subs[data.categoria] || 0) + subtotalItem;

      const div = document.createElement("div");
      div.className = "resumen-item";
      div.innerHTML = `
        <div class="resumen-item-info">
          <div class="resumen-item-nombre">${nombre}</div>
          <div class="resumen-item-cat">
            ${data.categoria}
            ${
              data.cantidad > 1
                ? `<span class="resumen-item-qty">× ${data.cantidad}</span>`
                : ""
            }
          </div>
        </div>
        <span class="resumen-item-precio">$${subtotalItem}</span>
        <button class="btn-quitar" onclick="quitarItem('${nombre.replace(/'/g, "\\'")}')">✕</button>`;
      lista.appendChild(div);
    });

    const catMap = {
      Entradas: ["row-entradas", "sub-entradas"],
      "Platos Fuertes": ["row-platos", "sub-platos"],
      Postres: ["row-postres", "sub-postres"],
      Bebidas: ["row-bebidas", "sub-bebidas"],
    };
    Object.entries(catMap).forEach(([cat, [rowId, valId]]) => {
      const row = $(rowId);
      if (row) row.style.display = subs[cat] > 0 ? "flex" : "none";
      const val = $(valId);
      if (val) val.textContent = `$${subs[cat]}`;
    });

    const total = items.reduce((s, [, d]) => s + d.precio * d.cantidad, 0);
    $("total-val").textContent = `$${total}`;
    if (btnOk) btnOk.disabled = items.length === 0;
  }

  /** Quita completamente un item desde el panel de resumen. */
  function quitarItem(nombre) {
    delete seleccionados[nombre];
    const card = document.getElementById("card-" + limId(nombre));
    if (card) card.classList.remove("seleccionado");
    _actualizarBadge(nombre);
    actualizarResumen();
  }
  window.quitarItem = quitarItem;

  // ─── RESERVAS DEL USUARIO ────────────────────────────────────────
  async function cargarReservas() {
    const select = $("reserva-select");
    if (!select) return;
    const todas = await window.BrasaDB.getAll("reservaciones");
    const mias = todas.filter((r) => !r.usuario || r.usuario === usuario);
    select.innerHTML = '<option value="">— Sin reservación asociada —</option>';
    mias.forEach((r) => {
      const op = document.createElement("option");
      op.value = r.id;
      op.textContent = `${r.fecha} · ${r.hora} · ${r.personas} persona(s)`;
      select.appendChild(op);
    });
  }

  // ─── CONFIRMAR ORDEN ─────────────────────────────────────────────
  async function confirmarOrden() {
    const items = Object.entries(seleccionados);
    if (items.length === 0) return;

    const sel = $("reserva-select");
    const reservaId = sel ? sel.value : "";
    const reservaInfo =
      reservaId && sel
        ? sel.options[sel.selectedIndex].text
        : "Sin reservación";

    // Expandir items respetando cantidades (una entrada por unidad en el historial)
    const itemsExpandidos = items.flatMap(([nombre, d]) =>
      Array.from({ length: d.cantidad }, () => ({
        nombre,
        precio: d.precio,
        categoria: d.categoria,
      })),
    );

    const total = items.reduce((s, [, d]) => s + d.precio * d.cantidad, 0);

    const orden = {
      id: Date.now(),
      usuario,
      telefono: localStorage.getItem("telefonoActual") || "",
      fecha: new Date().toLocaleDateString("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      reservaId,
      reservaInfo,
      items: itemsExpandidos,
      resumenItems: items.map(([nombre, d]) => ({
        nombre,
        precio: d.precio,
        cantidad: d.cantidad,
        subtotal: d.precio * d.cantidad,
        categoria: d.categoria,
      })),
      total,
    };

    try {
      await window.BrasaDB.add("ordenes_historial", orden);

      const msg = $("success-msg");
      if (msg) {
        msg.style.display = "block";
        msg.innerHTML = `✅ <strong>¡Orden confirmada!</strong><br>
          ${items.length} platillo(s) distintos · Total: <strong>$${total}</strong>`;
      }

      const btnConfirmar = $("btn-confirmar");
      const btnNuevaOrden = $("btn-nueva-orden");
      if (btnConfirmar) btnConfirmar.style.display = "none";
      if (btnNuevaOrden) btnNuevaOrden.style.display = "block";

      document.querySelectorAll(".menu-card").forEach((c) => {
        c.style.pointerEvents = "none";
        c.style.opacity = c.classList.contains("seleccionado") ? "1" : "0.4";
      });
      document
        .querySelectorAll(".btn-quitar, .btn-qty-menos")
        .forEach((b) => b.remove());
    } catch (e) {
      alert("Error al guardar la orden: " + (e.message || e));
    }
  }
  window.confirmarOrden = confirmarOrden;

  function nuevaOrden() {
    Object.keys(seleccionados).forEach((nombre) => {
      const card = document.getElementById("card-" + limId(nombre));
      if (card) card.classList.remove("seleccionado");
      _actualizarBadge(nombre);
    });
    seleccionados = {};
    document.querySelectorAll(".menu-card").forEach((c) => {
      c.style.pointerEvents = "";
      c.style.opacity = "";
    });
    const msg = $("success-msg");
    if (msg) msg.style.display = "none";
    const btnNuevaOrden = $("btn-nueva-orden");
    if (btnNuevaOrden) btnNuevaOrden.style.display = "none";
    const btnConfirmar = $("btn-confirmar");
    if (btnConfirmar) {
      btnConfirmar.style.display = "";
      btnConfirmar.disabled = true;
    }
    cargarReservas();
    actualizarResumen();
  }
  window.nuevaOrden = nuevaOrden;

  // ─── INIT — tolerante al timing de scripts al final del <body> ──
  async function init() {
    // Esperar a que Firebase esté listo antes de cargar datos
    if (window.BrasaDB && window.BrasaDB.ready) {
      await window.BrasaDB.ready;
    }
    const nombreEl = $("usuario-nombre");
    if (nombreEl) nombreEl.textContent = usuario;
    await renderTodasCategorias();
    await cargarReservas();
    actualizarResumen();
    window.MenuData.onCambio(renderTodasCategorias);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
