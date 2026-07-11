import { readFileSync } from 'fs';
const d = JSON.parse(readFileSync('./public/bangalore_roads_merged.geojson', 'utf8'));
let minLon=Infinity,maxLon=-Infinity,minLat=Infinity,maxLat=-Infinity;
d.features.forEach(f => f.geometry.coordinates.forEach(([lon,lat]) => {
  if(lon<minLon)minLon=lon; if(lon>maxLon)maxLon=lon;
  if(lat<minLat)minLat=lat; if(lat>maxLat)maxLat=lat;
}));
console.log('lon:', minLon.toFixed(5), 'to', maxLon.toFixed(5));
console.log('lat:', minLat.toFixed(5), 'to', maxLat.toFixed(5));
console.log('center lon:', ((minLon+maxLon)/2).toFixed(5), 'lat:', ((minLat+maxLat)/2).toFixed(5));
