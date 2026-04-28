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

    // Mostrar selector de mesa
    const campoMesa = $("campo-mesa");
    if (campoMesa) campoMesa.style.display = "block";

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

    const mesaElegida = window._mesaResSeleccionada || null;

    const nueva = {
      id: Date.now(),
      usuario: usuarioActual || nombre,
      nombre,
      email,
      telefono,
      fecha: fechaTxt,
      hora: HORAS_MAP[horaEntrada] || horaEntrada,
      personas,
      mesa: mesaElegida || null,
      estado: "pendiente",
    };

    try {
      await window.BrasaDB.add("reservaciones", nueva);

      // Marcar mesa como reservada en BD si el usuario eligió una
      if (mesaElegida) {
        const mesas = await window.BrasaDB.getAll("mesas");
        const m = mesas.find((x) => x.num === mesaElegida);
        if (m) {
          m.estado = "reservada";
          await window.BrasaDB.setAll("mesas", mesas);
        }
      }

      const msg = $("success-msg");
      msg.style.display = "block";
      msg.innerHTML = `
        ✅ <strong>¡Reservación confirmada!</strong><br><br>
        👤 ${nombre} · 📞 ${telefono} · ✉ ${email}<br>
        📅 ${fechaTxt}<br>
        🕐 Entrada: ${nueva.hora}<br>
        👥 ${personas} ${personas === "1" ? "persona" : "personas"}<br>
        ${mesaElegida ? `🪑 Mesa <strong>${mesaElegida}</strong><br>` : ""}
        <br>Te esperamos en <strong>Brasa Imperial</strong>.`;

      // Limpiar todos los campos del formulario
      if ($("res-nombre")) $("res-nombre").value = "";
      if ($("res-email")) $("res-email").value = "";
      if ($("res-telefono")) $("res-telefono").value = "";
      $("res-fecha").value = "";
      $("res-hora").value = "";
      $("res-personas").value = "";
      window._mesaResSeleccionada = null;
      if ($("mesa-seleccionada-txt")) $("mesa-seleccionada-txt").textContent = "Ninguna";
      // Limpiar aviso de día y ocultar mensaje tras 6 segundos
      setTimeout(() => {
        msg.style.display = "none";
        const aviso = $("dia-aviso");
        if (aviso) { aviso.className = "dia-aviso"; aviso.textContent = ""; }
      }, 6000);

      evaluarDia();
    } catch (e) {
      alert("Error al guardar la reservación: " + (e.message || e));
    }
  }
  window.confirmarReserva = confirmarReserva;

  // ─── MODAL SELECCIÓN DE MESA (USUARIO) ──────────────────────────
  async function abrirModalMesaRes() {
    await renderMesasMiniRes();
    $("modal-mesa-res").classList.add("visible");
  }
  window.abrirModalMesaRes = abrirModalMesaRes;

  function cerrarModalMesaRes() {
    $("modal-mesa-res").classList.remove("visible");
  }
  window.cerrarModalMesaRes = cerrarModalMesaRes;

  async function renderMesasMiniRes() {
    const raw = await window.BrasaDB.getAll("mesas");
    const lista = (raw && raw.length > 0)
      ? raw
      : Array.from({ length: 20 }, (_, i) => ({ id: i + 1, num: i + 1, estado: "libre" }));
    lista.sort((a, b) => a.num - b.num);

    const grid = $("mesas-grid-mini-res");
    const actual = window._mesaResSeleccionada;

    grid.innerHTML = lista.map((m) => {
      const esActual = m.num === actual;
      const esLibre = m.estado === "libre" || esActual;
      const cls = esActual ? "actual" : m.estado;
      return `
        <div class="mesa-mini ${cls}"
             onclick="${esLibre ? `seleccionarMesaRes(${m.num})` : ""}"
             title="${esLibre ? (esActual ? "Mesa elegida" : "Elegir esta mesa") : "Mesa no disponible"}">
          <div class="mesa-mini-num">${m.num}</div>
          <div style="font-size:9px;">${esActual ? "elegida" : m.estado}</div>
        </div>`;
    }).join("");
  }

  function seleccionarMesaRes(numMesa) {
    window._mesaResSeleccionada = numMesa;
    const txt = $("mesa-seleccionada-txt");
    if (txt) txt.textContent = `Mesa ${numMesa}`;
    cerrarModalMesaRes();
  }
  window.seleccionarMesaRes = seleccionarMesaRes;

  // ─── NAVEGACIÓN ──────────────────────────────────────────────────
  window.irAPerfil = () => {
    window.location.href = "Miperfil.html";
  };
  window.irAOrdenar = () => {
    window.location.href = "Ordenar.html";
  };

  // ─── INIT ────────────────────────────────────────────────────────
  document.addEventListener("DOMContentLoaded", async () => {
    // Esperar a que Firebase esté listo antes de cualquier operación de BD
    if (window.BrasaDB && window.BrasaDB.ready) {
      await window.BrasaDB.ready;
    }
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

  // ─── MODAL SELECCIÓN DE MESA (USUARIO) ──────────────────────────
  async function abrirModalMesaRes() {
    await renderMesasMiniRes();
    $("modal-mesa-res").classList.add("visible");
  }
  window.abrirModalMesaRes = abrirModalMesaRes;

  function cerrarModalMesaRes() {
    $("modal-mesa-res").classList.remove("visible");
  }
  window.cerrarModalMesaRes = cerrarModalMesaRes;

  async function renderMesasMiniRes() {
    const mesas = await window.BrasaDB.getAll("mesas");
    // Si no hay mesas inicializadas, crear 20 libres
    const lista = (mesas && mesas.length > 0)
      ? mesas
      : Array.from({ length: 20 }, (_, i) => ({ id: i + 1, num: i + 1, estado: "libre" }));
    lista.sort((a, b) => a.num - b.num);

    const grid = $("mesas-grid-mini-res");
    const actual = window._mesaResSeleccionada;

    grid.innerHTML = lista.map((m) => {
      const esActual = m.num === actual;
      const esLibre = m.estado === "libre" || esActual;
      const cls = esActual ? "actual" : m.estado;
      return `
        <div class="mesa-mini ${cls}"
             onclick="${esLibre ? `seleccionarMesaRes(${m.num})` : ""}"
             title="${esLibre ? (esActual ? "Mesa elegida" : "Elegir esta mesa") : "Mesa no disponible"}">
          <div class="mesa-mini-num">${m.num}</div>
          <div style="font-size:9px;">${esActual ? "elegida" : m.estado}</div>
        </div>`;
    }).join("");
  }

  function seleccionarMesaRes(numMesa) {
    window._mesaResSeleccionada = numMesa;
    const txt = $("mesa-seleccionada-txt");
    if (txt) txt.textContent = `Mesa ${numMesa}`;
    cerrarModalMesaRes();
  }
  window.seleccionarMesaRes = seleccionarMesaRes;
})();
