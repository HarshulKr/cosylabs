import express from 'express';
import { cocktaildbClient } from '../services/cocktaildbClient.js';
import cache from '../middleware/cache.js';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

router.param('pubchemId', (req, res, next, val) => {
  if (!/^\d+$/.test(val)) {
    return res.status(400).json({ success: false, error: 'Invalid pubchemId parameter format' });
  }
  next();
});

const readFallbackFlavors = async () => {
  const jsonPath = path.resolve(__dirname, '../data/fallbackFlavors.json');
  const rawData = await fs.readFile(jsonPath, 'utf8');
  return JSON.parse(rawData);
};

const readFallbackIngredients = async () => {
  const jsonPath = path.resolve(__dirname, '../data/fallbackIngredients.json');
  const rawData = await fs.readFile(jsonPath, 'utf8');
  return JSON.parse(rawData);
};

const normalizeList = (responseData) => {
  if (Array.isArray(responseData)) return responseData;
  if (responseData && typeof responseData === 'object') {
    return responseData.payload || responseData.results || responseData.data || [];
  }
  return [];
};

const getFlavorById = async (pubchemId) => {
  const fallbacks = await readFallbackFlavors();
  return fallbacks.find(f => String(f.pubchem_id) === String(pubchemId)) || null;
};

// A compound is only surfaced once we can say which ingredients carry it —
// listing compounds with no ingredient associations is a dead end for users.
const hasIngredients = (compound) => Array.isArray(compound?.ingredients) && compound.ingredients.length > 0;

const enrichIngredients = async (ingredients = []) => {
  const fallbacks = await readFallbackIngredients();
  return ingredients.map((item) => {
    const name = item.name || item.Ingredient || item.Ingredient_Name || '';
    const match = fallbacks.find((ingredient) => (
      String(ingredient.Ingredient_ID) === String(item.id) ||
      ingredient.Ingredient?.toLowerCase() === name.toLowerCase() ||
      ingredient.Generic_Name?.toLowerCase() === name.toLowerCase()
    ));

    return {
      id: item.id || match?.Ingredient_ID,
      name: name || match?.Ingredient,
      category: item.category || match?.Generic_Name || 'Ingredient',
      image: item.image || match?.Wikipedia_Img_Link || null,
      wikipedia: item.wikipedia || match?.Wikipedia_Link || null,
      frequency: item.frequency || match?.Frequency || null
    };
  });
};

const cocktailKey = (item) => String(item.id ?? item.Cocktail_ID ?? item.name ?? item.Cocktail_Title ?? '');

// The upstream compound->cocktail mapping is curated separately from (and far
// sparser than) ingredient->cocktail data, so it routinely under-reports: a
// compound whose ingredients include something as common as lime juice will
// still only list a handful of cocktails. Union it with every cocktail known
// for the compound's ingredients so the count reflects reality instead of
// whatever slice happens to be curated for the compound itself.
const mergeCocktailLists = (...lists) => {
  const seen = new Map();
  lists.flat().forEach((item) => {
    const key = cocktailKey(item);
    if (key && !seen.has(key)) seen.set(key, item);
  });
  return Array.from(seen.values());
};

// An ingredient found in a compound is, by definition, used in whatever
// cocktails call for that ingredient.
const deriveCocktailsFromIngredients = async (ingredientNames = []) => {
  const uniqueNames = [...new Set(
    ingredientNames.map((name) => (name || '').trim()).filter(Boolean)
  )];

  if (uniqueNames.length === 0) return [];

  const results = await Promise.allSettled(
    uniqueNames.map((name) => cocktaildbClient.post('/cocktailRecipe-search/advancedSearch', {
      includeIngredients: [name],
      excludeIngredients: [],
      page: 1,
      page_size: 50
    }, { suppress404Warning: true }))
  );

  const seen = new Map();
  results.forEach((result) => {
    if (result.status !== 'fulfilled') return;
    normalizeList(result.value).forEach((item) => {
      const key = String(item.id ?? item.Cocktail_ID ?? item.name ?? item.Cocktail_Title ?? '');
      if (key && !seen.has(key)) seen.set(key, item);
    });
  });

  return Array.from(seen.values());
};

const formatCocktails = (cocktails = []) => cocktails.map((item) => ({
  id: item.id || item.Cocktail_ID,
  name: item.name || item.Cocktail_Title || item.title,
  category: item.category || item.Categories || item.Category || 'Cocktail',
  image_id: item.image_id || item.Image_ID || item.imageId || null,
  image: item.image || item.Image_URL || item.image_url || null,
  rating: item.rating || item.Ratings || null
}));

// Helper to paginated response matching the normal response structure
const paginateList = (list, page, pageSize) => {
  const start = (page - 1) * pageSize;
  const paginated = list.slice(start, start + pageSize);
  return {
    success: true,
    data: {
      results: paginated,
      total_count: list.length,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(list.length / pageSize)
    },
    error: null
  };
};

