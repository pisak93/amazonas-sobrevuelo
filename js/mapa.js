const geojson = recorrido;
// Variable global para controlar el estado de la animación
let isAnimating = false;
let previousIndex = 0; // Variable para rastrear el índice anterior

document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('.btn-siguiente').addEventListener('click', siguiente);
  document.querySelector('.btn-anterio').addEventListener('click', anterior);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { // 
      cerrarLightbox();
    }
  });
});



// ==============================
// 1. SEPARAR PUNTOS Y RUTA
// ==============================

const points = geojson.features
  .filter(f => f.geometry.type === 'Point')
  .sort((a, b) => a.properties.Name - b.properties.Name);

const route = geojson.features.find(
  f => f.geometry.type === 'LineString'
);

// Extraemos solo coordenadas de la línea
const routeCoords = route.geometry.coordinates;

// ==============================
// 2. CREAR MAPA
// ==============================

const map = new maplibregl.Map({
  container: 'map',
  style: 'https://api.maptiler.com/maps/019d643b-9b84-79f0-8c62-df77d2710b57/style.json?key=ddZQoPqVjlC4VO8U72St',
  center: [-72.81205, 2.15267],
  zoom: 7.2,
  bearing: 0,
  pitch: 30
});

// ==============================
// 3. VARIABLES PARA ANIMACIÓN
// ==============================

// índice del punto actual en tu narrativa
let current = 0;

// índice interno del recorrido (posición real sobre la línea)
let routeIndex = 0;

// referencia al marcador animado
let markerAnimado;

// ==============================
// 4. CARGA DEL MAPA
// ==============================

map.on('load', () => {



  // --- Dibujar la línea del recorrido ---
  map.addSource('route', {
    type: 'geojson',
    data: route
  });

  map.addLayer({
    id: 'route-line',
    type: 'line',
    source: 'route',
    paint: {
      'line-color': '#e4eed5',
      'line-width': 1
    }
  });

  // --- Limitar navegación ---
  map.setMaxBounds([
    [-77, -1],
    [-70, 4.5]
  ]);

  // ==============================
  // 5. CREAR ICONO QUE SE MUEVE
  // ==============================

   // crear marcador animado
  const el = document.createElement('div');
  el.className = 'marcador-animado';

  markerAnimado = new maplibregl.Marker(el)
    .setLngLat(routeCoords[0])
    .addTo(map);

    const newIcon = document.createElement("div");
    newIcon.className ="mi-nuevo-icono";
    markerAnimado.getElement().appendChild(newIcon);
  // 👇 INICIALIZAR EXPERIENCIA
  map.dragPan.disable();  
  map.scrollZoom.disable();
  map.boxZoom.disable();
  map.dragRotate.disable();
  map.keyboard.disable();
  map.doubleClickZoom.disable();
  map.touchZoomRotate.disable();
  console.log(map.scrollZoom); // Debería mostrar una función
  console.log(map.boxZoom.disable);    // Debería mostrar una función
});


// ==============================
// 6. MARCADORES FIJOS (PUNTOS)
// ==============================

points.forEach((p, index) => {
  const el = document.createElement('div');
  el.className = 'marcador-mapa';
 // Agregar el número del punto como data-punto
 

  el.element = document.createElement('div');
  el.element.className = 'marcador-elemento';
  el.element.setAttribute('data-punto', p.properties.Name);
  el.element.addEventListener('click', () => {
    mostrarLightbox(`img/${p.properties.Name}/01.jpg`); // Llamar a la función para abrir el lightbox
   });

  el.appendChild(el.element);

  new maplibregl.Marker(el)
    .setLngLat(p.geometry.coordinates.slice(0, 2))
    .addTo(map);

  el.addEventListener('click', () => {
    irA(index);
  });
});

// ==============================
// 7. FUNCIÓN CLAVE: ENCONTRAR PUNTO MÁS CERCANO EN LA RUTA
// ==============================

function encontrarIndiceMasCercano(coords) {
  let minDist = Infinity;
  let closestIndex = 0;

  routeCoords.forEach((c, i) => {
    const dx = c[0] - coords[0];
    const dy = c[1] - coords[1];
    const dist = dx * dx + dy * dy;

    if (dist < minDist) {
      minDist = dist;
      closestIndex = i;
    }
  });

  return closestIndex;
}

// ==============================
// 8. ANIMACIÓN SOBRE LA LÍNEA
// ==============================

