/* ════════════════════════════════════════════════════════════════════
   miperfil.js
   ────────────────────────────────────────────────────────────────────
   Carga las tablas de "Mis Reservaciones" y "Historial de Órdenes"
   del usuario actual.
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  const usuario = localStorage.getItem("usuarioActual") || "";

  function cap(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
  }

  // ─── TABLA RESERVACIONES ─────────────────────────────────────────
  async function renderReservaciones() {
    const wrap = document.getElementById("wrap-reservaciones");
    if (!wrap) return;

    const todas = await window.BrasaDB.getAll("reservaciones");
    const mis = todas.filter((r) => !r.usuario || r.usuario === usuario);

    if (mis.length === 0) {
      wrap.innerHTML = `<div class="sin-datos"><span class="sin-datos-icon">📅</span>Aún no tienes reservaciones registradas.</div>`;
      return;
    }

    wrap.innerHTML = `
      <table class="tabla-perfil">
        <thead>
          <tr>
            <th>#</th>
            <th>Fecha</th>
            <th>Mesa</th>
            <th>Hora</th>
            <th>Personas</th>
            <th>Estado</th>
            <th>Acción</th>
          </tr>
        </thead>
        <tbody>
          ${mis
        .map(
          (r, i) => `
            <tr id="fila-res-${r.id}">
              <td class="num-col">${i + 1}</td>
              <td>${r.fecha}</td>
              <td>${r.mesa
              ? `<span class="estado-badge" style="background:rgba(234,179,8,0.1);border:1px solid rgba(234,179,8,0.35);color:#eab308;">Mesa ${r.mesa}</span>`
              : `<span style="color:rgba(255,255,255,0.22);font-size:12px;">—</span>`
            }</td>
              <td>${r.hora}</td>
              <td>${r.personas} ${r.personas == 1 ? "persona" : "personas"}</td>
              <td><span class="estado-badge estado-${r.estado || "pendiente"}">${cap(r.estado || "pendiente")}</span></td>
              <td>${r.estado === "cancelada" || r.estado === "rechazada"
              ? `<span style="color:rgba(255,255,255,0.2);font-size:11px;">—</span>`
              : `<button class="btn-accion btn-cancelar-res" onclick="cancelarReservacion(${r.id})">✕ Cancelar</button>`
            }</td>
            </tr>`,
        )
        .join("")}
        </tbody>
      </table>`;
  }

  // ─── TABLA ÓRDENES ───────────────────────────────────────────────
  async function renderOrdenes() {
    const wrap = document.getElementById("wrap-ordenes");
    if (!wrap) return;

    const todas = await window.BrasaDB.getAll("ordenes_historial");
    const mis = todas.filter((o) => !o.usuario || o.usuario === usuario);

    if (mis.length === 0) {
      wrap.innerHTML = `<div class="sin-datos"><span class="sin-datos-icon">🍽</span>Aún no tienes órdenes en tu historial.</div>`;
      return;
    }

    let filas = "";
    mis.forEach((orden, oi) => {
      orden.items.forEach((item, ii) => {
        filas += `<tr>
          ${ii === 0
            ? `<td class="num-col" rowspan="${orden.items.length}" style="vertical-align:top;padding-top:18px;">${oi + 1}</td>
               <td rowspan="${orden.items.length}" style="vertical-align:top;padding-top:18px;font-size:12px;color:rgba(255,255,255,0.38);">${orden.fecha}</td>
               <td rowspan="${orden.items.length}" style="vertical-align:top;padding-top:18px;font-size:12px;color:rgba(255,255,255,0.38);">${orden.reservaInfo || "—"}</td>`
            : ""
          }
          <td>${item.nombre}</td>
          <td><span class="cat-badge">${item.categoria}</span></td>
          <td class="precio-col">$${item.precio}</td>
        </tr>`;
      });
      filas += `
        <tr class="total-row">
          <td colspan="6">
            <span class="total-label">Total orden:</span>
            <span class="total-valor">$${orden.total}</span>
          </td>
        </tr>
        <tr class="spacer-row"><td colspan="6"></td></tr>`;
    });

    wrap.innerHTML = `
      <table class="tabla-perfil">
        <thead>
          <tr>
            <th>#</th><th>Fecha</th><th>Reservación</th>
            <th>Platillo</th><th>Categoría</th><th>Precio</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>`;
  }

  // ─── INIT — tolerante al timing de scripts al final del <body> ──
  async function init() {
    // Esperar a que Firebase esté listo antes de cargar datos
    if (window.BrasaDB && window.BrasaDB.ready) {
      await window.BrasaDB.ready;
    }
    if (usuario) {
      const heroNombre = document.getElementById("hero-nombre");
      if (heroNombre) heroNombre.textContent = usuario;
    }
    await Promise.all([renderReservaciones(), renderOrdenes()]);
  }

  // Si el DOM ya cargó (scripts al final del body), ejecutar directo.
  // Si no, esperar el evento.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // ─── CANCELAR RESERVACIÓN ────────────────────────────────────────
  async function cancelarReservacion(id) {
    if (!confirm("¿Cancelar esta reservación?")) return;

    const reservas = await window.BrasaDB.getAll("reservaciones");
    const r = reservas.find((x) => Number(x.id) === Number(id));
    if (!r) return;

    // Liberar la mesa en BD si tenía una asignada
    if (r.mesa) {
      const mesas = await window.BrasaDB.getAll("mesas");
      const m = mesas.find((x) => x.num === r.mesa);
      if (m && m.estado === "reservada") {
        m.estado = "libre";
        await window.BrasaDB.setAll("mesas", mesas);
      }
    }

    await window.BrasaDB.update("reservaciones", id, { estado: "cancelada" });
    await renderReservaciones();
  }
  window.cancelarReservacion = cancelarReservacion;

  // ─── CERRAR SESIÓN ───────────────────────────────────────────────
  async function cerrarSesion() {
    await window.BrasaAuth.cerrarSesion();
    window.location.href = "reservaciones.html";
  }
  window.cerrarSesion = cerrarSesion;
})();
