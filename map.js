const belarusBounds = [
  [51.2, 23.1], 
  [56.2, 32.8]  
];

const map = L.map('map', {
  scrollWheelZoom: false, 
  attributionControl: false,
  MaxBounds: belarusBounds,
  maxBoundsViscosity: 1.0,
  minzoom: 6
}).setView([53.9, 27.56], 7);


L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);


map.setMaxBounds(belarusBounds);
map.options.minZoom = 6;

let markersGroup = L.layerGroup().addTo(map);

const categoryColors = {
  'Замки': '#b91c1c',
  'Храмы': '#d97706',
  'Природа': '#15803d',
  'Архитектура': '#0284c7',
  'Усадьбы': '#7c3aed'
};

function createCategoryIcon(category) {
  const color = categoryColors[category] || '#0f766e';
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<svg width="26" height="34" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.32));">
      <path d="M12 0C5.373 0 0 5.373 0 12c0 8.25 12 20 12 20s12-11.75 12-20C24 5.373 18.627 0 12 0z" fill="${color}" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="12" cy="11.5" r="4.5" fill="#ffffff"/>
    </svg>`,
    iconSize: [26, 34],
    iconAnchor: [13, 34],
    popupAnchor: [0, -32]
  });
}

function renderMarkers(places) {
  
  markersGroup.clearLayers();

  places.forEach(place => {
    const marker = L.marker([place.lat, place.lng], {
      icon: createCategoryIcon(place.category),
      title: place.title
    });
    marker.bindPopup(`
      <div style="max-width: 210px; font-family: sans-serif; padding: 2px;">
        <img src="${place.image}" alt="${place.title}" style="
          width: 100%;
          height: 110px;
          object-fit: cover;
          border-radius: 8px;
          margin-bottom: 8px;
          display: block;
        ">
        <h4 style="margin: 0 0 4px; font-size: 15px; color: #1f2937; line-height: 1.2;">
          ${place.title}
        </h4>
        <p style="margin: 0 0 8px; font-size: 12px; color: #6b7280;">
          ${place.category} • ${place.region} обл.
        </p>
        <button onclick="openModal('${place.id}')" style="
          display: block;
          width: 100%;
          border: none;
          text-align: center;
          background-color: #1b534b;
          color: #ffffff;
          padding: 6px 0;
          border-radius: 6px;
          font-size: 12px;
          cursor: pointer;
          font-weight: 600;
        ">Подробнее</button>
      </div>
    `);
    markersGroup.addLayer(marker);
  });
}

function focusOnMap(lat, lng) {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  map.flyTo([lat, lng], 13);
}

setTimeout(() => {
  map.invalidateSize();
}, 200);

map.on('click', () => {
  map.scrollWheelZoom.enable();
});

map.on('mouseout', () => {
  map.scrollWheelZoom.disable();
});