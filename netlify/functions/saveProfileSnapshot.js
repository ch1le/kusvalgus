const fs = require('node:fs/promises');
const path = require('node:path');

const SAVED_FILE = path.join(process.cwd(), 'public', 'saved-profiles.json');

async function readList() {
  try {
    const raw = await fs.readFile(SAVED_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

exports.handler = async (event) => {
  if (event.httpMethod && event.httpMethod.toUpperCase() !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const payload = event.body ? JSON.parse(event.body) : null;
    if (!payload || !payload.circularSvg || !payload.timeSvg) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Missing graph SVG content' }),
      };
    }

    const record = {
      id: payload.id || Date.now(),
      savedAt: payload.savedAt || new Date().toISOString(),
      address: payload.address || '',
      categoryValue: Number(payload.categoryValue) || null,
      categoryLabel: payload.categoryLabel || '',
      circularSvg: String(payload.circularSvg || ''),
      timeSvg: String(payload.timeSvg || ''),
      selectedHours: payload.selectedHours == null ? null : Number(payload.selectedHours),
      maxHours: payload.maxHours == null ? null : Number(payload.maxHours),
    };

    const list = await readList();
    list.unshift(record);
    const trimmed = list.slice(0, 40);
    await fs.writeFile(SAVED_FILE, JSON.stringify(trimmed, null, 2), 'utf8');

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, count: trimmed.length }),
    };
  } catch (e) {
    // On hosted Netlify this may fail due to read-only filesystem.
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: e.message || 'Save failed' }),
    };
  }
};
