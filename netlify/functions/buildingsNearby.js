const fetch = require('node-fetch');
const proj4 = require('proj4');

// EPSG:3301 Estonian Coordinate System of 1997
proj4.defs(
  'EPSG:3301',
  '+proj=lcc +lat_0=57.51755393055556 +lon_0=24.0 +lat_1=59.33333333333334 +lat_2=58.0 +x_0=500000 +y_0=6375000 +datum=GRS80 +units=m +no_defs'
);

const WFS_URL = 'https://gsavalik.envir.ee/geoserver/etak/wfs';

function getAdsOid(props) {
  if (!props) return null;
  const keys = Object.keys(props);
  const key = keys.find((k) => /ads_oid/i.test(k));
  return key ? String(props[key]) : null;
}

function getHeightMeters(props) {
  if (!props) return 12;
  let bestMeters = 0;
  let bestWeight = -1;

  Object.keys(props).forEach((k) => {
    const v = parseFloat(props[k]);
    if (!isFinite(v)) return;

    const keyLower = String(k).toLowerCase();
    if (!/korgus|kõrgus|height/i.test(keyLower)) return;

    // WFS also includes `korgusallika_id` which is an ID (not a height).
    if (/allika/i.test(keyLower) && !keyLower.includes('height')) return;

    let meters = v;
    if (keyLower.includes('_m')) {
      // `..._m` is already meters (e.g. `korgus_m: 22`).
      meters = v;
    } else {
      // Fallback heuristics if units are not obvious.
      if (v >= 150 && v <= 450) meters = v / 10; // decimeters
      else if (v >= 15000 && v <= 45000) meters = v / 1000; // millimeters
    }

    if (meters < 2 || meters > 300) return;

    // Prefer explicit meters fields over ambiguous ones.
    const weight = keyLower.includes('_m') ? 100 : keyLower.includes('korgus') ? 70 : 50;
    if (weight > bestWeight || (weight === bestWeight && meters > bestMeters)) {
      bestWeight = weight;
      bestMeters = meters;
    }
  });

  return bestWeight >= 0 ? bestMeters : 12;
}

function ringAreaM2(ring) {
  // ring: [[x,y], ...] in EPSG:3301, x=easting, y=northing
  if (!Array.isArray(ring) || ring.length < 4) return 0;
  let area2 = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    area2 += p1[0] * p2[1] - p2[0] * p1[1];
  }
  return Math.abs(area2) / 2;
}

exports.handler = async (event) => {
  const qs = event.queryStringParameters || {};
  const lat = parseFloat(qs.lat);
  const lon = parseFloat(qs.lon);
  const radius = Number.isFinite(parseFloat(qs.radius)) ? parseFloat(qs.radius) : 200;

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing or invalid lat/lon' }) };
  }

  try {
    const [x3301, y3301] = proj4('WGS84', 'EPSG:3301', [lon, lat]);
    const size = radius;
    const bbox = `${x3301 - size},${y3301 - size},${x3301 + size},${y3301 + size},EPSG:3301`;

    const wfsParams = new URLSearchParams({
      service: 'WFS',
      version: '2.0.0',
      request: 'GetFeature',
      typeNames: 'etak:e_401_hoone_ka',
      bbox,
      outputFormat: 'application/json',
    });

    const wfsRes = await fetch(`${WFS_URL}?${wfsParams}`);
    if (!wfsRes.ok) {
      return { statusCode: 502, body: JSON.stringify({ error: 'WFS request failed', status: wfsRes.status }) };
    }

    const wfs = await wfsRes.json();
    const features = Array.isArray(wfs.features) ? wfs.features : [];

    const buildings = [];
    for (const feature of features) {
      const props = feature.properties || {};
      const geom = feature.geometry;
      if (!geom || geom.type !== 'Polygon' || !geom.coordinates) continue;

      const outer = geom.coordinates?.[0];
      if (!Array.isArray(outer) || outer.length < 4) continue;

      const area = ringAreaM2(outer);
      if (area < 200) continue;

      const ringWgs84 = outer.map(([x, y]) => {
        const [lon, lat] = proj4('EPSG:3301', 'WGS84', [x, y]);
        return [lat, lon];
      });

      buildings.push({
        id: getAdsOid(props) || props.ogc_fid || null,
        height: getHeightMeters(props),
        footprint3301: outer,
        footprintWgs84: ringWgs84,
      });
    }

    return { statusCode: 200, body: JSON.stringify({ buildings }) };
  } catch (err) {
    console.error('buildingsNearby error', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message || 'Server error' }) };
  }
};

