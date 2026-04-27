/* ════════════════════════════════════════════════════════════════════
   auth.js
   ────────────────────────────────────────────────────────────────────
   Sistema de autenticación con control de roles.
   Roles disponibles:
     • 'admin'   → acceso al panel administrador
     • 'usuario' → cliente estándar
     • 'invitado'→ navegando sin sesión

   Si Firebase está activo (BrasaDB.isFirebase() === true), usa
   Firebase Authentication. Si no, usa un sistema local equivalente
   con localStorage (mismo contrato de funciones, todo asíncrono).

   Credenciales de admin por defecto (modo local):
     usuario: admin
     contraseña: admin123
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  // Espera a que BrasaDB esté disponible
  if (!window.BrasaDB) {
    console.error(
      "[Auth] BrasaDB no encontrado. Asegúrate de cargar firebase-config.js antes que auth.js.",
    );
    return;
  }

  // ─── CONFIGURACIÓN ───────────────────────────────────────────────
  const ADMIN_USER = "admin";
  const ADMIN_PASS = "admin123";

  // ─── HELPERS DE SESIÓN ───────────────────────────────────────────
  function guardarSesion(perfil) {
    localStorage.setItem("usuarioActual", perfil.nombre || "");
    localStorage.setItem("rolActual", perfil.rol || "usuario");
    localStorage.setItem("telefonoActual", perfil.telefono || "");
    localStorage.setItem("emailActual", perfil.email || "");
  }

  function leerSesion() {
    return {
      nombre: localStorage.getItem("usuarioActual") || "",
      rol: localStorage.getItem("rolActual") || "invitado",
      telefono: localStorage.getItem("telefonoActual") || "",
      email: localStorage.getItem("emailActual") || "",
    };
  }

  function limpiarSesion() {
    localStorage.removeItem("usuarioActual");
    localStorage.removeItem("rolActual");
    localStorage.removeItem("telefonoActual");
    localStorage.removeItem("emailActual");
  }

  // ─── REGISTRO DE USUARIO ─────────────────────────────────────────
  /**
   * Registra un nuevo usuario.
   * @param {Object} datos - { nombre, telefono, email, password }
   * @returns {Promise<Object>} - perfil del usuario creado
   */
  async function registrar({ nombre, telefono, email = "", password = "" }) {
    if (!nombre || !telefono) {
      throw new Error("Nombre y teléfono son obligatorios.");
    }

    // Si Firebase está activo y hay email/password, crear cuenta real
    if (window.BrasaDB.isFirebase() && email && password) {
      try {
        const auth = window.BrasaDB._getAuth();
        const { createUserWithEmailAndPassword, updateProfile } =
          window.BrasaDB._getModules();
        const cred = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        await updateProfile(cred.user, { displayName: nombre });
        // Guarda perfil extendido en Firestore
        await window.BrasaDB.add("usuarios", {
          uid: cred.user.uid,
          nombre,
          telefono,
          email,
          rol: "usuario",
          fechaRegistro: new Date().toISOString(),
        });
      } catch (e) {
        console.warn(
          "[Auth] Firebase registro falló, usando local:",
          e.message,
        );
      }
    } else {
      // Registro local
      const usuarios = await window.BrasaDB.getAll("usuarios");
      if (usuarios.some((u) => u.nombre === nombre)) {
        // No bloqueamos, solo actualizamos
      } else {
        await window.BrasaDB.add("usuarios", {
          nombre,
          telefono,
          email,
          password,
          rol: "usuario",
          fechaRegistro: new Date().toISOString(),
        });
      }
    }

    const perfil = { nombre, telefono, email, rol: "usuario" };
    guardarSesion(perfil);
    return perfil;
  }

  // ─── INICIO DE SESIÓN ────────────────────────────────────────────
  /**
   * Autentica con usuario + contraseña.
   * Reconoce automáticamente al admin.
   * @returns {Promise<Object>} - perfil
   */
  async function iniciarSesion(usuario, password) {
    // 1) ¿Es admin?
    if (usuario === ADMIN_USER && password === ADMIN_PASS) {
      const perfil = {
        nombre: "Administrador",
        rol: "admin",
        telefono: "",
        email: "",
      };
      guardarSesion(perfil);
      return perfil;
    }

    // 2) Firebase real (email/password)
    if (window.BrasaDB.isFirebase() && usuario.includes("@")) {
      try {
        const auth = window.BrasaDB._getAuth();
        const { signInWithEmailAndPassword } = window.BrasaDB._getModules();
        const cred = await signInWithEmailAndPassword(auth, usuario, password);
        // Buscar perfil completo
        const usuarios = await window.BrasaDB.getAll("usuarios");
        const u = usuarios.find((x) => x.uid === cred.user.uid) || {};
        const perfil = {
          nombre: cred.user.displayName || u.nombre || usuario,
          telefono: u.telefono || "",
          email: cred.user.email,
          rol: u.rol === "admin" ? "admin" : "usuario",
        };
        guardarSesion(perfil);
        return perfil;
      } catch (e) {
        throw new Error("Credenciales inválidas: " + e.message);
      }
    }

    // 3) Login local (cualquier nombre, sin verificación estricta — modo demo)
    const perfil = {
      nombre: usuario || "Invitado",
      rol: "usuario",
      telefono: localStorage.getItem("telefonoActual") || "",
      email: "",
    };
    guardarSesion(perfil);
    return perfil;
  }

  // ─── LOGIN CON PROVEEDOR SOCIAL ──────────────────────────────────
  /**
   * Inicia sesión con Google o Facebook.
   * Si el usuario no existe en la base de datos, se crea automáticamente.
   * Si ya existe, se recuperan sus datos existentes.
   * Firebase y localStorage son rutas completamente separadas.
   */
  async function loginProveedor(proveedor) {
    // ── RUTA FIREBASE ──────────────────────────────────────────────
    if (window.BrasaDB.isFirebase()) {
      const auth = window.BrasaDB._getAuth();
      const { GoogleAuthProvider, FacebookAuthProvider, signInWithPopup } =
        window.BrasaDB._getModules();

      const provider =
        proveedor.toLowerCase() === "google"
          ? new GoogleAuthProvider()
          : new FacebookAuthProvider();

      let cred;
      try {
        cred = await signInWithPopup(auth, provider);
      } catch (e) {
        throw new Error(
          "No se pudo abrir el popup de " + proveedor + ": " + e.message,
        );
      }

      const { uid, displayName, email, phoneNumber } = cred.user;

      // Buscar si el usuario ya existe en Firestore (por uid)
      const usuarios = await window.BrasaDB.getAll("usuarios");
      const existente = usuarios.find((u) => u.uid === uid);

      let perfil;
      if (existente) {
        // Usuario registrado — recuperar datos existentes
        perfil = {
          nombre: existente.nombre || displayName || proveedor,
          email: existente.email || email || "",
          telefono: existente.telefono || "",
          rol: existente.rol || "usuario",
        };
      } else {
        // Usuario nuevo — crear registro en Firestore
        const nuevo = {
          uid,
          nombre: displayName || proveedor + " Usuario",
          email: email || "",
          telefono: phoneNumber || "",
          rol: "usuario",
          proveedor,
          fechaRegistro: new Date().toISOString(),
        };
        await window.BrasaDB.add("usuarios", nuevo);
        perfil = {
          nombre: nuevo.nombre,
          email: nuevo.email,
          telefono: nuevo.telefono,
          rol: "usuario",
        };
      }

      guardarSesion(perfil);
      return perfil;
    }

    // ── RUTA LOCAL (localStorage) — sin Firebase ──────────────────
    // Simulación: cada proveedor genera un identificador consistente
    const emailSimulado = proveedor.toLowerCase() + "-demo@brasaimperial.local";
    const nombreSimulado =
      prompt(
        `Simular acceso con ${proveedor}\n\nIngresa tu nombre (solo en modo local):`,
        proveedor + " Usuario",
      ) || proveedor + " Usuario";

    // Buscar si ya existe en localStorage
    const usuarios = await window.BrasaDB.getAll("usuarios");
    const existente = usuarios.find((u) => u.email === emailSimulado);

    let perfil;
    if (existente) {
      // Ya registrado — iniciar sesión con datos guardados
      perfil = {
        nombre: existente.nombre,
        email: existente.email,
        telefono: existente.telefono || "",
        rol: existente.rol || "usuario",
      };
    } else {
      // Nuevo usuario — crear en localStorage
      const nuevo = {
        id: Date.now(),
        nombre: nombreSimulado,
        email: emailSimulado,
        telefono: "",
        rol: "usuario",
        proveedor,
        fechaRegistro: new Date().toISOString(),
      };
      await window.BrasaDB.add("usuarios", nuevo);
      perfil = {
        nombre: nuevo.nombre,
        email: nuevo.email,
        telefono: "",
        rol: "usuario",
      };
    }

    guardarSesion(perfil);
    return perfil;
  }

  // ─── CERRAR SESIÓN ───────────────────────────────────────────────
  async function cerrarSesion() {
    if (window.BrasaDB.isFirebase()) {
      try {
        const auth = window.BrasaDB._getAuth();
        const { signOut } = window.BrasaDB._getModules();
        await signOut(auth);
      } catch (e) {
        /* ignorar */
      }
    }
    limpiarSesion();
  }

  // ─── HELPERS DE ROL ──────────────────────────────────────────────
  function esAdmin() {
    return localStorage.getItem("rolActual") === "admin";
  }

  function estaAutenticado() {
    return !!localStorage.getItem("usuarioActual");
  }

  function usuarioActual() {
    return leerSesion();
  }

  /**
   * Protege una página: si requiereAdmin, redirige si no es admin.
   */
  function protegerPagina(opciones = {}) {
    const { requiereAdmin = false, redirigirSiNoSesion = null } = opciones;
    if (requiereAdmin && !esAdmin()) {
      alert("Acceso denegado. Solo el administrador puede ver esta página.");
      window.location.href = "reservaciones.html";
      return false;
    }
    if (redirigirSiNoSesion && !estaAutenticado()) {
      window.location.href = redirigirSiNoSesion;
      return false;
    }
    return true;
  }

  // ─── EXPORT GLOBAL ───────────────────────────────────────────────
  window.BrasaAuth = {
    registrar,
    iniciarSesion,
    loginProveedor,
    cerrarSesion,
    esAdmin,
    estaAutenticado,
    usuarioActual,
    protegerPagina,
  };
})();
