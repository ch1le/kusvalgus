const fetch = require('node-fetch');

const GEOCODER_URL = 'https://inaadress.maaamet.ee/geocoder-api/api/online';

exports.handler = async (event) => {
  const qs = event.queryStringParameters || {};
  const text = (qs.text || '').trim();
  if (!text) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing query parameter: text' }),
    };
  }

  try {
    const geoRes = await fetch(
      `${GEOCODER_URL}?text=${encodeURIComponent(text)}`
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
      if (idx === 0) s -= 2; // strong bonus for prefix match
      return s + addr.length * 0.01;
    }

    const sorted = candidates
      .sort((a, b) => score(a) - score(b))
      .slice(0, 6);

    const suggestions = sorted.map((address) => ({ address }));

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ suggestions }),
    };
  } catch (err) {
    console.error('Netlify function /suggest error', err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: err.message || 'Server error',
      }),
    };
  }
};

