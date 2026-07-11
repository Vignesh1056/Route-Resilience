import fs from 'fs';
console.log('Reading GeoJSON...');
const d = JSON.parse(fs.readFileSync('./public/bangalore_healed_graph.geojson', 'utf8'));
console.log('Features:', d.features.length);

const toLon = px => 77.48 + (px / 22662) * 0.2;
const toLat = py => 13.07 - (py / 22662) * 0.2;

const startMap = new Map();
d.features.forEach((ft, i) => {
  const k = ft.geometry.coordinates[0].join(',');
  if (!startMap.has(k)) startMap.set(k, []);
  startMap.get(k).push(i);
});

const used = new Uint8Array(d.features.length);
const chains = [];

for (let i = 0; i < d.features.length; i++) {
  if (used[i]) continue;
  const ft = d.features[i];
  const raw = [...ft.geometry.coordinates];
  const isHealed = ft.properties.is_healed_segment === 1;
  used[i] = 1;
  let cur = ft;
  for (let iter = 0; iter < 100000; iter++) {
    const c = cur.geometry.coordinates;
    const ek = c[c.length - 1].join(',');
    const nx = (startMap.get(ek) || []).filter(j => !used[j]);
    if (nx.length !== 1) break;
    const nf = d.features[nx[0]];
    used[nx[0]] = 1;
    raw.push(...nf.geometry.coordinates.slice(1));
    cur = nf;
  }
  chains.push({ coords: raw.map(([x, y]) => [toLon(x), toLat(y)]), isHealed });
}

console.log('Chains:', chains.length, 'Healed:', chains.filter(c => c.isHealed).length);

const geojson = {
  type: 'FeatureCollection',
  features: chains.map((c, i) => ({
    type: 'Feature', id: i,
    properties: { isHealed: c.isHealed },
    geometry: { type: 'LineString', coordinates: c.coords }
  }))
};

fs.writeFileSync('./public/bangalore_roads_merged.geojson', JSON.stringify(geojson));
console.log('Written. Size:', fs.statSync('./public/bangalore_roads_merged.geojson').size, 'bytes');