// GET /api/flavors/search
router.get('/search', cache(), async (req, res, next) => {
  try {
    const q = req.query.q || '';
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.page_size, 10) || 10;

    // Try upstream API first if search term is provided
    if (q.trim()) {
      try {
        const upstreamData = await cocktaildbClient.get('/cocktailRecipe-search/flavors', {
          params: {
            'molecule-name': q,
            page,
            page_size: pageSize
          },
          suppress404Warning: true
        });
        
        let list = [];
        let totalCount = 0;
        
        if (upstreamData && typeof upstreamData === 'object') {
          list = upstreamData.payload || upstreamData.results || upstreamData.data || [];
          totalCount = upstreamData.total_count || list.length;
        } else if (Array.isArray(upstreamData)) {
          list = upstreamData;
          totalCount = list.length;
        }

        // Keep only compounds we can tie to at least one ingredient. Upstream
        // records carry no ingredient list, so fall back to our curated data
        // to decide.
        if (list.length > 0) {
          const curated = await readFallbackFlavors();
          const curatedWithIngredients = new Set(
            curated.filter(hasIngredients).map((item) => String(item.pubchem_id))
          );
          list = list.filter((item) => (
            hasIngredients(item) || curatedWithIngredients.has(String(item.pubchem_id))
          ));
          totalCount = list.length;
        }

        if (list.length > 0) {
          return res.json({
            success: true,
            data: {
              results: list,
              total_count: totalCount,
              page,
              page_size: pageSize,
              total_pages: Math.ceil(totalCount / pageSize)
            },
            error: null
          });
        }
      } catch (err) {
        console.warn('Upstream flavor search failed, using fallback:', err.message);
      }
    }

    // Fallback or empty query discover mode. Compounds with no known
    // ingredients are never listed.
    const fallbacks = await readFallbackFlavors();
    let filtered = fallbacks.filter(hasIngredients);

    if (q.trim()) {
      const qLower = q.toLowerCase();
      filtered = filtered.filter(f =>
        (f.common_name || '').toLowerCase().includes(qLower) ||
        (f.flavor_profile || []).some(profile => profile.toLowerCase().includes(qLower))
      );
    }

    return res.json(paginateList(filtered, page, pageSize));
  } catch (error) {
    next(error);
  }
});

