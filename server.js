/**
 * Backend proxy for Estonian building footprint by address.
 * - Geocodes address via Maa-amet In-ADS Geocoder API
 * - Fetches building footprint via ETAK WFS (gsavalik.envir.ee)
 * - Transforms geometry from EPSG:3301 (Estonia) to WGS84 for Leaflet
 * - Provides lightweight address suggestions for autocomplete
 */
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import proj4 from 'proj4';
import fs from 'node:fs/promises';
import path from 'node:path';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static('public'));

// EPSG:3301 Estonian Coordinate System of 1997 (Northing, Easting in metres)
// GeoServer returns coordinates as [Easting, Northing] in the polygon
proj4.defs(
  'EPSG:3301',
  '+proj=lcc +lat_0=57.51755393055556 +lon_0=24.0 +lat_1=59.33333333333334 +lat_2=58.0 +x_0=500000 +y_0=6375000 +datum=GRS80 +units=m +no_defs'
);

const GEOCODER_URL = 'https://inaadress.maaamet.ee/geocoder-api/api/online';
const WFS_URL = 'https://gsavalik.envir.ee/geoserver/etak/wfs';
const SAVED_PROFILES_FILE = path.join(process.cwd(), 'public', 'saved-profiles.json');

async function readSavedProfilesFile() {
  try {
    const raw = await fs.readFile(SAVED_PROFILES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    // Missing/invalid file -> treat as empty.
    return [];
  }
}

async function writeSavedProfilesFile(list) {
  const safe = Array.isArray(list) ? list : [];
  await fs.writeFile(SAVED_PROFILES_FILE, JSON.stringify(safe, null, 2), 'utf8');
}

/**
 * Transform a polygon from EPSG:3301 (x=Easting, y=Northing) to WGS84 [lon, lat].
 * GeoServer ETAK returns rings as [x, y] in 3301.
 */
function transformPolygon3301ToWGS84(rings) {
  return rings.map((ring) =>
    ring.map(([x3301, y3301]) => {
      const [lon, lat] = proj4('EPSG:3301', 'WGS84', [x3301, y3301]);
      return [lon, lat];
    })
  );
}

/**
 * GET /api/suggest?text=Raua
 * Returns { suggestions: [ { address }, ... ] }
 */
app.get('/api/suggest', async (req, res) => {
  const text = req.query.text?.trim();
  if (!text) {
    return res.status(400).json({ error: 'Missing query parameter: text' });
  }

  try {
    const geoRes = await fetch(
      `${GEOCODER_URL}?text=${encodeURIComponent(text)}`
    );
    if (!geoRes.ok) {
      return res.status(502).json({
        error: 'Geocoder request failed',
        status: geoRes.status,
      });
    }
    const geo = await geoRes.json();

    const list = Array.isArray(geo) ? geo : geo ? [geo] : [];
    const q = text.toLowerCase();

    function pickAddress(item) {
      return (
        item.normaddress ||
        item.address ||
        item.origaddress ||
        ''
      );
    }

    const seen = new Set();
    const candidates = [];
    list.forEach((item) => {
      const addr = pickAddress(item);
      if (!addr) return;
      const lower = addr.toLowerCase();
      if (!lower.includes(q)) return;
      if (seen.has(lower)) return;
      seen.add(lower);
      candidates.push(addr);
    });

    function score(addr) {
      const lower = addr.toLowerCase();
      const idx = lower.indexOf(q);
      if (idx === -1) return Number.POSITIVE_INFINITY;
      let s = idx;
      if (idx === 0) s -= 2;
      return s + addr.length * 0.01;
    }

    const sorted = candidates
      .sort((a, b) => score(a) - score(b))
      .slice(0, 6);

    const suggestions = sorted.map((address) => ({ address }));

    res.json({ suggestions });
  } catch (err) {
    console.error('/api/suggest', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

/**
 * GET /api/building?address=Raua%2024
 * Returns { center: [lat, lon], footprint: GeoJSON Polygon (WGS84), address, error? }
 */
app.get('/api/building', async (req, res) => {
  const address = req.query.address?.trim();
  if (!address) {
    return res.status(400).json({ error: 'Missing query parameter: address' });
  }

  try {
    // 1) Geocode address
    const geoRes = await fetch(
      `${GEOCODER_URL}?text=${encodeURIComponent(address)}`
    );
    if (!geoRes.ok) {
      return res.status(502).json({
        error: 'Geocoder request failed',
        status: geoRes.status,
      });
    }
    const geo = await geoRes.json();

    // Single result: geocode object; multiple might be in array - normalize
    const first = Array.isArray(geo) ? geo[0] : geo;
    if (!first || !first.adsoid) {
      return res.status(404).json({
        error: 'Address not found or has no building (ADS) object',
        address,
      });
    }

    // Geocoder returns: b = longitude, l = latitude (Estonian naming)
    const lat = first.l;
    const lon = first.b;
    const adsoid = first.adsoid;
    const normAddress = first.normaddress || address;

    // 2) Fetch building footprint by ADS OID from ETAK WFS
    const cql = `ads_oid='${adsoid.replace(/'/g, "''")}'`;
    const wfsParams = new URLSearchParams({
      service: 'WFS',
      version: '2.0.0',
      request: 'GetFeature',
      typeNames: 'etak:e_401_hoone_ka',
      CQL_FILTER: cql,
      outputFormat: 'application/json',
    });
    const wfsRes = await fetch(`${WFS_URL}?${wfsParams}`);
    if (!wfsRes.ok) {
      return res.status(502).json({
        error: 'WFS request failed',
        status: wfsRes.status,
      });
    }
    const wfs = await wfsRes.json();

    if (
      !wfs.features ||
      wfs.features.length === 0
    ) {
      return res.status(404).json({
        error: 'No building footprint found for this address',
        address: normAddress,
        center: [lat, lon],
      });
    }

    const feature = wfs.features[0];
    const geom = feature.geometry;
    if (!geom || geom.type !== 'Polygon' || !geom.coordinates) {
      return res.status(502).json({
        error: 'Invalid building geometry',
        address: normAddress,
      });
    }

    // 3) Transform polygon from EPSG:3301 to WGS84
    const coordinatesWGS84 = transformPolygon3301ToWGS84(geom.coordinates);

    res.json({
      address: normAddress,
      center: [lat, lon],
      footprint: {
        type: 'Polygon',
        coordinates: coordinatesWGS84,
      },
      properties: feature.properties || {},
    });
  } catch (err) {
    console.error('/api/building', err);
    res.status(500).json({
      error: err.message || 'Server error',
    });
  }
});

/**
 * GET /api/buildingByPoint?lat=59.437&lon=24.7536
 * Returns closest building footprint at clicked map location.
 */
app.get('/api/buildingByPoint', async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: 'Missing or invalid lat/lon' });
  }

  try {
    // Transform click from WGS84 to EPSG:3301 for ETAK
    const [x3301, y3301] = proj4('WGS84', 'EPSG:3301', [lon, lat]);
    const size = 1; // 1 m buffer in each direction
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
      return res.status(502).json({
        error: 'WFS request failed',
        status: wfsRes.status,
      });
    }
    const wfs = await wfs.json();

    if (!wfs.features || wfs.features.length === 0) {
      return res.status(404).json({
        error: 'No building footprint found at this location',
        center: [lat, lon],
      });
    }

    const feature = wfs.features[0];
    const geom = feature.geometry;
    if (!geom || geom.type !== 'Polygon' || !geom.coordinates) {
      return res.status(502).json({
        error: 'Invalid building geometry',
        center: [lat, lon],
      });
    }

    const coordinatesWGS84 = transformPolygon3301ToWGS84(geom.coordinates);

    const props = feature.properties || {};
    let addressLabel = 'Kaardilt valitud hoone';
    for (const key of Object.keys(props)) {
      if (/aadress/i.test(key) && props[key]) {
        addressLabel = String(props[key]);
        break;
      }
    }

    res.json({
      address: addressLabel,
      center: [lat, lon],
      footprint: {
        type: 'Polygon',
        coordinates: coordinatesWGS84,
      },
      properties: feature.properties || {},
    });
  } catch (err) {
    console.error('/api/buildingByPoint', err);
    res.status(500).json({
      error: err.message || 'Server error',
    });
  }
});

