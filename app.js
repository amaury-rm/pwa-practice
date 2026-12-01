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

let map = null;
let currentMarker = null;
let accuracyCircle = null;
let currentPosition = null;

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
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> colaboradores'
  }).addTo(map);
  elements.mapFallback.hidden = true;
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

function requestPosition() {
  if (!navigator.geolocation) {
    setStatus("Ubicación no disponible", "error");
    setMessage(elements.error, "Este navegador no admite geolocalización.");
    return;
  }

  setStatus("Obteniendo ubicación…", "loading");
  setMessage(elements.error, "");
  navigator.geolocation.getCurrentPosition(showPosition, () => {
    setStatus("No se pudo obtener la ubicación", "error");
    setMessage(elements.error, "No se pudo obtener tu ubicación. Inténtalo de nuevo.");
  });
}

elements.getLocation.addEventListener("click", requestPosition);
initializeMap();
