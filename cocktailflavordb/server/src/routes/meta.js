import express from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getFeatureFlags } from '../config/featureFlags.js';
import { cocktaildbClient } from '../services/cocktaildbClient.js';
import cache from '../middleware/cache.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// GET /api/meta/base-ingredients (cached) - Curated, illustrated base
// ingredients used by the ingredients page carousel.
router.get('/base-ingredients', cache(), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.pageSize || req.query.page_size, 10) || 20;

    const jsonPath = path.resolve(__dirname, '../data/fallbackIngredients.json');
    const all = JSON.parse(await fs.readFile(jsonPath, 'utf8'));

    // Only ingredients we have artwork for, most used first
    const illustrated = all
      .filter((item) => item.Wikipedia_Img_Link)
      .sort((a, b) => (b.Frequency || 0) - (a.Frequency || 0));

    const startIndex = (page - 1) * pageSize;

    return res.json({
      success: true,
      data: {
        page,
        page_size: pageSize,
        total_results: illustrated.length,
        total_pages: Math.max(1, Math.ceil(illustrated.length / pageSize)),
        results: illustrated.slice(startIndex, startIndex + pageSize)
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
});

export default router;
