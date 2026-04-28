/* ════════════════════════════════════════════════════════════════════
   admin.js
   ────────────────────────────────────────────────────────────────────
   Panel de administrador. Cuatro pestañas:
     1) Reservaciones (gestión + asignar mesa)
     2) Menú         (CRUD de cards por categoría)
     3) Mesas        (checklist libres / ocupadas / reservadas)
     4) Órdenes      (historial por cliente + correo)

   PROTECCIÓN: si el rol actual no es 'admin', redirige.
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  // ─── PROTECCIÓN DE PÁGINA ────────────────────────────────────────
  if (!window.BrasaAuth.protegerPagina({ requiereAdmin: true })) return;

  const $ = (id) => document.getElementById(id);
  const FB_IMG = window.MenuData.FB_IMG;
  const TOTAL_MESAS = 20;
  const ESTADOS_CICLO = ["libre", "ocupada", "reservada"];
  const ICONOS_MESA = { libre: "🪑", ocupada: "🍽", reservada: "📋" };

  // ─── EMAILJS CONFIG ──────────────────────────────────────────────
  /*
    Configuración en https://www.emailjs.com:
    1. Crea un servicio de correo (Gmail / Outlook / etc.)
    2. Crea una plantilla con:
         · Content type : HTML
         · To Email     : {{to_email}}
         · Subject      : {{subject}}
         · Body         : {{html_content}}    ← solo eso en el body
    3. Reemplaza los tres valores de abajo
  */
  const EMAILJS_PUBLIC_KEY = "SU4mbt8ZVDPVYFWyC";
  const EMAILJS_SERVICE_ID = "service_dz5hkpf";
  const EMAILJS_TEMPLATE_ID = "template_7celjbc";

  function inicializarEmailJS() {
    if (
      typeof emailjs !== "undefined" &&
      EMAILJS_PUBLIC_KEY !== "SU4mbt8ZVDPVYFWyC"
    ) {
      emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
    }
  }

  // ─── BUILDER: fila de detalle para tablas en emails ───────────────
  function _fila(icono, label, valor) {
    return `
      <tr>
        <td style="padding:12px 20px;border-bottom:1px solid rgba(212,175,55,0.1);
                   color:rgba(255,255,255,0.45);font-size:12px;font-family:Arial,sans-serif;
                   width:42%;white-space:nowrap;">
          ${icono}&nbsp;${label}
        </td>
        <td style="padding:12px 20px;border-bottom:1px solid rgba(212,175,55,0.1);
                   color:#fff;font-size:13px;font-family:Arial,sans-serif;font-weight:600;">
          ${valor}
        </td>
      </tr>`;
  }

  // ─── TEMPLATE: correo de confirmación de reservación ─────────────
  function construirEmailConfirmacion(r) {
    const mesaFila = r.mesa
      ? _fila("🪑", "Mesa asignada", `Mesa ${r.mesa}`)
      : "";

    return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Reservación Confirmada — Brasa Imperial</title>
</head>
<body style="margin:0;padding:0;background-color:#0d0204;">
<table width="100%" cellpadding="0" cellspacing="0" border="0"
       style="background-color:#0d0204;padding:40px 20px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" border="0"
           style="max-width:600px;width:100%;background-color:#1e0509;
                  border-radius:12px;overflow:hidden;
                  border:1px solid rgba(212,175,55,0.4);">

      <!-- HEADER -->
      <tr>
        <td style="background-color:#4b0f1a;padding:36px 40px;
                   text-align:center;border-bottom:2px solid #d4af37;">
          <p style="margin:0 0 8px;color:#d4af37;font-size:11px;letter-spacing:4px;
                    text-transform:uppercase;font-family:Arial,sans-serif;">
            ⭐⭐ Guía Michelin
          </p>
          <h1 style="margin:0;color:#d4af37;font-size:28px;font-weight:normal;
                     letter-spacing:4px;font-family:Georgia,serif;">
            BRASA IMPERIAL
          </h1>
          <p style="margin:8px 0 0;color:rgba(255,255,255,0.4);font-size:12px;
                    letter-spacing:1px;font-family:Arial,sans-serif;">
            Cocina brasileña de alta experiencia
          </p>
        </td>
      </tr>

      <!-- BADGE CONFIRMADO -->
      <tr>
        <td style="background-color:#3a0c14;padding:22px 40px;text-align:center;">
          <span style="display:inline-block;
                       background-color:rgba(34,197,94,0.12);
                       border:1px solid rgba(34,197,94,0.45);
                       border-radius:999px;padding:10px 28px;
                       color:#4ade80;font-size:13px;letter-spacing:2px;
                       text-transform:uppercase;font-family:Arial,sans-serif;">
            ✓ &nbsp;Reservación Confirmada
          </span>
        </td>
      </tr>

      <!-- SALUDO -->
      <tr>
        <td style="padding:32px 40px 8px;">
          <p style="margin:0 0 4px;font-size:14px;color:rgba(255,255,255,0.5);
                    font-family:Arial,sans-serif;">Estimado/a,</p>
          <h2 style="margin:0 0 16px;color:#d4af37;font-size:22px;font-weight:normal;
                     font-family:Georgia,serif;">${r.nombre}</h2>
          <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.6);
                    line-height:1.7;font-family:Arial,sans-serif;">
            Nos complace confirmar tu reservación en
            <strong style="color:#d4af37;">Brasa Imperial</strong>.
            A continuación encontrarás los detalles de tu próxima visita.
          </p>
        </td>
      </tr>

      <!-- DETALLES -->
      <tr>
        <td style="padding:20px 40px 24px;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0"
                 style="background-color:rgba(255,255,255,0.03);
                        border:1px solid rgba(212,175,55,0.18);
                        border-radius:10px;overflow:hidden;">
            ${_fila("📅", "Fecha", r.fecha)}
            ${_fila("🕐", "Hora de entrada", r.hora)}
            ${_fila("👥", "Personas", r.personas + (Number(r.personas) === 1 ? " persona" : " personas"))}
            ${_fila("📞", "Teléfono", r.telefono || "—")}
            ${mesaFila}
          </table>
        </td>
      </tr>

      <!-- NOTA + CTA -->
      <tr>
        <td style="padding:0 40px 32px;text-align:center;">
          <p style="margin:0 0 22px;font-size:13px;color:rgba(255,255,255,0.35);
                    line-height:1.7;font-family:Arial,sans-serif;">
            Si necesitas modificar o cancelar tu reservación, comunícate con<br>
            nosotros con al menos 24 horas de anticipación.
          </p>
          <a href="tel:+525512345678"
             style="display:inline-block;background-color:#d4af37;
                    color:#1e0509;font-size:13px;font-weight:bold;
                    padding:13px 30px;border-radius:999px;text-decoration:none;
                    letter-spacing:1px;font-family:Arial,sans-serif;">
            📞 &nbsp;+52 55 1234 5678
          </a>
        </td>
      </tr>

      <!-- FOOTER -->
      <tr>
        <td style="background-color:#310a11;padding:22px 40px;text-align:center;
                   border-top:1px solid rgba(212,175,55,0.12);">
          <p style="margin:0 0 4px;color:#d4af37;font-size:13px;
                    letter-spacing:1px;font-family:Arial,sans-serif;">Brasa Imperial</p>
          <p style="margin:0 0 4px;color:rgba(255,255,255,0.3);font-size:11px;
                    font-family:Arial,sans-serif;">
            Av. Presidente Masaryk 123, Polanco, CDMX
          </p>
          <p style="margin:0;color:rgba(255,255,255,0.2);font-size:11px;
                    font-family:Arial,sans-serif;">
            © 2026 Brasa Imperial · Todos los derechos reservados
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body></html>`;
  }

  // ─── TEMPLATE: correo de resumen de órdenes ───────────────────────
  function construirEmailOrden(nombre, ordenes) {
    const totalGlobal = ordenes.reduce((s, o) => s + (o.total || 0), 0);

    const filasOrdenes = ordenes
      .map((orden, oi) => {
        const src = orden.resumenItems || orden.items || [];
        const filaItems = src
          .map(
            (it) => `
        <tr>
          <td style="padding:10px 16px;border-bottom:1px solid rgba(255,255,255,0.05);
                     color:rgba(255,255,255,0.8);font-size:13px;font-family:Arial,sans-serif;">
            ${it.nombre}${it.cantidad > 1
                ? `&nbsp;<span style="color:#d4af37;font-size:11px;">×${it.cantidad}</span>`
                : ""
              }
          </td>
          <td style="padding:10px 16px;border-bottom:1px solid rgba(255,255,255,0.05);
                     color:rgba(255,255,255,0.4);font-size:12px;font-family:Arial,sans-serif;">
            ${it.categoria}
          </td>
          <td style="padding:10px 16px;border-bottom:1px solid rgba(255,255,255,0.05);
                     color:#d4af37;font-size:13px;font-weight:bold;text-align:right;
                     font-family:Arial,sans-serif;">
            $${it.subtotal || it.precio}
          </td>
        </tr>`,
          )
          .join("");

        return `
        <tr>
          <td colspan="3"
              style="padding:14px 16px 6px;background-color:rgba(212,175,55,0.07);">
            <span style="color:rgba(255,255,255,0.35);font-size:11px;
                         font-family:Arial,sans-serif;letter-spacing:1px;
                         text-transform:uppercase;">
              Orden #${oi + 1} — ${orden.fecha}
            </span>
          </td>
        </tr>
        ${filaItems}
        <tr>
          <td colspan="3"
              style="padding:10px 16px 18px;text-align:right;
                     background-color:rgba(212,175,55,0.04);
                     border-bottom:2px solid rgba(212,175,55,0.15);">
            <span style="color:rgba(255,255,255,0.45);font-size:12px;
                         font-family:Arial,sans-serif;">Subtotal:</span>
            <span style="color:#d4af37;font-size:14px;font-weight:bold;
                         margin-left:10px;font-family:Arial,sans-serif;">
              $${orden.total}
            </span>
          </td>
        </tr>`;
      })
      .join("");

    return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Resumen de Órdenes — Brasa Imperial</title>
</head>
<body style="margin:0;padding:0;background-color:#0d0204;">
<table width="100%" cellpadding="0" cellspacing="0" border="0"
       style="background-color:#0d0204;padding:40px 20px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" border="0"
           style="max-width:600px;width:100%;background-color:#1e0509;
                  border-radius:12px;overflow:hidden;
                  border:1px solid rgba(212,175,55,0.4);">

      <!-- HEADER -->
      <tr>
        <td style="background-color:#4b0f1a;padding:36px 40px;
                   text-align:center;border-bottom:2px solid #d4af37;">
          <p style="margin:0 0 8px;color:#d4af37;font-size:11px;letter-spacing:4px;
                    text-transform:uppercase;font-family:Arial,sans-serif;">
            ⭐⭐ Guía Michelin
          </p>
          <h1 style="margin:0;color:#d4af37;font-size:28px;font-weight:normal;
                     letter-spacing:4px;font-family:Georgia,serif;">
            BRASA IMPERIAL
          </h1>
          <p style="margin:8px 0 0;color:rgba(255,255,255,0.4);font-size:12px;
                    letter-spacing:1px;font-family:Arial,sans-serif;">
            Cocina brasileña de alta experiencia
          </p>
        </td>
      </tr>

      <!-- SALUDO -->
      <tr>
        <td style="padding:32px 40px 8px;">
          <p style="margin:0 0 4px;font-size:14px;color:rgba(255,255,255,0.5);
                    font-family:Arial,sans-serif;">Estimado/a,</p>
          <h2 style="margin:0 0 16px;color:#d4af37;font-size:22px;font-weight:normal;
                     font-family:Georgia,serif;">${nombre}</h2>
          <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.6);
                    line-height:1.7;font-family:Arial,sans-serif;">
            A continuación te presentamos el resumen completo de tus órdenes
            en <strong style="color:#d4af37;">Brasa Imperial</strong>.
            Ha sido un placer atenderte.
          </p>
        </td>
      </tr>

      <!-- TABLA DE ÓRDENES -->
      <tr>
        <td style="padding:20px 40px;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0"
                 style="background-color:rgba(255,255,255,0.03);
                        border:1px solid rgba(212,175,55,0.18);
                        border-radius:10px;overflow:hidden;">
            <tr style="background-color:#4b0f1a;">
              <th style="padding:12px 16px;color:#d4af37;font-size:11px;letter-spacing:2px;
                         text-transform:uppercase;text-align:left;
                         font-family:Arial,sans-serif;font-weight:600;">Platillo</th>
              <th style="padding:12px 16px;color:#d4af37;font-size:11px;letter-spacing:2px;
                         text-transform:uppercase;text-align:left;
                         font-family:Arial,sans-serif;font-weight:600;">Categoría</th>
              <th style="padding:12px 16px;color:#d4af37;font-size:11px;letter-spacing:2px;
                         text-transform:uppercase;text-align:right;
                         font-family:Arial,sans-serif;font-weight:600;">Precio</th>
            </tr>
            ${filasOrdenes}
          </table>
        </td>
      </tr>

      <!-- TOTAL GLOBAL -->
      <tr>
        <td style="padding:0 40px 32px;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0"
                 style="background-color:rgba(212,175,55,0.08);
                        border:1px solid rgba(212,175,55,0.3);
                        border-radius:10px;">
            <tr>
              <td style="padding:18px 24px;">
                <span style="color:rgba(255,255,255,0.55);font-size:13px;
                             font-family:Arial,sans-serif;">
                  Total general
                  (${ordenes.length} orden${ordenes.length !== 1 ? "es" : ""})
                </span>
              </td>
              <td style="padding:18px 24px;text-align:right;">
                <span style="color:#d4af37;font-size:24px;font-weight:bold;
                             font-family:Georgia,serif;">
                  $${totalGlobal}
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- FOOTER -->
      <tr>
        <td style="background-color:#310a11;padding:22px 40px;text-align:center;
                   border-top:1px solid rgba(212,175,55,0.12);">
          <p style="margin:0 0 4px;color:#d4af37;font-size:13px;
                    letter-spacing:1px;font-family:Arial,sans-serif;">Brasa Imperial</p>
          <p style="margin:0 0 4px;color:rgba(255,255,255,0.3);font-size:11px;
                    font-family:Arial,sans-serif;">
            Av. Presidente Masaryk 123, Polanco, CDMX
          </p>
          <p style="margin:0;color:rgba(255,255,255,0.2);font-size:11px;
                    font-family:Arial,sans-serif;">
            © 2026 Brasa Imperial · Todos los derechos reservados
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body></html>`;
  }

  // ─── ENVÍO GENÉRICO VÍA EMAILJS ───────────────────────────────────
  async function enviarEmail({ to_email, to_name, subject, html_content }) {
    // Esperar hasta 3s a que el SDK cargue (por si la red es lenta)
    let intentos = 0;
    while (typeof emailjs === "undefined" && intentos < 30) {
      await new Promise((r) => setTimeout(r, 100));
      intentos++;
    }

    if (typeof emailjs === "undefined") {
      toast("⚠ EmailJS no pudo cargarse. Verifica tu conexión.");
      return false;
    }

    // Init lazy: si por algún motivo onload no corrió aún
    if (!window._emailjsReady && EMAILJS_PUBLIC_KEY !== "TU_PUBLIC_KEY") {
      emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
      window._emailjsReady = true;
    }

    if (EMAILJS_PUBLIC_KEY === "TU_PUBLIC_KEY") {
      toast("⚠ Configura las credenciales de EmailJS en admin.js");
      return false;
    }

    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        to_email,
        to_name,
        subject,
        html_content,
      });
      return true;
    } catch (e) {
      console.error("[EmailJS]", e);
      toast("Error al enviar: " + (e.text || e.message || "revisa la consola"));
      return false;
    }
  }

  // ─── TOAST ───────────────────────────────────────────────────────
  function toast(msg) {
    const t = $("toast");
    if (!t) {
      console.log(msg);
      return;
    }
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2800);
  }

  // ─── TABS ────────────────────────────────────────────────────────
  function cambiarTab(tab, evt) {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    document
      .querySelectorAll(".tab-content")
      .forEach((c) => c.classList.remove("active"));
    $("tab-" + tab).classList.add("active");
    if (evt && evt.currentTarget) evt.currentTarget.classList.add("active");
    else {
      const btn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
      if (btn) btn.classList.add("active");
    }
  }
  window.cambiarTab = cambiarTab;

  // ════════════════════════════════════════════════════════════════
  // TAB 1 — RESERVACIONES
  // ════════════════════════════════════════════════════════════════
  async function renderReservaciones() {
    const lista = await window.BrasaDB.getAll("reservaciones");
    const tbody = $("tbody-reservas");
    const empty = $("empty-reservas");
    const tabla = $("tabla-reservas");

    $("contador-res").textContent =
      `${lista.length} reservación${lista.length !== 1 ? "es" : ""}`;

    if (lista.length === 0) {
      tbody.innerHTML = "";
      empty.style.display = "block";
      tabla.style.display = "none";
      return;
    }

    empty.style.display = "none";
    tabla.style.display = "table";

    tbody.innerHTML = lista
      .map(
        (r, i) => `
      <tr>
        <td style="color:rgba(255,255,255,0.35);font-size:12px;">#${i + 1}</td>
        <td>${r.nombre || r.usuario || "—"}</td>
        <td>${r.telefono || "—"}</td>
        <td>${r.fecha}</td>
        <td>${r.hora}</td>
        <td>${r.personas} ${r.personas == 1 ? "persona" : "personas"}</td>
        <td>${r.mesa
            ? `<span class="badge-mesa">Mesa ${r.mesa}</span>`
            : '<span style="color:rgba(255,255,255,0.25);font-size:12px;">—</span>'
          }</td>
        <td><span class="badge badge-${r.estado}">${r.estado}</span></td>
        <td>
          <div class="acciones">
            ${r.estado !== "confirmada" ? `<button class="btn-accion btn-confirmar-res" onclick="cambiarEstado(${r.id}, 'confirmada')">✓ Confirmar</button>` : ""}
            ${r.estado !== "rechazada" ? `<button class="btn-accion btn-rechazar-res"  onclick="cambiarEstado(${r.id}, 'rechazada')">✕ Rechazar</button>` : ""}
            <button class="btn-accion btn-editar-res"   onclick="abrirEdicion(${r.id})">✎ Editar</button>
            <button class="btn-accion btn-asignar-mesa" onclick="abrirModalMesa(${r.id})">🪑 ${r.mesa ? "Cambiar Mesa" : "Asignar Mesa"}</button>
            <button class="btn-accion btn-eliminar-res" onclick="eliminarReserva(${r.id})">🗑 Eliminar</button>
          </div>
        </td>
      </tr>`,
      )
      .join("");
  }

  async function cambiarEstado(id, nuevoEstado) {
    await window.BrasaDB.update("reservaciones", id, { estado: nuevoEstado });
    await renderReservaciones();

    if (nuevoEstado === "confirmada") {
      const reservas = await window.BrasaDB.getAll("reservaciones");
      const r = reservas.find((x) => Number(x.id) === Number(id));

      console.log("[DEBUG] Reservación encontrada:", r); // ← agrega esto
      console.log("[DEBUG] Email del cliente:", r?.email);
      if (r && r.email) {
        toast("Enviando correo de confirmación…");
        const ok = await enviarEmail({
          to_email: r.email,
          to_name: r.nombre,
          subject: "✅ Reservación confirmada — Brasa Imperial",
          html_content: construirEmailConfirmacion(r),
        });
        toast(
          ok
            ? `✅ Confirmada y correo enviado a ${r.email}`
            : "✓ Reservación confirmada (correo no enviado)",
        );
      } else {
        toast("Reservación confirmada ✓ (cliente sin email registrado)");
      }
    } else {
      toast("Reservación rechazada ✕");
    }
  }
  window.cambiarEstado = cambiarEstado;

  async function eliminarReserva(id) {
    if (!confirm("¿Eliminar esta reservación?")) return;
    await window.BrasaDB.remove("reservaciones", id);
    await renderReservaciones();
    toast("Reservación eliminada");
  }
  window.eliminarReserva = eliminarReserva;

  async function abrirEdicion(id) {
    const lista = await window.BrasaDB.getAll("reservaciones");
    const r = lista.find((x) => Number(x.id) === Number(id));
    if (!r) return;
    $("edit-id").value = r.id;

    const mesesMap = {
      enero: "01",
      febrero: "02",
      marzo: "03",
      abril: "04",
      mayo: "05",
      junio: "06",
      julio: "07",
      agosto: "08",
      septiembre: "09",
      octubre: "10",
      noviembre: "11",
      diciembre: "12",
    };
    let fechaISO = "";
    const m = r.fecha.match(/^(\d+) de (\w+) de (\d{4})$/);
    if (m)
      fechaISO = `${m[3]}-${mesesMap[m[2]] || "01"}-${m[1].padStart(2, "0")}`;

    const hoy = new Date().toISOString().split("T")[0];
    $("edit-fecha").min = hoy;
    $("edit-fecha").value = fechaISO;
    $("edit-hora").value = r.hora || "";
    $("edit-personas").value = String(r.personas);
    $("edit-estado").value = r.estado;
    $("modal-edicion").classList.add("visible");
  }
  window.abrirEdicion = abrirEdicion;

  function cerrarModal() {
    $("modal-edicion").classList.remove("visible");
  }
  window.cerrarModal = cerrarModal;

  async function guardarEdicion() {
    const id = Number($("edit-id").value);
    const fechaVal = $("edit-fecha").value;
    const cambios = {};

    if (fechaVal) {
      const [a, m, d] = fechaVal.split("-");
      const meses = [
        "enero",
        "febrero",
        "marzo",
        "abril",
        "mayo",
        "junio",
        "julio",
        "agosto",
        "septiembre",
        "octubre",
        "noviembre",
        "diciembre",
      ];
      cambios.fecha = `${parseInt(d)} de ${meses[parseInt(m) - 1]} de ${a}`;
    }
    if ($("edit-hora").value) cambios.hora = $("edit-hora").value;
    if ($("edit-personas").value) cambios.personas = $("edit-personas").value;
    cambios.estado = $("edit-estado").value;

    await window.BrasaDB.update("reservaciones", id, cambios);
    cerrarModal();
    await renderReservaciones();
    toast("Reservación actualizada ✓");
  }
  window.guardarEdicion = guardarEdicion;

  // ════════════════════════════════════════════════════════════════
  // ASIGNAR MESA (modal)
  // ════════════════════════════════════════════════════════════════
  async function abrirModalMesa(resId) {
    $("asignar-res-id").value = resId;
    await renderMesasMini();
    $("modal-mesa").classList.add("visible");
  }
  window.abrirModalMesa = abrirModalMesa;

  function cerrarModalMesa() {
    $("modal-mesa").classList.remove("visible");
  }
  window.cerrarModalMesa = cerrarModalMesa;

  async function renderMesasMini() {
    const mesas = await getMesas();
    const grid = $("mesas-grid-mini");
    const resId = Number($("asignar-res-id").value);
    const reservas = await window.BrasaDB.getAll("reservaciones");
    const resActual = reservas.find((r) => Number(r.id) === resId);
    const mesaActual = resActual ? resActual.mesa : null;

    grid.innerHTML = mesas
      .map((m) => {
        const esActual = m.num === mesaActual;
        const esLibre = m.estado === "libre" || esActual;
        const cls = esActual ? "actual" : m.estado;
        return `
        <div class="mesa-mini ${cls}"
             onclick="${esLibre ? `asignarMesa(${m.num})` : ""}"
             title="${esLibre ? (esActual ? "Mesa asignada actualmente" : "Asignar esta mesa") : "Mesa no disponible"}">
          <div class="mesa-mini-num">${m.num}</div>
          <div style="font-size:9px;">${esActual ? "actual" : m.estado}</div>
        </div>`;
      })
      .join("");
  }

  async function asignarMesa(numMesa) {
    const resId = Number($("asignar-res-id").value);
    const reservas = await window.BrasaDB.getAll("reservaciones");
    const r = reservas.find((x) => Number(x.id) === resId);
    if (!r) return;

    const mesas = await getMesas();
    // Liberar mesa anterior
    if (r.mesa) {
      const ant = mesas.find((m) => m.num === r.mesa);
      if (ant) ant.estado = "libre";
    }
    // Asignar nueva
    const nueva = mesas.find((m) => m.num === numMesa);
    if (nueva) nueva.estado = "reservada";
    await setMesas(mesas);
    await window.BrasaDB.update("reservaciones", resId, { mesa: numMesa });
    cerrarModalMesa();
    await renderReservaciones();
    await renderMesas();
    toast(`Mesa ${numMesa} asignada a la reservación ✓`);
  }
  window.asignarMesa = asignarMesa;

  // ════════════════════════════════════════════════════════════════
  // TAB 2 — MENÚ (CRUD)
  // ════════════════════════════════════════════════════════════════
  async function renderMenuCat(cat) {
    const lista = await window.MenuData.getCategoria(cat);
    const grid = $("grid-" + cat);
    const cnt = $("cnt-" + cat);
    if (cnt)
      cnt.textContent = `${lista.length} elemento${lista.length !== 1 ? "s" : ""}`;

    const cards = lista
      .map(
        (item, i) => `
      <div class="menu-item" id="mcard-${cat}-${i}">
        <div class="menu-item-titulo">${item.nombre}</div>
        <img class="menu-item-img"
             src="${item.img || FB_IMG}" alt="${item.nombre}"
             onerror="this.src='${FB_IMG}'">
        <div class="menu-item-desc">${item.desc || ""}</div>
        <div class="admin-card-footer">
          <div class="menu-item-precio">$${item.precio}</div>
          <div class="admin-card-btns">
            <button class="btn-card-edit" onclick="editarCard('${cat}',${i})">✎ Editar</button>
            <button class="btn-card-del"  onclick="eliminarCard('${cat}',${i})">🗑</button>
          </div>
        </div>
      </div>`,
      )
      .join("");

    const placeholder = `
      <div class="menu-item menu-item-add">
        <div class="add-img-zone">📷</div>
        <input  class="add-input add-titulo"  id="add-${cat}-nombre"  placeholder="Nombre del platillo…">
        <input  class="add-input add-img-url" id="add-${cat}-img"     placeholder="URL de imagen…">
        <textarea class="add-input add-desc"  id="add-${cat}-desc"    placeholder="Descripción…"></textarea>
        <div class="add-precio-wrap">
          <input class="add-input add-precio" id="add-${cat}-precio" type="number" placeholder="Precio $" min="1">
          <button class="btn-card-agregar" onclick="agregarCard('${cat}')">+ Agregar</button>
        </div>
      </div>`;

    grid.innerHTML = cards + placeholder;
  }

  async function agregarCard(cat) {
    const nombre = $(`add-${cat}-nombre`).value.trim();
    const img = $(`add-${cat}-img`).value.trim();
    const desc = $(`add-${cat}-desc`).value.trim();
    const precio = parseInt($(`add-${cat}-precio`).value);
    if (!nombre || !precio || precio < 1) {
      toast("Completa al menos el nombre y el precio");
      return;
    }
    const lista = await window.MenuData.getCategoria(cat);
    lista.push({ nombre, precio, desc, img: img || FB_IMG });
    await window.MenuData.setCategoria(cat, lista);
    await renderMenuCat(cat);
    toast(`"${nombre}" agregado ✓`);
  }
  window.agregarCard = agregarCard;

  async function editarCard(cat, idx) {
    const lista = await window.MenuData.getCategoria(cat);
    const item = lista[idx];
    const card = $(`mcard-${cat}-${idx}`);
    card.classList.add("edit-mode");
    const safeNombre = (item.nombre || "").replace(/"/g, "&quot;");
    const safeImg = (item.img || "").replace(/"/g, "&quot;");
    card.innerHTML = `
      <div style="padding:14px 18px 10px;">
        <input    class="card-edit-input"            id="edit-${cat}-${idx}-nombre"  value="${safeNombre}" placeholder="Nombre">
        <input    class="card-edit-input"            id="edit-${cat}-${idx}-img"     value="${safeImg}"    placeholder="URL imagen">
        <textarea class="card-edit-input card-edit-area" id="edit-${cat}-${idx}-desc" placeholder="Descripción">${item.desc || ""}</textarea>
      </div>
      <div class="admin-card-footer">
        <input class="card-edit-input" id="edit-${cat}-${idx}-precio"
               type="number" value="${item.precio}" placeholder="Precio $"
               style="width:90px;margin:0;">
        <div class="admin-card-btns">
          <button class="btn-card-save"   onclick="guardarCard('${cat}',${idx})">💾 Guardar</button>
          <button class="btn-card-cancel" onclick="renderMenuCat('${cat}')">✕ Cancelar</button>
        </div>
      </div>`;
  }
  window.editarCard = editarCard;
  window.renderMenuCat = renderMenuCat; // para botón cancelar

  async function guardarCard(cat, idx) {
    const nombre = $(`edit-${cat}-${idx}-nombre`).value.trim();
    const img = $(`edit-${cat}-${idx}-img`).value.trim();
    const desc = $(`edit-${cat}-${idx}-desc`).value.trim();
    const precio = parseInt($(`edit-${cat}-${idx}-precio`).value);
    if (!nombre || !precio || precio < 1) {
      toast("Completa nombre y precio válidos");
      return;
    }
    const lista = await window.MenuData.getCategoria(cat);
    lista[idx] = { nombre, precio, desc, img: img || FB_IMG };
    await window.MenuData.setCategoria(cat, lista);
    await renderMenuCat(cat);
    toast(`"${nombre}" actualizado ✓`);
  }
  window.guardarCard = guardarCard;

  async function eliminarCard(cat, idx) {
    const lista = await window.MenuData.getCategoria(cat);
    const nombre = lista[idx].nombre;
    if (!confirm(`¿Eliminar "${nombre}"?`)) return;
    lista.splice(idx, 1);
    await window.MenuData.setCategoria(cat, lista);
    await renderMenuCat(cat);
    toast(`"${nombre}" eliminado`);
  }
  window.eliminarCard = eliminarCard;

  // ════════════════════════════════════════════════════════════════
  // TAB 3 — MESAS (checklist)
  // ════════════════════════════════════════════════════════════════
  async function getMesas() {
    let mesas = await window.BrasaDB.getAll("mesas");
    if (!mesas || mesas.length === 0) {
      mesas = [];
      for (let i = 1; i <= TOTAL_MESAS; i++)
        mesas.push({ id: i, num: i, estado: "libre" });
      await window.BrasaDB.setAll("mesas", mesas);
    }
    // Ordenar por número
    mesas.sort((a, b) => a.num - b.num);
    return mesas;
  }

  async function setMesas(arr) {
    await window.BrasaDB.setAll("mesas", arr);
  }

  async function renderMesas() {
    const mesas = await getMesas();
    const reservas = await window.BrasaDB.getAll("reservaciones");
    const grid = $("mesas-grid");
    const libres = mesas.filter((m) => m.estado === "libre").length;
    const ocupadas = mesas.filter((m) => m.estado === "ocupada").length;
    const reservadas = mesas.filter((m) => m.estado === "reservada").length;

    $("resumen-mesas").textContent =
      `${libres} libres · ${ocupadas} ocupadas · ${reservadas} reservadas`;

    grid.innerHTML = mesas
      .map((m) => {
        const resAsignada = reservas.find((r) => r.mesa === m.num);
        const infoExtra = resAsignada
          ? `<div class="mesa-extra-info">${resAsignada.fecha.split(" de ").slice(0, 2).join(" de ")}</div>`
          : "";
        return `
        <div class="mesa-card ${m.estado}" onclick="ciclarMesa(${m.num})"
             title="Clic para cambiar estado${resAsignada ? " · Reservación: " + resAsignada.fecha : ""}">
          <div class="mesa-icono">${ICONOS_MESA[m.estado]}</div>
          <div class="mesa-num">${m.num}</div>
          <div style="font-size:10px;letter-spacing:1px;text-transform:uppercase;">${m.estado}</div>
          ${infoExtra}
        </div>`;
      })
      .join("");
  }

  async function ciclarMesa(num) {
    const mesas = await getMesas();
    const m = mesas.find((x) => x.num === num);
    if (!m) return;
    const idx = ESTADOS_CICLO.indexOf(m.estado);
    m.estado = ESTADOS_CICLO[(idx + 1) % ESTADOS_CICLO.length];
    await setMesas(mesas);
    await renderMesas();
    toast(`Mesa ${num} → ${m.estado}`);
  }
  window.ciclarMesa = ciclarMesa;

  // ════════════════════════════════════════════════════════════════
  // TAB 4 — ÓRDENES POR CLIENTE
  // ════════════════════════════════════════════════════════════════
  async function poblarFiltroClientes() {
    const lista = await window.BrasaDB.getAll("ordenes_historial");
    const select = $("filtro-cliente");
    if (!select) return;
    const actual = select.value;
    const clientes = [
      ...new Set(lista.map((o) => o.usuario).filter(Boolean)),
    ].sort();
    select.innerHTML = '<option value="">— Todos los clientes —</option>';
    clientes.forEach((c) => {
      const op = document.createElement("option");
      op.value = c;
      op.textContent = c;
      if (c === actual) op.selected = true;
      select.appendChild(op);
    });
  }

  async function renderOrdenes() {
    const todos = await window.BrasaDB.getAll("ordenes_historial");
    const filtro = $("filtro-cliente")?.value || "";
    const lista = filtro ? todos.filter((o) => o.usuario === filtro) : todos;
    const tbody = $("tbody-ordenes");
    const empty = $("empty-ordenes");
    const tabla = $("tabla-ordenes");
    const contador = $("contador-ordenes");

    await poblarFiltroClientes();

    const totalOrdenes = lista.length;
    const totalImporte = lista.reduce((s, o) => s + (o.total || 0), 0);
    contador.textContent = filtro
      ? `${totalOrdenes} orden${totalOrdenes !== 1 ? "es" : ""} · $${totalImporte} total`
      : `${todos.length} orden${todos.length !== 1 ? "es" : ""}`;

    if (lista.length === 0) {
      tbody.innerHTML = "";
      empty.style.display = "block";
      tabla.style.display = "none";
      return;
    }

    empty.style.display = "none";
    tabla.style.display = "table";

    let filas = "";
    lista.forEach((orden, oi) => {
      const totalFilas = orden.items.length + 2; // items + fila total + fila spacer
      orden.items.forEach((item, ii) => {
        filas += `<tr class="fila-orden" data-orden-id="${orden.id}">
          ${ii === 0
            ? `<td rowspan="${orden.items.length + 2}" style="vertical-align:top;padding-top:14px;text-align:center;">
                   <input type="checkbox" class="chk-orden chk-orden-item" data-orden-id="${orden.id}" onchange="toggleSeleccionOrden(this)">
                 </td>
                 <td rowspan="${orden.items.length}" style="color:rgba(255,255,255,0.35);font-size:12px;vertical-align:top;padding-top:16px;">#${oi + 1}</td>
                 <td rowspan="${orden.items.length}" style="vertical-align:top;padding-top:16px;font-weight:600;">${orden.usuario || "—"}</td>
                 <td rowspan="${orden.items.length}" style="vertical-align:top;padding-top:16px;color:rgba(255,255,255,0.55);">${orden.telefono || "—"}</td>
                 <td rowspan="${orden.items.length}" style="vertical-align:top;padding-top:16px;font-size:12px;color:rgba(255,255,255,0.5);">${orden.fecha}</td>
                 <td rowspan="${orden.items.length}" style="vertical-align:top;padding-top:16px;font-size:12px;color:rgba(255,255,255,0.45);">${orden.reservaInfo || "—"}</td>`
            : ""
          }
          <td>${item.nombre}</td>
          <td><span class="cat-badge">${item.categoria}</span></td>
          <td style="color:var(--gold);font-weight:600;">$${item.precio}</td>
        </tr>`;
      });
      filas += `
        <tr class="fila-orden" data-orden-id="${orden.id}" style="background:rgba(212,175,55,0.04);">
          <td colspan="8" style="text-align:right;padding:10px 16px;border-bottom:2px solid rgba(212,175,55,0.12);">
            <span class="total-label">Total orden:</span>
            <span class="total-valor">$${orden.total}</span>
          </td>
        </tr>
        <tr class="fila-orden" data-orden-id="${orden.id}"><td colspan="9" style="height:6px;"></td></tr>`;
    });

    tbody.innerHTML = filas;
  }
  window.renderOrdenes = renderOrdenes;

  // ─── SELECCIÓN DE ÓRDENES ────────────────────────────────────────
  function toggleSeleccionOrden(chk) {
    const id = chk.dataset.ordenId;
    const marcado = chk.checked;
    // Marcar/desmarcar visualmente todas las filas de esa orden
    document.querySelectorAll(`.fila-orden[data-orden-id="${id}"]`).forEach((tr) => {
      tr.classList.toggle("orden-seleccionada", marcado);
    });
    // Actualizar estado del checkbox "seleccionar todas"
    const todos = document.querySelectorAll(".chk-orden-item");
    const marcados = document.querySelectorAll(".chk-orden-item:checked");
    const chkTodas = $("chk-todas-ordenes");
    if (chkTodas) {
      chkTodas.indeterminate = marcados.length > 0 && marcados.length < todos.length;
      chkTodas.checked = marcados.length === todos.length && todos.length > 0;
    }
  }
  window.toggleSeleccionOrden = toggleSeleccionOrden;

  function toggleSeleccionTodas(chk) {
    const marcado = chk.checked;
    document.querySelectorAll(".chk-orden-item").forEach((c) => {
      c.checked = marcado;
      const id = c.dataset.ordenId;
      document.querySelectorAll(`.fila-orden[data-orden-id="${id}"]`).forEach((tr) => {
        tr.classList.toggle("orden-seleccionada", marcado);
      });
    });
  }
  window.toggleSeleccionTodas = toggleSeleccionTodas;

  // ─── ELIMINAR FACTURA ────────────────────────────────────────────
  async function eliminarFactura() {
    const seleccionados = [
      ...new Set(
        [...document.querySelectorAll(".chk-orden-item:checked")].map(
          (c) => c.dataset.ordenId,
        ),
      ),
    ];

    if (seleccionados.length === 0) {
      toast("Selecciona al menos una factura para eliminar");
      return;
    }

    if (
      !confirm(
        `¿Eliminar ${seleccionados.length} factura(s) seleccionada(s)?\nEsta acción no se puede deshacer.`,
      )
    )
      return;

    const todos = await window.BrasaDB.getAll("ordenes_historial");
    const restantes = todos.filter(
      (o) => !seleccionados.includes(String(o.id)),
    );
    await window.BrasaDB.setAll("ordenes_historial", restantes);
    const chkTodas = $("chk-todas-ordenes");
    if (chkTodas) { chkTodas.checked = false; chkTodas.indeterminate = false; }
    await renderOrdenes();
    toast(`${seleccionados.length} factura(s) eliminada(s) ✓`);
  }
  window.eliminarFactura = eliminarFactura;

  // ─── ELIMINAR FACTURA (ÓRDENES DEL CLIENTE SELECCIONADO) ────────
  async function eliminarFactura() {
    const filtro = $("filtro-cliente")?.value || "";

    if (!filtro) {
      toast("Selecciona un cliente específico para eliminar sus órdenes");
      return;
    }

    const todos = await window.BrasaDB.getAll("ordenes_historial");
    const delCliente = todos.filter((o) => o.usuario === filtro);

    if (delCliente.length === 0) {
      toast("Este cliente no tiene órdenes registradas");
      return;
    }

    if (
      !confirm(
        `¿Eliminar las ${delCliente.length} orden(es) de "${filtro}"?\nEsta acción no se puede deshacer.`,
      )
    )
      return;

    const restantes = todos.filter((o) => o.usuario !== filtro);
    await window.BrasaDB.setAll("ordenes_historial", restantes);
    await renderOrdenes();
    toast(`Órdenes de "${filtro}" eliminadas ✓`);
  }
  window.eliminarFactura = eliminarFactura;

  async function enviarCorreo() {
    const filtro = $("filtro-cliente")?.value || "";
    if (!filtro) {
      toast("Selecciona un cliente específico para enviar el correo");
      return;
    }

    const todos = await window.BrasaDB.getAll("ordenes_historial");
    const lista = todos.filter((o) => o.usuario === filtro);
    if (lista.length === 0) {
      toast("Este cliente no tiene órdenes");
      return;
    }

    // Buscar email: primero en reservaciones (tiene el campo email), luego en usuarios
    const [reservas, usuarios] = await Promise.all([
      window.BrasaDB.getAll("reservaciones"),
      window.BrasaDB.getAll("usuarios"),
    ]);
    const resInfo = reservas.find(
      (r) => (r.usuario === filtro || r.nombre === filtro) && r.email,
    );
    const userInfo = usuarios.find((u) => u.nombre === filtro && u.email);
    const email = resInfo?.email || userInfo?.email || "";

    if (!email) {
      toast(
        "No se encontró el correo del cliente (debe tener una reservación con email)",
      );
      return;
    }

    toast("Enviando resumen de órdenes…");
    const ok = await enviarEmail({
      to_email: email,
      to_name: filtro,
      subject: `🍽 Tu historial de órdenes — Brasa Imperial`,
      html_content: construirEmailOrden(filtro, lista),
    });
    if (ok) toast(`✅ Correo enviado a ${email}`);
  }
  window.enviarCorreo = enviarCorreo;

  // ════════════════════════════════════════════════════════════════
  // CERRAR SESIÓN
  // ════════════════════════════════════════════════════════════════
  async function cerrarSesionAdmin() {
    await window.BrasaAuth.cerrarSesion();
    window.location.href = "reservaciones.html";
  }
  window.cerrarSesionAdmin = cerrarSesionAdmin;

  // ════════════════════════════════════════════════════════════════
  // INIT
  // ════════════════════════════════════════════════════════════════
  document.addEventListener("DOMContentLoaded", async () => {
    // Esperar a que Firebase esté listo antes de cargar cualquier dato
    if (window.BrasaDB && window.BrasaDB.ready) {
      await window.BrasaDB.ready;
    }
    inicializarEmailJS();
    // Click fuera de modales para cerrarlos
    $("modal-edicion").addEventListener("click", function (e) {
      if (e.target === this) cerrarModal();
    });
    $("modal-mesa").addEventListener("click", function (e) {
      if (e.target === this) cerrarModalMesa();
    });

    await Promise.all([
      renderReservaciones(),
      renderMenuCat("entradas"),
      renderMenuCat("platillos"),
      renderMenuCat("postres"),
      renderMenuCat("bebidas"),
      renderMesas(),
      renderOrdenes(),
    ]);
  });
})();
