const fs = require('node:fs/promises');
const path = require('node:path');

const SAVED_FILE = path.join(process.cwd(), 'public', 'saved-profiles.json');

exports.handler = async () => {
  try {
    const raw = await fs.readFile(SAVED_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const profiles = Array.isArray(parsed) ? parsed : [];
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profiles }),
    };
  } catch (e) {
    // Missing/invalid file -> empty list fallback.
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profiles: [] }),
    };
  }
};
