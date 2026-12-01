const elements = {
  getLocation: document.getElementById("get-location"),
  status: document.getElementById("location-status"),
  latitude: document.getElementById("latitude"),
  longitude: document.getElementById("longitude"),
  accuracy: document.getElementById("accuracy"),
  error: document.getElementById("error-message"),
  info: document.getElementById("info-message"),
  mapFallback: document.getElementById("map-fallback")
};

const geolocationOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 0
};

let map = null;
let currentMarker = null;
let accuracyCircle = null;
let currentPosition = null;
let isLocating = false;

function setStatus(message, state = "idle") {
  elements.status.textContent = message;
  elements.status.dataset.state = state;
}

function setMessage(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function initializeMap() {
  if (map) return;

  if (typeof L === "undefined") {
    elements.mapFallback.textContent = "No se pudo cargar Leaflet. Comprueba tu conexión para usar el mapa.";
    return;
  }

  map = L.map("map").setView([20.2767, -97.9617], 13);
  const tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> colaboradores'
  }).addTo(map);
  tileLayer.on("tileerror", () => {
    if (!navigator.onLine) updateConnectivityStatus();
  });
  elements.mapFallback.hidden = true;
}

function updateConnectivityStatus() {
  setMessage(elements.info, navigator.onLine ? "" : "Sin conexión: puedes usar la interfaz y el GPS, pero los mosaicos externos del mapa pueden no estar disponibles.");
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;

  navigator.serviceWorker.register("./sw.js").catch(() => {
    setMessage(elements.info, "No se pudo activar el modo sin conexión. Recarga la página para volver a intentarlo.");
  });
}

function showPosition(position) {
  const { latitude, longitude, accuracy } = position.coords;
  currentPosition = { latitude, longitude, accuracy };
  elements.latitude.textContent = latitude.toFixed(6) + "°";
  elements.longitude.textContent = longitude.toFixed(6) + "°";
  elements.accuracy.textContent = Math.round(accuracy) + " m";
  setStatus("Ubicación actualizada", "success");
  setMessage(elements.error, "");

  if (!map) return;

  const point = [latitude, longitude];
  map.setView(point, 16);

  if (currentMarker) {
    currentMarker.setLatLng(point);
  } else {
    currentMarker = L.marker(point).addTo(map).bindPopup("Ubicación actual");
  }

  if (accuracyCircle) {
    accuracyCircle.setLatLng(point).setRadius(accuracy);
  } else {
    accuracyCircle = L.circle(point, {
      radius: accuracy,
      color: "#0D9488",
      fillColor: "#0D9488",
      fillOpacity: 0.12,
      weight: 2
    }).addTo(map);
  }
}

function canUseGeolocation() {
  if (!window.isSecureContext) {
    setStatus("Se requiere una conexión segura", "error");
    setMessage(elements.error, "Abre la aplicación en localhost o mediante HTTPS para acceder a tu ubicación.");
    return false;
  }

  if (!navigator.geolocation) {
    setStatus("Ubicación no disponible", "error");
    setMessage(elements.error, "Este navegador no admite geolocalización.");
    return false;
  }

  return true;
}

function handleLocationError(error) {
  const messages = {
    1: "Permiso denegado. Habilita la ubicación para este sitio en la configuración del navegador y vuelve a intentarlo.",
    2: "No se pudo determinar tu posición. Comprueba la señal GPS o la conexión y vuelve a intentarlo.",
    3: "Se agotó el tiempo de espera. Inténtalo de nuevo en un lugar con mejor señal."
  };
  setStatus("No se pudo obtener la ubicación", "error");
  setMessage(elements.error, messages[error.code] || "Ocurrió un error al obtener tu ubicación. Inténtalo de nuevo.");
}

function requestPosition() {
  if (isLocating || !canUseGeolocation()) return;

  isLocating = true;
  elements.getLocation.disabled = true;
  setStatus("Obteniendo ubicación…", "loading");
  setMessage(elements.error, "");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      isLocating = false;
      elements.getLocation.disabled = false;
      showPosition(position);
    },
    (error) => {
      isLocating = false;
      elements.getLocation.disabled = false;
      handleLocationError(error);
    },
    geolocationOptions
  );
}

elements.getLocation.addEventListener("click", requestPosition);
window.addEventListener("online", updateConnectivityStatus);
window.addEventListener("offline", updateConnectivityStatus);
initializeMap();
updateConnectivityStatus();
registerServiceWorker();
