const fetch = require('node-fetch');
const proj4 = require('proj4');

// EPSG:3301 Estonian Coordinate System of 1997
proj4.defs(
  'EPSG:3301',
  '+proj=lcc +lat_0=57.51755393055556 +lon_0=24.0 +lat_1=59.33333333333334 +lat_2=58.0 +x_0=500000 +y_0=6375000 +datum=GRS80 +units=m +no_defs'
);

const GEOCODER_URL = 'https://inaadress.maaamet.ee/geocoder-api/api/online';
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
  const address = (qs.address || '').trim();
  if (!address) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing query parameter: address' }),
    };
  }

  try {
    const geoRes = await fetch(
      `${GEOCODER_URL}?text=${encodeURIComponent(address)}`
    );
    if (!geoRes.ok) {
    return {
        statusCode: 502,
        body: JSON.stringify({
          error: 'Geocoder request failed',
          status: geoRes.status,
        }),
      };
    }
    const geo = await geoRes.json();

    const first = Array.isArray(geo) ? geo[0] : geo;
    if (!first || !first.adsoid) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: 'Address not found or has no building (ADS) object',
          address,
        }),
      };
    }

    const lat = first.l;
    const lon = first.b;
    const adsoid = first.adsoid;
    const normAddress = first.normaddress || address;

    const cql = "ads_oid='" + adsoid.replace(/'/g, "''") + "'";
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
          error: 'No building footprint found for this address',
          address: normAddress,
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
          address: normAddress,
        }),
      };
    }

    const coordinatesWGS84 = transformPolygon3301ToWGS84(geom.coordinates);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        address: normAddress,
        center: [lat, lon],
        footprint: {
          type: 'Polygon',
          coordinates: coordinatesWGS84,
        },
        properties: feature.properties || {},
      }),
    };
  } catch (err) {
    console.error('Netlify function /building error', err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: err.message || 'Server error',
      }),
    };
  }
};