// GET /api/flavors/:pubchemId - compound profile plus associated data
router.get('/:pubchemId', cache(), async (req, res, next) => {
  try {
    const pubchemId = req.params.pubchemId;
    const fallbackFlavor = await getFlavorById(pubchemId);

    let compound = fallbackFlavor;
    let cocktails = fallbackFlavor?.cocktails || [];
    let ingredients = fallbackFlavor?.ingredients || [];
    let similar = [];

    if (!compound) {
      try {
        const pubchemResponse = await axios.get(
          `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${pubchemId}/property/MolecularFormula,MolecularWeight,IUPACName/JSON`,
          { timeout: 3000 }
        );
        const props = pubchemResponse.data?.PropertyTable?.Properties?.[0];
        if (props) {
          compound = {
            pubchem_id: Number(pubchemId),
            common_name: props.IUPACName || 'Unknown Compound',
            molecular_weight: props.MolecularWeight ? Number(props.MolecularWeight) : null,
            chemical_formula: props.MolecularFormula || 'N/A',
            classification: 'Organic Compound',
            boiling_point: 'Coming soon',
            density: 'Coming soon',
            description: `Organic compound ${props.IUPACName || 'with ID ' + pubchemId} having a molecular weight of ${props.MolecularWeight} g/mol.`,
            flavor_profile: []
          };
        }
      } catch (err) {
        console.warn(`Dynamic PubChem details lookup failed for ID ${pubchemId}:`, err.message);
      }
    }

    if (!compound) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Flavor compound not found'
      });
    }

    const [cocktailsResult, ingredientsResult, similarResult] = await Promise.allSettled([
      cocktaildbClient.get(`/cocktailRecipe-search/flavors/${pubchemId}/cocktails`, {
        params: { page: 1, page_size: 50 },
        suppress404Warning: true
      }),
      cocktaildbClient.get(`/cocktailRecipe-search/flavors/${pubchemId}/ingredients`, {
        params: { page: 1, page_size: 50 },
        suppress404Warning: true
      }),
      cocktaildbClient.get(`/cocktailRecipe-search/flavors/${pubchemId}/similar`, {
        params: { page: 1, page_size: 8 },
        suppress404Warning: true
      })
    ]);

    if (cocktailsResult.status === 'fulfilled') {
      const upstreamCocktails = normalizeList(cocktailsResult.value);
      if (upstreamCocktails.length > 0) cocktails = upstreamCocktails;
    }

    if (ingredientsResult.status === 'fulfilled') {
      const upstreamIngredients = normalizeList(ingredientsResult.value);
      if (upstreamIngredients.length > 0) ingredients = upstreamIngredients;
    }

    if (ingredients.length > 0) {
      try {
        const derived = await deriveCocktailsFromIngredients(
          ingredients.map((i) => i.name || i.Ingredient || i.Ingredient_Name)
        );
        if (derived.length > 0) cocktails = mergeCocktailLists(cocktails, derived);
      } catch (err) {
        console.warn(`Deriving cocktails from ingredients failed for pubchemId ${pubchemId}:`, err.message);
      }
    }

    if (similarResult.status === 'fulfilled') {
      similar = normalizeList(similarResult.value);
    } else {
      const fallbacks = await readFallbackFlavors();
      const profile = new Set((compound.flavor_profile || []).map(p => p.toLowerCase()));
      similar = fallbacks
        .filter(f => String(f.pubchem_id) !== String(pubchemId) && hasIngredients(f))
        .map(f => ({
          ...f,
          similarity_score: (f.flavor_profile || []).filter(p => profile.has(p.toLowerCase())).length
        }))
        .filter(f => f.similarity_score > 0)
        .sort((a, b) => b.similarity_score - a.similarity_score)
        .slice(0, 6);
    }

    // Compounds we cannot tie to any ingredient are treated as not present,
    // matching the search listings which never surface them.
    if (ingredients.length === 0) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Flavor compound not found'
      });
    }

    return res.json({
      success: true,
      data: {
        compound,
        cocktails: formatCocktails(cocktails),
        ingredients: await enrichIngredients(ingredients),
        similar: similar.map(item => ({
          pubchem_id: item.pubchem_id,
          common_name: item.common_name || item.name,
          molecular_weight: item.molecular_weight,
          flavor_profile: item.flavor_profile || [],
          similarity_score: item.similarity_score || null
        }))
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/flavors/:pubchemId/cocktails
router.get('/:pubchemId/cocktails', cache(), async (req, res, next) => {
  try {
    const pubchemId = req.params.pubchemId;
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.page_size, 10) || 10;

    let list = [];

    try {
      const upstreamData = await cocktaildbClient.get(`/cocktailRecipe-search/flavors/${pubchemId}/cocktails`, {
        params: { page, page_size: pageSize },
        suppress404Warning: true
      });

      list = normalizeList(upstreamData);
    } catch (err) {
      console.warn(`Upstream cocktails fetch for pubchemId ${pubchemId} failed, using fallback:`, err.message);
    }

    const fallbacks = await readFallbackFlavors();
    const flavor = fallbacks.find(f => String(f.pubchem_id) === String(pubchemId));

    if (list.length === 0) {
      list = flavor ? flavor.cocktails || [] : [];
    }

    // The upstream compound->cocktail mapping is curated separately from (and
    // far sparser than) ingredient->cocktail data, so it under-reports even
    // when non-empty: a compound whose ingredients include lime juice will
    // still only list a handful of cocktails. Union with every cocktail known
    // for the compound's ingredients instead of trusting that count alone.
    if (flavor?.ingredients?.length > 0) {
      try {
        const derived = await deriveCocktailsFromIngredients(flavor.ingredients.map((i) => i.name));
        if (derived.length > 0) list = mergeCocktailLists(list, derived);
      } catch (err) {
        console.warn(`Deriving cocktails from ingredients failed for pubchemId ${pubchemId}:`, err.message);
      }
    }

    // Format list items to match API response shape
    const formattedList = list.map(c => ({
      id: c.id || c.Cocktail_ID,
      name: c.name || c.Cocktail_Title || c.title
    }));

    return res.json(paginateList(formattedList, page, pageSize));
  } catch (error) {
    next(error);
  }
});

// GET /api/flavors/:pubchemId/ingredients
router.get('/:pubchemId/ingredients', cache(), async (req, res, next) => {
  try {
    const pubchemId = req.params.pubchemId;
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.page_size, 10) || 10;

    try {
      const upstreamData = await cocktaildbClient.get(`/cocktailRecipe-search/flavors/${pubchemId}/ingredients`, {
        params: { page, page_size: pageSize },
        suppress404Warning: true
      });
      
      let list = [];
      let totalCount = 0;

      if (upstreamData && typeof upstreamData === 'object') {
        list = upstreamData.payload || upstreamData.results || upstreamData.data || [];
        totalCount = upstreamData.total_count || list.length;
      } else if (Array.isArray(upstreamData)) {
        list = upstreamData;
        totalCount = list.length;
      }

      return res.json({
        success: true,
        data: {
          results: list,
          total_count: totalCount,
          page,
          page_size: pageSize,
          total_pages: Math.ceil(totalCount / pageSize)
        },
        error: null
      });
    } catch (err) {
      console.warn(`Upstream ingredients fetch for pubchemId ${pubchemId} failed, using fallback:`, err.message);
    }

    // Fallback
    const fallbacks = await readFallbackFlavors();
    const flavor = fallbacks.find(f => String(f.pubchem_id) === String(pubchemId));
    const list = flavor ? flavor.ingredients || [] : [];

    // Format list items to match API response shape
    const formattedList = list.map(i => ({
      id: i.id,
      name: i.name
    }));

    return res.json(paginateList(formattedList, page, pageSize));
  } catch (error) {
    next(error);
  }
});

export default router;
