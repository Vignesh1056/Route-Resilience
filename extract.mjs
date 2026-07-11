import { readFileSync, writeFileSync } from 'fs';
const d = JSON.parse(readFileSync('./public/bangalore_roads_merged.geojson', 'utf8'));
// Take every 3rd normal chain (gives ~7000) + all 262 healed
const normal = d.features.filter(f => !f.properties.isHealed).filter((_, i) => i % 3 === 0);
const healed = d.features.filter(f => f.properties.isHealed);
console.log('normal:', normal.length, 'healed:', healed.length);
const geojson = {
  type: 'FeatureCollection',
  features: [...normal, ...healed].map((f, i) => ({
    type: 'Feature', id: i,
    properties: { h: f.properties.isHealed ? 1 : 0 },
    geometry: { type: 'LineString', coordinates: f.geometry.coordinates }
  }))
};
writeFileSync('./public/blr_roads.geojson', JSON.stringify(geojson));
console.log('written, size:', (JSON.stringify(geojson).length / 1024 / 1024).toFixed(2), 'MB');
