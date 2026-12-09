const locationPoint = [38.03328, -78.50122];
const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  className: 'street-map-tiles',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
});
const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Imagery &copy; Esri and its data providers',
  maxZoom: 19,
});
const map = L.map('west-complex-map', { scrollWheelZoom: false, zoomControl: false }).setView(locationPoint, 17);
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.control.scale({ position: 'bottomright', imperial: false }).addTo(map);
map.attributionControl.setPrefix(false);
street.addTo(map);
L.marker(locationPoint, {
  alt: 'Liu Lab at UVA Health West Complex',
  icon: L.divIcon({ className: 'location-pin', html: '<span class="map-pin"></span>', iconSize: [26, 32], iconAnchor: [13, 30], popupAnchor: [0, -28] }),
}).addTo(map).bindPopup(
  '<strong>Liu Lab</strong><br><a href="https://www.google.com/maps/dir/?api=1&amp;destination=38.03328%2C-78.50122">Directions</a>',
  { autoPan: false },
).openPopup();

const controls = document.querySelector('.map-modes');
const buttons = controls.querySelectorAll('button');
const layers = { m: street, k: satellite };
for (const button of buttons) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    for (const option of buttons) {
      const selected = option === button;
      const layer = layers[option.dataset.mapType];
      if (selected) layer.addTo(map);
      else map.removeLayer(layer);
      option.setAttribute('aria-pressed', String(selected));
    }
  });
}
controls.hidden = false;
