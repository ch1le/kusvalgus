const fetch = require('node-fetch');
const proj4 = require('proj4');

// EPSG:3301 Estonian Coordinate System of 1997
proj4.defs(
  'EPSG:3301',
  '+proj=lcc +lat_0=57.51755393055556 +lon_0=24.0 +lat_1=59.33333333333334 +lat_2=58.0 +x_0=500000 +y_0=6375000 +datum=GRS80 +units=m +no_defs'
);

const WFS_URL = 'https://gsavalik.envir.ee/geoserver/etak/wfs';

function transformPolygon3301ToWGS84(rings) {
  return rings.map((ring) =>
    ring.map(([x3301, y3301]) => {
      const [lon, lat] = proj4('EPSG:3301', 'WGS84', [x3301, y3301]);
      return [lon, lat];
    })
  );
}

exports.handler = async (event) => {
  const qs = event.queryStringParameters || {};
  const lat = parseFloat(qs.lat);
  const lon = parseFloat(qs.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing or invalid lat/lon' }),
    };
  }

  try {
    const [x3301, y3301] = proj4('WGS84', 'EPSG:3301', [lon, lat]);
    const size = 1;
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
      return {
        statusCode: 502,
        body: JSON.stringify({
          error: 'WFS request failed',
          status: wfsRes.status,
        }),
      };
    }
    const wfs = await wfsRes.json();

    if (!wfs.features || wfs.features.length === 0) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: 'No building footprint found at this location',
          center: [lat, lon],
        }),
      };
    }

    const feature = wfs.features[0];
    const geom = feature.geometry;
    if (!geom || geom.type !== 'Polygon' || !geom.coordinates) {
      return {
        statusCode: 502,
        body: JSON.stringify({
          error: 'Invalid building geometry',
          center: [lat, lon],
        }),
      };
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

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        address: addressLabel,
        center: [lat, lon],
        footprint: {
          type: 'Polygon',
          coordinates: coordinatesWGS84,
        },
        properties: feature.properties || {},
      }),
    };
  } catch (err) {
    console.error('Netlify function /buildingByPoint error', err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: err.message || 'Server error',
      }),
    };
  }
};

