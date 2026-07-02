import express from 'express';
import { getFeatureFlags } from '../config/featureFlags.js';
import { cocktaildbClient } from '../services/cocktaildbClient.js';
import cache from '../middleware/cache.js';

const router = express.Router();

// GET /api/features - Expose backend feature flags to client
router.get('/features', (req, res) => {
  return res.json(getFeatureFlags());
});

// GET /api/meta/nutrition-ranges (cached) - Slider min/max limits
router.get('/nutrition-ranges', cache(), async (req, res, next) => {
  try {
    const data = await cocktaildbClient.get('/cocktailRecipe-search/metadata');
    return res.json(data);
  } catch (error) {
    console.warn(`Could not fetch upstream metadata bounds: ${error.message}. Returning fallback slider ranges.`);
    // Fallback bounds if upstream metadata is unreachable
    return res.json({
      Calories: { min: 0, max: 1000 },
      Carbohydrates: { min: 0, max: 200 },
      Protein: { min: 0, max: 50 },
      Fat: { min: 0, max: 50 }
    });
  }
});

export default router;
