FROM nginx/nginx-unprivileged:stable-alpine

COPY index.html styles.css app.js sw.js manifest.json icon-192.png icon-512.png /usr/share/nginx/html/
COPY vendor/leaflet/ /usr/share/nginx/html/vendor/leaflet/

EXPOSE 8080
