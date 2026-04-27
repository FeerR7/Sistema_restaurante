/* ════════════════════════════════════════════════════════════════════
   reservaciones.js
   ────────────────────────────────────────────────────────────────────
   Lógica de la página de reservaciones:
     • Tabs login / registro
     • Login con credenciales o proveedor social
     • Alta de reservación (asíncrona)
     • Aviso de día ocupado / lleno en tiempo real

   Capacidad por día:
     20 mesas × ~4 personas = ~80 lugares máximos por día.
     • libre   : 0–25%
     • medio   : 25–60%
     • ocupado : 60–90%
     • lleno   : ≥90% → reserva bloqueada
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  const TOTAL_MESAS = 20;
  const PERS_PROMEDIO = 4;
  const CAPACIDAD_DIA = TOTAL_MESAS * PERS_PROMEDIO;

  const MESES = [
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

  const HORAS_MAP = {
    "11:00": "11:00 a.m.",
    "12:00": "12:00 p.m.",
    "13:00": "1:00 p.m.",
    "14:00": "2:00 p.m.",
    "15:00": "3:00 p.m.",
    "16:00": "4:00 p.m.",
    "17:00": "5:00 p.m.",
    "18:00": "6:00 p.m.",
    "19:00": "7:00 p.m.",
    "20:00": "8:00 p.m.",
    "21:00": "9:00 p.m.",
    "22:00": "10:00 p.m.",
  };

  let usuarioActual = "";

  // ─── HELPERS ─────────────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);

  function fechaLegible(iso) {
    if (!iso) return "";
    const [a, m, d] = iso.split("-");
    return `${parseInt(d)} de ${MESES[parseInt(m) - 1]} de ${a}`;
  }

  // ─── SESIÓN ──────────────────────────────────────────────────────
  function activarSesion(perfil) {
    usuarioActual = perfil.nombre;
    const panel = $("reserva-panel");
    const badge = $("sesion-badge");
    const sesionTxt = $("sesion-texto");

    if (sesionTxt)
      sesionTxt.textContent =
        perfil.rol === "admin"
          ? "Sesión iniciada como Administrador"
          : `Sesión iniciada como ${perfil.nombre}`;

    panel.classList.add("visible");
    badge.classList.add("visible");

    if ($("btn-mi-perfil")) $("btn-mi-perfil").style.display = "inline-flex";
    if ($("btn-ordenar-btn"))
      $("btn-ordenar-btn").style.display = "inline-flex";
    if (perfil.rol === "admin" && $("btn-admin"))
      $("btn-admin").style.display = "inline-flex";

    // Pre-rellenar nombre/email si están disponibles
    if (perfil.nombre && $("res-nombre") && !$("res-nombre").value)
      $("res-nombre").value = perfil.nombre;
    if (perfil.email && $("res-email") && !$("res-email").value)
      $("res-email").value = perfil.email;

    setTimeout(
      () => panel.scrollIntoView({ behavior: "smooth", block: "start" }),
      100,
    );
  }

  // ─── LOGIN CON PROVEEDOR (único método de acceso) ────────────────
  async function autenticar(proveedor) {
    try {
      const perfil = await window.BrasaAuth.loginProveedor(proveedor);
      activarSesion(perfil);
    } catch (e) {
      alert("Error al acceder con " + proveedor + ": " + (e.message || e));
    }
  }
  window.autenticar = autenticar;

  // ─── AVISO DE DÍA OCUPADO ────────────────────────────────────────
  async function evaluarDia() {
    const fechaInput = $("res-fecha").value;
    const aviso = $("dia-aviso");
    if (!fechaInput || !aviso) {
      if (aviso) {
        aviso.className = "dia-aviso";
        aviso.textContent = "";
      }
      return;
    }
    const fechaTxt = fechaLegible(fechaInput);
    const reservas = await window.BrasaDB.getAll("reservaciones");
    const delDia = reservas.filter(
      (r) => r.fecha === fechaTxt && r.estado !== "rechazada",
    );
    const personasReservadas = delDia.reduce(
      (s, r) => s + Number(r.personas || 0),
      0,
    );
    const ocupacion = personasReservadas / CAPACIDAD_DIA;

    aviso.className = "dia-aviso";
    if (delDia.length === 0) {
      aviso.classList.add("aviso-libre");
      aviso.innerHTML = `🟢 <strong>Día disponible.</strong> Aún no hay reservaciones.`;
    } else if (ocupacion < 0.25) {
      aviso.classList.add("aviso-libre");
      aviso.innerHTML = `🟢 <strong>Día disponible.</strong> ${delDia.length} reservación(es), ${personasReservadas}/${CAPACIDAD_DIA} lugares.`;
    } else if (ocupacion < 0.6) {
      aviso.classList.add("aviso-medio");
      aviso.innerHTML = `🟡 <strong>Día con algunas reservaciones.</strong> ${delDia.length} reservación(es), ${personasReservadas}/${CAPACIDAD_DIA} lugares.`;
    } else if (ocupacion < 0.9) {
      aviso.classList.add("aviso-ocupado");
      aviso.innerHTML = `🟠 <strong>Día ocupado.</strong> Quedan pocos espacios (${personasReservadas}/${CAPACIDAD_DIA} lugares).`;
    } else {
      aviso.classList.add("aviso-lleno");
      aviso.innerHTML = `🔴 <strong>Día lleno.</strong> ${personasReservadas}/${CAPACIDAD_DIA} lugares ocupados. Te sugerimos otra fecha.`;
    }
  }
  window.evaluarDia = evaluarDia;

  // ─── CONFIRMAR RESERVACIÓN ───────────────────────────────────────
  async function confirmarReserva() {
    const nombre = $("res-nombre")
      ? $("res-nombre").value.trim()
      : usuarioActual;
    const email = $("res-email") ? $("res-email").value.trim() : "";
    const telefono = $("res-telefono") ? $("res-telefono").value.trim() : "";
    const fechaInput = $("res-fecha").value;
    const horaEntrada = $("res-hora").value;
    const personas = $("res-personas").value;

    if (!nombre) {
      alert("Por favor ingresa tu nombre completo.");
      return;
    }
    if (!email) {
      alert("Por favor ingresa tu correo electrónico.");
      return;
    }
    if (!telefono) {
      alert("Por favor ingresa tu número de teléfono.");
      return;
    }
    if (!fechaInput) {
      alert("Por favor selecciona una fecha.");
      return;
    }
    if (!horaEntrada) {
      alert("Por favor selecciona la hora de entrada.");
      return;
    }
    if (!personas) {
      alert("Por favor selecciona el número de personas.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      alert("Por favor ingresa un correo válido.");
      return;
    }

    const fechaTxt = fechaLegible(fechaInput);

    // Verificar capacidad
    const reservas = await window.BrasaDB.getAll("reservaciones");
    const delDia = reservas.filter(
      (r) => r.fecha === fechaTxt && r.estado !== "rechazada",
    );
    const personasReservadas = delDia.reduce(
      (s, r) => s + Number(r.personas || 0),
      0,
    );
    if (personasReservadas + Number(personas) > CAPACIDAD_DIA) {
      alert(
        `⚠ Lo sentimos, ese día ya está lleno (${personasReservadas}/${CAPACIDAD_DIA} lugares). Elige otra fecha.`,
      );
      return;
    }

    const nueva = {
      id: Date.now(),
      usuario: usuarioActual || nombre,
      nombre,
      email,
      telefono,
      fecha: fechaTxt,
      hora: HORAS_MAP[horaEntrada] || horaEntrada,
      personas,
      estado: "pendiente",
    };

    try {
      await window.BrasaDB.add("reservaciones", nueva);
      const msg = $("success-msg");
      msg.style.display = "block";
      msg.innerHTML = `
        ✅ <strong>¡Reservación confirmada!</strong><br><br>
        👤 ${nombre} · 📞 ${telefono} · ✉ ${email}<br>
        📅 ${fechaTxt}<br>
        🕐 Entrada: ${nueva.hora}<br>
        👥 ${personas} ${personas === "1" ? "persona" : "personas"}<br><br>
        Te esperamos en <strong>Brasa Imperial</strong>.`;
      evaluarDia();
    } catch (e) {
      alert("Error al guardar la reservación: " + (e.message || e));
    }
  }
  window.confirmarReserva = confirmarReserva;

  // ─── NAVEGACIÓN ──────────────────────────────────────────────────
  window.irAPerfil = () => {
    window.location.href = "Miperfil.html";
  };
  window.irAOrdenar = () => {
    window.location.href = "Ordenar.html";
  };

  // ─── INIT ────────────────────────────────────────────────────────
  document.addEventListener("DOMContentLoaded", () => {
    const inputFecha = $("res-fecha");
    if (inputFecha) {
      const hoy = new Date().toISOString().split("T")[0];
      inputFecha.min = hoy;
      inputFecha.addEventListener("change", evaluarDia);
    }
    if (window.BrasaAuth.estaAutenticado()) {
      activarSesion(window.BrasaAuth.usuarioActual());
    }
  });
})();