/**
 * GET /api/buildingsNearby?lat=...&lon=...&radius=200
 * Returns nearby building footprints + heights within a radius.
 * - Filters out small footprints (area < 200 m^2)
 * - Height fallback: 12m
 * - Returned footprint ring is in EPSG:3301 (for fast projected geometry on the client)
 */
app.get('/api/buildingsNearby', async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  const radius = Number.isFinite(parseFloat(req.query.radius))
    ? parseFloat(req.query.radius)
    : 200;

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: 'Missing or invalid lat/lon' });
  }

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
        meters = v;
      } else {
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
      return res.status(502).json({
        error: 'WFS request failed',
        status: wfsRes.status,
      });
    }
    const wfs = await wfsRes.json();

    const features = Array.isArray(wfs.features) ? wfs.features : [];
    const buildings = [];

    for (const feature of features) {
      const props = feature.properties || {};
      const geom = feature.geometry;
      if (!geom || geom.type !== 'Polygon' || !geom.coordinates) continue;
      const rings = geom.coordinates;
      const outer = rings[0];
      if (!Array.isArray(outer) || outer.length < 4) continue;

      // Filter small footprints
      const area = ringAreaM2(outer);
      if (area < 200) continue;

      const height = getHeightMeters(props);
      const id = getAdsOid(props) || props.ogc_fid || null;

      // Return projected ring for fast occlusion
      const ringWgs84 = outer.map(([x3301, y3301]) => {
        const [lon, lat] = proj4('EPSG:3301', 'WGS84', [x3301, y3301]);
        return [lat, lon];
      });
      buildings.push({
        id,
        height,
        footprint3301: outer,
        footprintWgs84: ringWgs84,
      });
    }

    res.json({ buildings });
  } catch (err) {
    console.error('/api/buildingsNearby error', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

/**
 * GET /api/savedProfiles
 * Returns saved profile snapshots persisted in project folder.
 */
app.get('/api/savedProfiles', async (_req, res) => {
  try {
    const list = await readSavedProfilesFile();
    res.json({ profiles: list });
  } catch (err) {
    console.error('/api/savedProfiles error', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

/**
 * POST /api/saveProfileSnapshot
 * Persists one profile snapshot into project folder file.
 */
app.post('/api/saveProfileSnapshot', async (req, res) => {
  try {
    const record = req.body || {};
    if (!record || typeof record !== 'object') {
      return res.status(400).json({ error: 'Missing profile payload' });
    }
    if (!record.circularSvg || !record.timeSvg) {
      return res.status(400).json({ error: 'Missing graph SVG content' });
    }

    const list = await readSavedProfilesFile();
    const entry = {
      id: record.id || Date.now(),
      savedAt: record.savedAt || new Date().toISOString(),
      address: record.address || '',
      categoryValue: Number(record.categoryValue) || null,
      categoryLabel: record.categoryLabel || '',
      circularSvg: String(record.circularSvg || ''),
      timeSvg: String(record.timeSvg || ''),
      selectedHours:
        record.selectedHours == null ? null : Number(record.selectedHours),
      maxHours: record.maxHours == null ? null : Number(record.maxHours),
    };

    list.unshift(entry);
    const trimmed = list.slice(0, 40);
    await writeSavedProfilesFile(trimmed);
    res.json({ ok: true, count: trimmed.length });
  } catch (err) {
    console.error('/api/saveProfileSnapshot error', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
