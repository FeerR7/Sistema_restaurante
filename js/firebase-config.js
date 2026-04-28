/* ════════════════════════════════════════════════════════════════════
   firebase-config.js
   ────────────────────────────────────────────────────────────────────
   Inicializa Firebase y expone un objeto global `BrasaDB` con la
   API de la base de datos (CRUD asíncrono).

   ⚙ CÓMO CONECTAR A FIREBASE REAL:
   1) Crea un proyecto en https://console.firebase.google.com
   2) Activa "Authentication" → método "Correo electrónico/Contraseña"
      (y opcionalmente Google y Facebook)
   3) Activa "Firestore Database" en modo de producción/test
   4) Reemplaza los valores de `firebaseConfig` abajo con los de
      tu proyecto (Configuración del proyecto → Tus apps → Web)
   5) Establece USE_FIREBASE = true

   Si USE_FIREBASE = false (o si la conexión falla), el sistema
   funciona automáticamente con localStorage como respaldo, así
   nada se rompe durante el desarrollo.
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  // ─── CONFIGURACIÓN ───────────────────────────────────────────────
  const USE_FIREBASE = true; // ← cambia a true cuando tengas las credenciales

  const firebaseConfig = {
    apiKey: "AIzaSyBAb8UnUapBisWS6DTdduK-0NP3gIbp7HU",
    authDomain: "app-restaurante-9a14d.firebaseapp.com",
    projectId: "app-restaurante-9a14d",
    storageBucket: "app-restaurante-9a14d.firebasestorage.app",
    messagingSenderId: "336264263424",
    appId: "1:336264263424:web:f0b610f5a6024f2863e5e5",
    measurementId: "G-ZKLQJLEKJD",
  };

  // ─── ESTADO INTERNO ──────────────────────────────────────────────
  let firebaseApp = null;
  let firestoreDB = null;
  let firebaseAuth = null;
  let firebaseReady = false;
  let firebaseModules = null;

  // Promesa pública: otros scripts hacen `await BrasaDB.ready` antes de leer datos.
  let _resolveReady;
  const _readyPromise = new Promise((res) => { _resolveReady = res; });

  /**
   * Carga dinámica de los módulos de Firebase desde el CDN.
   * Se ejecuta solo si USE_FIREBASE === true.
   */
  async function initFirebase() {
    if (!USE_FIREBASE) {
      console.info(
        "[BrasaDB] Modo local (localStorage). Activa USE_FIREBASE en firebase-config.js para usar Firebase real.",
      );
      _resolveReady(false);
      return false;
    }
    try {
      const [appMod, fsMod, authMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js"),
        import("https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js"),
      ]);
      firebaseApp = appMod.initializeApp(firebaseConfig);
      firestoreDB = fsMod.getFirestore(firebaseApp);
      firebaseAuth = authMod.getAuth(firebaseApp);
      firebaseModules = { ...fsMod, ...authMod };
      firebaseReady = true;
      console.info("[BrasaDB] Firebase conectado ✓");
      _resolveReady(true);
      return true;
    } catch (err) {
      console.warn(
        "[BrasaDB] No se pudo conectar a Firebase, usando localStorage:",
        err.message,
      );
      firebaseReady = false;
      _resolveReady(false);
      return false;
    }
  }

  // ─── HELPERS LOCALSTORAGE (fallback) ─────────────────────────────
  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  }
  function lsSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn("localStorage error:", e);
    }
  }

  // ─── API DE COLECCIONES ──────────────────────────────────────────
  /**
   * Obtiene todos los documentos de una colección.
   * @param {string} coleccion - nombre de la colección
   * @returns {Promise<Array>} - array de documentos
   */
  async function getAll(coleccion) {
    if (firebaseReady && firestoreDB) {
      const { collection, getDocs } = firebaseModules;
      const snap = await getDocs(collection(firestoreDB, coleccion));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    return lsGet(coleccion, []);
  }

  /**
   * Guarda (reemplaza) la colección completa.
   * En Firebase real esto haría una transacción o batch; en local
   * simplemente sobrescribe el array.
   */
  async function setAll(coleccion, arr) {
    if (firebaseReady && firestoreDB) {
      const { collection, getDocs, doc, setDoc, deleteDoc, writeBatch } =
        firebaseModules;
      const batch = writeBatch(firestoreDB);
      // Borra existentes
      const existentes = await getDocs(collection(firestoreDB, coleccion));
      existentes.forEach((d) => batch.delete(d.ref));
      // Inserta nuevos
      arr.forEach((item) => {
        const ref = doc(
          collection(firestoreDB, coleccion),
          String(item.id || crypto.randomUUID()),
        );
        batch.set(ref, item);
      });
      await batch.commit();
      return true;
    }
    lsSet(coleccion, arr);
    return true;
  }

  /**
   * Agrega un documento a la colección.
   */
  async function add(coleccion, item) {
    const lista = await getAll(coleccion);
    if (!item.id) item.id = Date.now();
    lista.push(item);
    await setAll(coleccion, lista);
    return item;
  }

  /**
   * Actualiza un documento por ID.
   */
  async function update(coleccion, id, cambios) {
    const lista = await getAll(coleccion);
    const idx = lista.findIndex((x) => Number(x.id) === Number(id));
    if (idx === -1) return null;
    lista[idx] = { ...lista[idx], ...cambios };
    await setAll(coleccion, lista);
    return lista[idx];
  }

  /**
   * Elimina un documento por ID.
   */
  async function remove(coleccion, id) {
    const lista = await getAll(coleccion);
    const filtrada = lista.filter((x) => Number(x.id) !== Number(id));
    await setAll(coleccion, filtrada);
    return true;
  }

  // ─── EXPORT GLOBAL ──────────────────────────────────────────────
  window.BrasaDB = {
    init: initFirebase,
    ready: _readyPromise,   // ← await BrasaDB.ready antes de leer datos
    getAll,
    setAll,
    add,
    update,
    remove,
    isFirebase: () => firebaseReady,
    // Acceso bajo nivel (para auth.js)
    _getAuth: () => firebaseAuth,
    _getDB: () => firestoreDB,
    _getModules: () => firebaseModules,
  };

  // Auto-inicialización
  initFirebase();
})();