function animarMovimiento(targetIndex, callback) {
  const startIndex = routeIndex;
  const endIndex = targetIndex;

  const duration = 4000;
  const startTime = performance.now();

  function frame(now) {
    const elapsed = now - startTime;

    let t = elapsed / duration;
    if (t > 1) t = 1;

    const ease = t * (2 - t);

    const currentFloatIndex = startIndex + (endIndex - startIndex) * ease;

    // 👇 Asegurar límites válidos
    let i = Math.floor(currentFloatIndex);

    if (i < 0) i = 0;
    if (i >= routeCoords.length - 1) i = routeCoords.length - 2;

    const next = i + 1;

    const localT = currentFloatIndex - i;

    const c1 = routeCoords[i];
    const c2 = routeCoords[next];

    let bearing = calcularBearing(c1, c2);

     // Si el índice actual es menor que el anterior, significa que se está devolviendo
     if (i < previousIndex) {
      bearing += 180; // Ajustar el ángulo para girar 180 grados
    }
    // 👇 Validación extra (por seguridad)
    if (!c1 || !c2) return;

    const lng = c1[0] + (c2[0] - c1[0]) * localT;
    const lat = c1[1] + (c2[1] - c1[1]) * localT;

    const coord = [lng, lat];

    markerAnimado.setLngLat(coord);

    // Rotar el icono
    const el = document.querySelector(".marcador-animado div");
    el.style.rotate = `${bearing}deg`;

    map.jumpTo({
      center: coord,
      zoom: 11
    });

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      routeIndex = endIndex;
      previousIndex = endIndex;

      // 👇 Disparar lightbox al llegar
      const p = points[current];
      mostrarLightbox(`img/${p.properties.Name}/01.jpg`);

      // Llamar al callback para desbloquear clics
      if (callback) callback();
    }
  }

  requestAnimationFrame(frame);
}

// ==============================
// 9. NAVEGACIÓN PRINCIPAL
// ==============================
function irA(index) {
  // Si la animación está en curso, no permitir clics
  if (isAnimating) return;

  const p = points[index];
  const coords = p.geometry.coordinates.slice(0, 2);

  // Encontrar dónde está ese punto en la línea
  const targetIndex = encontrarIndiceMasCercano(coords);

  // Iniciar la animación
  isAnimating = true; // Bloquear clics
  animarMovimiento(targetIndex, () => {
    isAnimating = false; // Desbloquear clics al finalizar la animación
  });

  // Actualizar la clase 'activo' en los puntos
  document.querySelectorAll('.marcador-mapa').forEach((el, i) => {
    if (i === index) {
      el.classList.add('activo');
    } else {
      el.classList.remove('activo');
    }
  });

  current = index;
}

// ==============================
// 10. CONTROLES
// ==============================

function siguiente() {
  if (current < points.length - 1) {
    irA(current + 1);
  }
}

function anterior() {
  if (current > 0) {
    irA(current - 1);
  }
}

function calcularBearing(c1, c2) {
  const dx = c2[0] - c1[0];
  const dy = c2[1] - c1[1];

  const angle = Math.atan2(dx, dy) * (180 / Math.PI);

  return angle;
}

function iniciarEnPrimerPunto() {

  // punto 1 (primer elemento ordenado)
  const p = points[0];
  const coords = p.geometry.coordinates.slice(0, 2);

  // encontrar su posición en la línea
  const indexEnRuta = encontrarIndiceMasCercano(coords);

  // fijar estado interno
  routeIndex = indexEnRuta;
  current = 0;

  // mover marcador directamente (sin animación)
  markerAnimado.setLngLat(routeCoords[indexEnRuta]);

  // mover mapa
   map.flyTo({
    center: coords,
    zoom: 11,
    duration: 3000
  });

  // opcional: cargar primera imagen
  // mostrarImagen(p.properties.Name);
}

function mostrarLightbox(src) {
  const lightbox = document.getElementById('lightbox');
  const img = document.getElementById('lightbox-img');

  img.src = src;
  fadeIn(lightbox,800);
}

function cerrarLightbox() {
  fadeOut(document.getElementById('lightbox'), 500);

}

document.getElementById('lightbox-close')
  .addEventListener('click', cerrarLightbox);

document.querySelector('.lightbox-overlay')
  .addEventListener('click', cerrarLightbox);




function fadeOut(elemento, tiempo) {
  var t = tiempo / 1000;
  elemento.style.transition = "opacity "+t+"s";
  elemento.style.opacity = 0;
  setTimeout(() => {
      elemento.style.display = "none";
  }, tiempo);
}

function fadeIn(elemento, tiempo) {
  var t = tiempo / 1000;
  elemento.style.display = "block";

  setTimeout(() => {
    elemento.style.transition = "opacity "+t+"s";
    elemento.style.opacity = 1;
  }, 10);
}
