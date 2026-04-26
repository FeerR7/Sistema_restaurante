const platillosDefault = [
  {nombre:'Filé Mignon ao Molho Madeira', precio:520, desc:'Filete con salsa madera, corte suave acompañado de salsa intensa y elegante.', img:'https://images.unsplash.com/photo-1558030006-450675393462?w=600&q=80'},
  {nombre:'Peixe Grelhado', precio:460, desc:'Pescado a la parrilla, filete fresco con toque de limón y hierbas.', img:'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&q=80'},
  {nombre:'Picanha com Alho', precio:495, desc:'Picaña con ajo, versión clásica con sabor intenso y jugoso.', img:'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=600&q=80'}
];

const postresDefault = [
  {nombre:'Romeu e Julieta', precio:260, desc:'Queso con ate de guayaba, combinación dulce-salada tradicional.', img:'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=600&q=80'},
  {nombre:'Mousse de Maracujá', precio:275, desc:'Postre ligero, fresco y ligeramente ácido.', img:'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80'},
  {nombre:'Doce de Leite Cremoso', precio:290, desc:'Dulce de leche cremoso, suave y tradicional.', img:'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=600&q=80'},
  {nombre:'Sorvete de Coco', precio:260, desc:'Helado de coco, refrescante y tropical.', img:'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=600&q=80'},
  {nombre:'Bolo de Coco Molhado', precio:300, desc:'Pastel de coco húmedo, bizcocho suave bañado en leche de coco.', img:'https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=600&q=80'},
  {nombre:'Manjar Branco com Calda de Ameixa', precio:310, desc:'Flan blanco con salsa de ciruela, cremoso y elegante.', img:'https://images.unsplash.com/photo-1464305795204-6f5bbfc7fb81?w=600&q=80'}
];

const bebidasDefault = [
  {nombre:'Chá Gelado de Limão', precio:255, desc:'Té frío de limón, refrescante y ligero.', img:'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80'},
  {nombre:'Suco de Goiaba', precio:265, desc:'Jugo de guayaba, dulce y natural.', img:'https://images.unsplash.com/photo-1622597467836-f3e4c55e9e1c?w=600&q=80'},
  {nombre:'Caipirinha de Morango', precio:340, desc:'Caipirinha de fresa, variante frutal de la clásica.', img:'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80'},
  {nombre:'Cerveja Brasileira', precio:280, desc:'Cerveza brasileña, ideal para carnes.', img:'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=600&q=80'},
  {nombre:'Batida de Maracujá', precio:330, desc:'Cóctel de maracuyá, cremoso y tropical.', img:'https://images.unsplash.com/photo-1587223962930-cb7f31384c19?w=600&q=80'},
  {nombre:'Suco de Abacaxi com Hortelã', precio:270, desc:'Jugo de piña con menta, refrescante con toque herbal.', img:'https://images.unsplash.com/photo-1546173159-315724a31696?w=600&q=80'}
];

const entradasDefault = [
  {nombre:'Salada Tropical com Manga', precio:285, desc:'Ensalada tropical con mango, mezcla fresca de hojas verdes, mango dulce y aderezo cítrico.', img:'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80'},
  {nombre:'Carpaccio de Carne', precio:320, desc:'Carpaccio de res con láminas finas, aceite de oliva, limón y queso.', img:'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?w=600&q=80'},
  {nombre:'Camarão na Moranga', precio:380, desc:'Camarones en calabaza con cremoso guiso servido dentro de una calabaza.', img:'https://images.unsplash.com/photo-1559742811-822873691df8?w=600&q=80'}
];

const platillos = JSON.parse(localStorage.getItem('menu_platillos') || 'null') || platillosDefault;
const postres   = JSON.parse(localStorage.getItem('menu_postres')   || 'null') || postresDefault;
const bebidas   = JSON.parse(localStorage.getItem('menu_bebidas')   || 'null') || bebidasDefault;
const entradas  = JSON.parse(localStorage.getItem('menu_entradas')  || 'null') || entradasDefault;

function renderMenu(lista, contenedorID) {
  const cont = document.getElementById(contenedorID);
  if (!cont) return;

  cont.innerHTML = lista.map(item => `
    <div class="menu-item">
      <div class="menu-item-titulo">${item.nombre}</div>
      <img class="menu-item-img"
           src="${item.img || 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80'}"
           alt="${item.nombre}"
           onerror="this.src='https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80'">
      <div class="menu-item-desc">${item.desc || ''}</div>
      <div class="menu-item-precio">$${item.precio}</div>
    </div>
  `).join('');
}

renderMenu(entradas,  'entradas');
renderMenu(platillos, 'platillos');
renderMenu(postres,   'postres');
renderMenu(bebidas,   'bebidas');

/* LOGIN SIMULADO */
function login(){
  alert("Login correcto (simulado)");
}

/* RESERVA */
function reservar(){
  let fecha = document.getElementById("fecha").value;
  let hora = document.getElementById("hora").value;

  if(!fecha || !hora){
    alert("Completa datos");
    return;
  }

  let hoy = new Date().toISOString().split("T")[0];
  if(fecha < hoy){
    alert("No puedes seleccionar fechas pasadas");
    return;
  }

  alert("Reserva hecha");
}

/* mostrarProductos(); */

/* MENU HAMBURGUESA */
document.getElementById("menuToggle").onclick = ()=>{
  let menu = document.getElementById("menu");
  menu.style.display = menu.style.display === "flex" ? "none" : "flex";
};

const elementos = document.querySelectorAll('.animado');

function activarAnimaciones() {
  const trigger = window.innerHeight * 0.85;

  elementos.forEach(el => {
    const top = el.getBoundingClientRect().top;

   if (top < trigger) {
  el.classList.add('mostrar');
}
  });
}

// SCROLL
window.addEventListener('scroll', activarAnimaciones);

// CUANDO CARGA LA PÁGINA
window.addEventListener('load', activarAnimaciones);

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', function(e) {
    e.preventDefault();

    const destino = document.querySelector(this.getAttribute('href'));

    if (!destino) return;

    const inicio = window.pageYOffset;
    const fin = destino.offsetTop;
    const duracion = 1000; // 👈 más alto = más suave (prueba 1200 si quieres)
    let inicioTiempo = null;

    function easeInOutCubic(t) {
      return t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function animacionScroll(tiempoActual) {
      if (!inicioTiempo) inicioTiempo = tiempoActual;

      const tiempo = tiempoActual - inicioTiempo;
      const progreso = Math.min(tiempo / duracion, 1);
      const ease = easeInOutCubic(progreso);

      window.scrollTo(0, inicio + (fin - inicio) * ease);

      if (tiempo < duracion) {
        requestAnimationFrame(animacionScroll);
      } else {
        activarAnimaciones();
      }
    }

    requestAnimationFrame(animacionScroll);
  });
});