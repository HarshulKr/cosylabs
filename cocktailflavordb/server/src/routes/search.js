import express from 'express';
import { cocktaildbClient } from '../services/cocktaildbClient.js';

const router = express.Router();

// GET /api/cocktails/search/title?q=
router.get('/title', async (req, res, next) => {
  try {
    const q = req.query.q || '';
    const data = await cocktaildbClient.get('/cocktailRecipe-search/Name', {
      params: {
        recipeName: q
      }
    });
    return res.json(data);
  } catch (error) {
    next(error);
  }
});

// GET /api/cocktails/suggest?q=
router.get('/suggest', async (req, res, next) => {
  try {
    const q = req.query.q || '';
    const data = await cocktaildbClient.get('/cocktailRecipe-search/suggestions', {
      params: {
        query: q,
        limit: 10
      }
    });
    return res.json(data);
  } catch (error) {
    next(error);
  }
});

// POST /api/cocktails/search/ingredients
router.post('/ingredients', async (req, res, next) => {
  try {
    const { used = [], notUsed = [], page = 1 } = req.body;

    // Use the advancedSearch endpoint to handle both positive and negative ingredient filters
    const data = await cocktaildbClient.post('/cocktailRecipe-search/advancedSearch', {
      includeIngredients: Array.isArray(used) ? used : [used].filter(Boolean),
      excludeIngredients: Array.isArray(notUsed) ? notUsed : [notUsed].filter(Boolean),
      page: parseInt(page, 10) || 1,
      page_size: 10
    });

    return res.json(data);
  } catch (error) {
    next(error);
  }
});

// GET /api/cocktails/search/flavour-compound?q=
router.get('/flavour-compound', async (req, res, next) => {
  try {
    const q = req.query.q || '';
    if (!q.trim()) {
      return res.json([]);
    }

    // 1. Search for matching flavor molecules to get pubchem_id
    const searchData = await cocktaildbClient.get('/cocktailRecipe-search/flavors', {
      params: {
        'molecule-name': q,
        page: 1,
        page_size: 5
      }
    });

    let molecules = [];
    if (searchData && typeof searchData === 'object') {
      molecules = searchData.payload || searchData.results || searchData.data || [];
    }
    if (!Array.isArray(molecules) || molecules.length === 0) {
      return res.json([]);
    }

    // Pick the first matching molecule
    const firstMolecule = molecules[0];
    const pubchemId = firstMolecule.pubchem_id;
    if (!pubchemId) {
      return res.json([]);
    }

    // 2. Fetch cocktails for this molecule
    const page = parseInt(req.query.page, 10) || 1;
    const cocktailsData = await cocktaildbClient.get(`/cocktailRecipe-search/flavors/${pubchemId}/cocktails`, {
      params: {
        page,
        page_size: 10
      }
    });

    let list = [];
    if (cocktailsData && typeof cocktailsData === 'object') {
      list = cocktailsData.payload || cocktailsData.results || cocktailsData.data || [];
    }

    return res.json(list);
  } catch (error) {
    next(error);
  }
});

export default router;
