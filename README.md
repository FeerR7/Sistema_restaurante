# 🔥 Brasa Imperial — Restaurante Brasileño

Sistema completo de gestión para restaurante con cocina brasileña de alta
experiencia. Incluye reservaciones, sistema de órdenes, gestión de mesas y
panel de administrador.

---

## 📂 Estructura del proyecto

```
Restaurante-Brasileiro/
├─ index.html             ← Inicio (historia + menú)
├─ reservaciones.html      ← Login + agendar reservación
├─ Ordenar.html            ← Carta interactiva para ordenar
├─ Miperfil.html           ← Perfil del usuario (sus reservas y órdenes)
├─ admin.html              ← Panel de administrador (4 pestañas)
│
├─ css/
│  └─ style.css            ← TODOS los estilos centralizados
│
├─ js/
│  ├─ firebase-config.js   ← Conexión a Firebase + fallback localStorage
│  ├─ auth.js              ← Login con control de roles (usuario/admin)
│  ├─ menu-data.js         ← Datos del menú brasileño + persistencia
│  ├─ nav.js               ← Menú hamburguesa universal
│  ├─ animations.js        ← Scroll suave + animaciones
│  ├─ home.js              ← Render del menú en index.html
│  ├─ reservaciones.js     ← Lógica de reservación + aviso día ocupado
│  ├─ ordenar.js           ← Lógica de órdenes
│  ├─ miperfil.js          ← Render de perfil
│  └─ admin.js             ← Panel admin (reservas, menú, mesas, órdenes)
│
└─ items/                  ← (opcional) videos e imágenes locales
```

---

## ✨ Características

### Diseño web

- **Paleta brasileña-Michelin**: vino oscuro + dorado + neutros oscuros.
- **3 tipografías** máximo: _Playfair Display_ (titulares), _Montserrat_
  (cuerpo), _Roboto_ (texto largo).
- **Iconografía** consistente y temática (🔥 🍽 🥗 🍖 🍮 🍹).
- **Navegación fluida** con scroll suave y animaciones al hacer scroll.
- **Responsivo** para PC, tablet y celular (breakpoints 1024 / 900 / 768 / 500).
- **Menú hamburguesa universal** que funciona en TODA página y dispositivo
  (gestionado por `nav.js`).
- **Estructura semántica** `<header>` · `<main>` · `<footer>` en cada página.
- **Hoja de estilos centralizada** en un solo archivo `css/style.css`.

### Cloud / Firebase

- `firebase-config.js` ← inicialización del SDK, listo para conectar a un
  proyecto real.
- `auth.js` ← login con **roles** (`usuario` estándar y `admin`).
- **Programación asíncrona** con `async`/`await` en todas las operaciones de
  datos.
- **Programación por módulos**: cada responsabilidad vive en su propio
  archivo JS, sin scripts inline en los HTML.

### Funcionalidad

- ✅ **Sistema de reservación** con día, hora de **entrada** y hora de
  **salida**.
- ✅ **Aviso de día ocupado** en tiempo real:
  🟢 disponible · 🟡 con reservas · 🟠 ocupado · 🔴 lleno.
- ✅ **Menú** dinámico (4 categorías × 18+ platillos).
- ✅ **Checklist de mesas** (libre / ocupada / reservada) con click para
  ciclar el estado.
- ✅ **Asignación de mesa** a una reservación desde el panel admin.
- ✅ **Roles** de usuario y administrador con acceso protegido.

---

## 🔐 Credenciales de prueba

```
Usuario admin:    admin
Contraseña:       admin123
```

Cualquier otro usuario/contraseña entra como **usuario estándar**.

---

## ☁ Conectar a Firebase real

El proyecto funciona inmediatamente con `localStorage` como respaldo.
Para conectar a Firebase real:

1. Crea un proyecto en https://console.firebase.google.com
2. **Authentication** → activa "Correo electrónico/Contraseña"
   (y opcionalmente Google y Facebook)
3. **Firestore Database** → crea una base de datos en modo de producción/test
4. Abre `js/firebase-config.js` y:
   - Cambia `USE_FIREBASE` a `true`
   - Reemplaza `firebaseConfig` con tus credenciales (Configuración del
     proyecto → Tus apps → Web)

¡Listo! El sistema usará Firebase de forma automática y caerá en
`localStorage` si la conexión falla, así nada se rompe en desarrollo.

---

## 🚀 Cómo ejecutar

Como es HTML/CSS/JS estático, basta con abrir `index.html` en un navegador.
Para Firebase real es recomendable servirlo con un servidor local:

```bash
# Python
python3 -m http.server 8000
# luego abrir http://localhost:8000/index.html
```

---

## 🧭 Flujo del usuario

1. **index.html** — descubre el restaurante y su menú
2. **reservaciones.html** — se autentica y agenda una reserva
3. **Ordenar.html** — selecciona platillos y confirma orden
4. **Miperfil.html** — revisa su historial
5. **admin.html** — (solo admin) gestiona todo el negocio

---

## 📝 Requisitos cubiertos

- [x] Investigar la gastronomía brasileña
- [x] Generar el menú (4 categorías, 18+ platillos)
- [x] Sistema para un restaurante
- [x] Sistema de reservación (con día/hora entrada/salida + aviso de ocupación)
- [x] Roles: usuario y admin
- [x] Combinación de colores acorde al tema (vino + dorado)
- [x] 3 tipografías máximo
- [x] Iconografía temática
- [x] Navegación fluida
- [x] Responsivo PC / tablet / celular
- [x] Menú hamburguesa funcional en cualquier dispositivo
- [x] 5 documentos HTML
- [x] Header / main / footer
- [x] `firebase-config.js`
- [x] `auth.js` con control de roles
- [x] Programación asíncrona (`async`/`await`)
- [x] Reservación día/hora entrada/salida con aviso de día ocupado
- [x] Menú gestionable
- [x] Checklist de mesas
- [x] Programación por módulos
- [x] Estilos centralizados en `css/style.css`
