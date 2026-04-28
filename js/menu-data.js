/* ════════════════════════════════════════════════════════════════════
   menu-data.js
   ────────────────────────────────────────────────────────────────────
   Investigación gastronómica de Brasil — menú base.
   Cuatro categorías: entradas, platillos, postres, bebidas.

   API:
     • MenuData.getCategoria(cat)     → array de items
     • MenuData.setCategoria(cat, []) → guarda y notifica cambios
     • MenuData.todasCategorias()     → array combinado de todos
     • MenuData.onCambio(callback)    → suscripción a cambios
   ══════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  const FB_IMG =
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80";

  // ─── DATOS BASE (gastronomía brasileña) ──────────────────────────
  const DEFAULTS = {
    entradas: [
      {
        nombre: "Salada Tropical con Manga",
        precio: 285,
        desc: "Mezcla fresca de hojas verdes, mango dulce y aderezo cítrico.",
        img: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80",
      },
      {
        nombre: "Carpaccio de Carne",
        precio: 320,
        desc: "Láminas finas de res con aceite de oliva, limón y queso.",
        img: "https://images.unsplash.com/photo-1533900298318-6b8da08a523e?w=600&q=80",
      },
      {
        nombre: "Camarão na Moranga",
        precio: 380,
        desc: "Cremoso guiso de camarones servido dentro de una calabaza.",
        img: "https://images.unsplash.com/photo-1559742811-822873691df8?w=600&q=80",
      },
    ],
    platillos: [
      {
        nombre: "Filé Mignon ao Molho Madeira",
        precio: 520,
        desc: "Filete con salsa madera, corte suave y sabor intenso.",
        img: "https://images.unsplash.com/photo-1558030006-450675393462?w=600&q=80",
      },
      {
        nombre: "Peixe Grelhado",
        precio: 460,
        desc: "Pescado a la parrilla, filete fresco con toque de limón y hierbas.",
        img: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&q=80",
      },
      {
        nombre: "Picanha com Alho",
        precio: 495,
        desc: "Picaña con ajo, sabor intenso y jugoso a la brasa.",
        img: "https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=600&q=80",
      },
    ],
    postres: [
      {
        nombre: "Romeu e Julieta",
        precio: 260,
        desc: "Queso con ate de guayaba, combinación dulce-salada tradicional.",
        img: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=600&q=80",
      },
      {
        nombre: "Mousse de Maracujá",
        precio: 275,
        desc: "Postre ligero, fresco y ligeramente ácido.",
        img: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80",
      },
      {
        nombre: "Doce de Leite Cremoso",
        precio: 290,
        desc: "Dulce de leche cremoso, suave y tradicional.",
        img: "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=600&q=80",
      },
      {
        nombre: "Sorvete de Coco",
        precio: 260,
        desc: "Helado de coco, refrescante y tropical.",
        img: "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=600&q=80",
      },
      {
        nombre: "Bolo de Coco Molhado",
        precio: 300,
        desc: "Bizcocho suave de coco bañado en leche de coco.",
        img: "https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=600&q=80",
      },
      {
        nombre: "Manjar Branco com Calda",
        precio: 310,
        desc: "Flan blanco con salsa de ciruela, cremoso y elegante.",
        img: "https://images.unsplash.com/photo-1464305795204-6f5bbfc7fb81?w=600&q=80",
      },
    ],
    bebidas: [
      {
        nombre: "Caipirinha de Morango",
        precio: 340,
        desc: "Caipirinha de fresa, variante frutal de la clásica.",
        img: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80",
      },
      {
        nombre: "Cerveja Brasileira",
        precio: 280,
        desc: "Cerveza brasileña, ideal para acompañar carnes.",
        img: "https://images.unsplash.com/photo-1608270586620-248524c67de9?w=600&q=80",
      },
      {
        nombre: "Chá Gelado de Limão",
        precio: 255,
        desc: "Té frío de limón, refrescante y ligero.",
        img: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80",
      },
      {
        nombre: "Suco de Goiaba",
        precio: 265,
        desc: "Jugo de guayaba, dulce y natural.",
        img: "https://images.unsplash.com/photo-1622597467836-f3e4c55e9e1c?w=600&q=80",
      },
      {
        nombre: "Batida de Maracujá",
        precio: 330,
        desc: "Cóctel cremoso y tropical de maracuyá.",
        img: "https://images.unsplash.com/photo-1587223962930-cb7f31384c19?w=600&q=80",
      },
      {
        nombre: "Suco de Abacaxi com Hortelã",
        precio: 270,
        desc: "Jugo de piña con menta, refrescante con toque herbal.",
        img: "https://images.unsplash.com/photo-1546173159-315724a31696?w=600&q=80",
      },
    ],
  };

  const TITULOS_CAT = {
    entradas: { es: "Entradas", pt: "Primeira Parte" },
    platillos: { es: "Platos Fuertes", pt: "Pratos Principais" },
    postres: { es: "Postres", pt: "Sobremesas" },
    bebidas: { es: "Bebidas", pt: "Bebidas Brasileiras" },
  };

  const listeners = [];

  function notificar() {
    listeners.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  }

  /**
   * Devuelve la categoría actual.
   * Firebase y localStorage son rutas mutuamente excluyentes.
   */
  async function getCategoria(cat) {
    if (!DEFAULTS[cat]) return [];

    // Esperar a que Firebase termine de inicializarse (o falle) antes de decidir la ruta.
    if (window.BrasaDB && window.BrasaDB.ready) {
      await window.BrasaDB.ready;
    }

    if (window.BrasaDB && window.BrasaDB.isFirebase()) {
      // ── RUTA FIREBASE EXCLUSIVA ──
      const data = await window.BrasaDB.getAll("menu_" + cat);
      // Si Firebase no tiene datos aún, devuelve los defaults (sin tocar localStorage)
      return data && data.length > 0 ? data : DEFAULTS[cat].slice();
    }

    // ── RUTA LOCALSTORAGE EXCLUSIVA ──
    try {
      const stored = localStorage.getItem("menu_" + cat);
      return stored ? JSON.parse(stored) : DEFAULTS[cat].slice();
    } catch {
      return DEFAULTS[cat].slice();
    }
  }

  /**
   * Guarda la categoría completa.
   * Escribe SOLO en la ruta activa (Firebase O localStorage, nunca ambas).
   */
  async function setCategoria(cat, arr) {
    if (window.BrasaDB && window.BrasaDB.ready) {
      await window.BrasaDB.ready;
    }
    if (window.BrasaDB && window.BrasaDB.isFirebase()) {
      // ── RUTA FIREBASE EXCLUSIVA ──
      await window.BrasaDB.setAll("menu_" + cat, arr);
    } else {
      // ── RUTA LOCALSTORAGE EXCLUSIVA ──
      try {
        localStorage.setItem("menu_" + cat, JSON.stringify(arr));
      } catch (e) {
        console.warn("[MenuData] Error al guardar en localStorage:", e);
      }
    }
    notificar();
  }

  /**
   * Devuelve TODOS los items con su categoría visible.
   */
  async function todasCategorias() {
    const cats = ["entradas", "platillos", "postres", "bebidas"];
    const visible = {
      entradas: "Entradas",
      platillos: "Platos Fuertes",
      postres: "Postres",
      bebidas: "Bebidas",
    };
    const todo = [];
    for (const c of cats) {
      const items = await getCategoria(c);
      items.forEach((it) => todo.push({ ...it, cat: visible[c], catKey: c }));
    }
    return todo;
  }

  function onCambio(cb) {
    listeners.push(cb);
    return () => {
      const i = listeners.indexOf(cb);
      if (i !== -1) listeners.splice(i, 1);
    };
  }

  // ─── EXPORT ──────────────────────────────────────────────────────
  window.MenuData = {
    getCategoria,
    setCategoria,
    todasCategorias,
    onCambio,
    TITULOS_CAT,
    FB_IMG,
  };
})();
