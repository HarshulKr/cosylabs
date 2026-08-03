import express from 'express';
import axios from 'axios';

const router = express.Router();

// In-memory cache for PubChem structure PNGs. Structures never change for a
// given CID, so once fetched they can be cached indefinitely (bounded by
// entry count so this can't grow without limit).
const imageCache = new Map();
const MAX_CACHE_ENTRIES = 1000;

// PubChem's PUG-REST throttles aggressively (~5 req/s) and returns 503 once
// tripped. Pages here can request a dozen+ structures at once, so requests
// are serialized through a small concurrency limiter instead of firing all
// at once and getting rate-limited.
const MAX_CONCURRENT = 3;
let activeCount = 0;
const queue = [];

const runNext = () => {
  if (activeCount >= MAX_CONCURRENT || queue.length === 0) return;
  activeCount += 1;
  const { task, resolve, reject } = queue.shift();
  task().then(resolve, reject).finally(() => {
    activeCount -= 1;
    runNext();
  });
};

const withConcurrencyLimit = (task) => new Promise((resolve, reject) => {
  queue.push({ task, resolve, reject });
  runNext();
});

const fetchStructurePng = (pubchemId) => withConcurrencyLimit(async () => {
  const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${pubchemId}/PNG`;

  // A single retry absorbs transient 503s without hammering PubChem.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 8000 });
      return {
        buffer: Buffer.from(response.data),
        contentType: response.headers['content-type'] || 'image/png'
      };
    } catch (err) {
      if (attempt === 1) throw err;
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  return null;
});

router.get('/:pubchemId', async (req, res) => {
  const { pubchemId } = req.params;

  if (!/^\d+$/.test(pubchemId)) {
    return res.status(400).send('Invalid pubchemId parameter format');
  }

  const cached = imageCache.get(pubchemId);
  if (cached) {
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
    return res.send(cached.buffer);
  }

  try {
    const result = await fetchStructurePng(pubchemId);

    if (imageCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = imageCache.keys().next().value;
      imageCache.delete(oldestKey);
    }
    imageCache.set(pubchemId, result);

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
    return res.send(result.buffer);
  } catch (err) {
    console.warn(`PubChem structure fetch failed for CID ${pubchemId}:`, err.message);
    return res.status(502).send('Structure image unavailable');
  }
});

export default router;
