import { readFileSync } from 'fs';
const d = JSON.parse(readFileSync('./public/bangalore_roads_merged.geojson', 'utf8'));
// Get 200 normal + 20 healed chains, output as compact JS array
const normal = d.features.filter(f => !f.properties.isHealed).slice(0, 200);
const healed = d.features.filter(f => f.properties.isHealed).slice(0, 20);
const out = [...normal, ...healed].map(f => ({
  h: f.properties.isHealed ? 1 : 0,
  c: f.geometry.coordinates
}));
console.log(JSON.stringify(out));
