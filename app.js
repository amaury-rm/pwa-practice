const elements = {
  getLocation: document.getElementById("get-location"),
  status: document.getElementById("location-status"),
  latitude: document.getElementById("latitude"),
  longitude: document.getElementById("longitude"),
  accuracy: document.getElementById("accuracy"),
  error: document.getElementById("error-message"),
  info: document.getElementById("info-message"),
  mapFallback: document.getElementById("map-fallback"),
  startTracking: document.getElementById("start-tracking"),
  stopTracking: document.getElementById("stop-tracking"),
  clearDestination: document.getElementById("clear-destination"),
  vibrateArrival: document.getElementById("vibrate-arrival"),
  arrivalRadius: document.getElementById("arrival-radius"),
  distance: document.getElementById("distance"),
  arrivalMessage: document.getElementById("arrival-message")
};

const ARRIVAL_RADIUS_METERS = 50;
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
let watchId = null;
let destination = null;
let destinationMarker = null;
let arrivalRadiusMeters = ARRIVAL_RADIUS_METERS;
let hasArrived = false;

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
  map.on("click", (event) => setDestination(event.latlng));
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

  updateDestination();
}

function updateControlState() {
  elements.getLocation.disabled = isLocating || watchId !== null;
  elements.startTracking.disabled = isLocating || watchId !== null;
  elements.stopTracking.disabled = watchId === null;
  elements.clearDestination.disabled = destination === null;
  elements.vibrateArrival.disabled = !hasArrived || typeof navigator.vibrate !== "function";
}

function updateDestination() {
  hasArrived = false;
  elements.arrivalMessage.dataset.arrived = "false";

  if (!destination) {
    elements.distance.textContent = "—";
    elements.arrivalMessage.textContent = "Selecciona un destino en el mapa.";
  } else if (!currentPosition) {
    elements.distance.textContent = "—";
    elements.arrivalMessage.textContent = "Obtén tu ubicación para calcular la distancia.";
  } else {
    const distanceMeters = map.distance(
      [currentPosition.latitude, currentPosition.longitude], destination
    );
    elements.distance.textContent = `${Math.round(distanceMeters)} m`;
    hasArrived = distanceMeters <= arrivalRadiusMeters;
    if (hasArrived) {
      elements.arrivalMessage.dataset.arrived = "true";
      elements.arrivalMessage.textContent = typeof navigator.vibrate === "function"
        ? "¡Llegaste al destino! Puedes presionar «Vibrar al llegar»."
        : "¡Llegaste al destino! Este navegador no admite vibración; la llegada se indica aquí.";
    } else {
      elements.arrivalMessage.textContent = `Destino a ${Math.round(distanceMeters)} m. Radio de llegada: ${arrivalRadiusMeters} m.`;
    }
  }

  updateControlState();
}

function setDestination(point) {
  destination = point;
  if (destinationMarker) {
    destinationMarker.setLatLng(point);
  } else {
    const icon = L.divIcon({ className: "destination-pin", iconSize: [30, 30], iconAnchor: [15, 15] });
    destinationMarker = L.marker(point, { icon }).addTo(map).bindPopup("Destino");
  }
  updateDestination();
}

function clearDestination() {
  if (destinationMarker) map.removeLayer(destinationMarker);
  destinationMarker = null;
  destination = null;
  updateDestination();
}

function vibrateArrival() {
  if (!hasArrived || typeof navigator.vibrate !== "function") return;
  const vibrated = navigator.vibrate([200, 100, 200]);
  elements.arrivalMessage.textContent = vibrated
    ? "¡Llegaste al destino! Se solicitó la vibración."
    : "¡Llegaste al destino! El dispositivo no pudo vibrar; verifica sus ajustes.";
}

function startTracking() {
  if (watchId !== null || isLocating || !canUseGeolocation()) return;

  setMessage(elements.error, "");
  setStatus("Iniciando seguimiento…", "loading");
  watchId = navigator.geolocation.watchPosition(
    (position) => {
      showPosition(position);
      setStatus("Seguimiento activo", "success");
    },
    (error) => {
      if (error.code === 1) stopTracking(false);
      handleLocationError(error);
    },
    geolocationOptions
  );
  updateControlState();
}

function stopTracking(announce = true) {
  if (watchId === null) return;
  navigator.geolocation.clearWatch(watchId);
  watchId = null;
  updateControlState();
  if (announce) setStatus("Seguimiento detenido");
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
  if (isLocating || watchId !== null || !canUseGeolocation()) return;

  isLocating = true;
  updateControlState();
  setStatus("Obteniendo ubicación…", "loading");
  setMessage(elements.error, "");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      isLocating = false;
      updateControlState();
      showPosition(position);
    },
    (error) => {
      isLocating = false;
      updateControlState();
      handleLocationError(error);
    },
    geolocationOptions
  );
}

elements.getLocation.addEventListener("click", requestPosition);
elements.startTracking.addEventListener("click", startTracking);
elements.stopTracking.addEventListener("click", () => stopTracking());
elements.clearDestination.addEventListener("click", clearDestination);
elements.vibrateArrival.addEventListener("click", vibrateArrival);
elements.arrivalRadius.addEventListener("change", () => {
  const radius = Number(elements.arrivalRadius.value);
  if (!Number.isFinite(radius) || radius < 10 || radius > 1000) {
    elements.arrivalRadius.value = String(arrivalRadiusMeters);
    return;
  }
  arrivalRadiusMeters = radius;
  updateDestination();
});
window.addEventListener("online", updateConnectivityStatus);
window.addEventListener("offline", updateConnectivityStatus);
initializeMap();
updateControlState();
updateConnectivityStatus();
registerServiceWorker();
