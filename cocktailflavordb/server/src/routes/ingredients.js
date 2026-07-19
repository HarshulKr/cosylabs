import express from 'express';
import { cocktaildbClient } from '../services/cocktaildbClient.js';
import cache from '../middleware/cache.js';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getFeatureFlags } from '../config/featureFlags.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

router.param('id', (req, res, next, val) => {
  if (!/^\d+$/.test(val)) {
    return res.status(400).json({ success: false, error: 'Invalid id parameter format' });
  }
  next();
});

const normalizeIngredientList = (responseData) => {
  if (Array.isArray(responseData)) return responseData;
  if (responseData && typeof responseData === 'object') {
    return responseData.payload || responseData.results || responseData.data || [];
  }
  return [];
};

const normalizedPage = ({ page, pageSize, list, totalResults }) => ({
  success: true,
  data: {
    page,
    page_size: pageSize,
    total_results: totalResults,
    total_pages: Math.max(1, Math.ceil(totalResults / pageSize)),
    results: list
  },
  error: null
});

const matchesCategory = (item, category) => {
  if (category === 'All') return true;

  const catLower = category.toLowerCase();
  const genName = (item.Generic_Name || '').toLowerCase();
  const name = (item.Ingredient || '').toLowerCase();

  if (catLower === 'alcohol') {
    return (
      genName.includes('vodka') || genName.includes('rum') || genName.includes('gin') ||
      genName.includes('whisky') || genName.includes('tequila') || genName.includes('liqueur') ||
      genName.includes('wine') || genName.includes('vermouth') || genName.includes('beer') ||
      genName.includes('brandy') || genName.includes('bourbon') || genName.includes('champagne') ||
      name.includes('vodka') || name.includes('rum') || name.includes('gin') ||
      name.includes('whisky') || name.includes('tequila') || name.includes('liqueur') ||
      name.includes('vermouth') || name.includes('spirit') || name.includes('alcohol')
    );
  }

  if (catLower === 'juice') {
    return (
      genName.includes('juice') || genName.includes('fruit') || genName.includes('lime') ||
      genName.includes('lemon') || genName.includes('orange') || genName.includes('grape') ||
      genName.includes('berry') || genName.includes('apple') || genName.includes('tomato') ||
      name.includes('juice') || name.includes('lime') || name.includes('lemon') ||
      name.includes('orange') || name.includes('mint') || name.includes('ginger') ||
      name.includes('fruit')
    );
  }

  if (catLower === 'sweetener') {
    return (
      genName.includes('sugar') || genName.includes('honey') || genName.includes('syrup') ||
      genName.includes('sweet') || name.includes('sugar') || name.includes('honey') ||
      name.includes('syrup') || name.includes('grenadine') || name.includes('sweetener')
    );
  }

  if (catLower === 'mixer') {
    return (
      genName.includes('soda') || genName.includes('water') || genName.includes('cola') ||
      genName.includes('tonic') || genName.includes('ginger ale') || genName.includes('ginger beer') ||
      name.includes('soda') || name.includes('water') || name.includes('tonic') ||
      name.includes('cola') || name.includes('club') || name.includes('ginger ale')
    );
  }

  return true;
};

const readFallbackIngredients = async () => {
  const jsonPath = path.resolve(__dirname, '../data/fallbackIngredients.json');
  const rawData = await fs.readFile(jsonPath, 'utf8');
  return JSON.parse(rawData);
};

// GET /api/ingredients/frequency (cached)
router.get('/frequency', cache(), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.page_size, 10) || 10;

    const featureFlags = getFeatureFlags();

    if (!featureFlags.ingredientsByFrequency) {
      // Feature not supported upstream, use curated fallback list directly
      let allIngredients = await readFallbackIngredients();
      
      if (req.query.has_image === 'true') {
        allIngredients = allIngredients.filter(ing => ing.Wikipedia_Img_Link);
      }

      const startIndex = (page - 1) * pageSize;
      const paginated = allIngredients.slice(startIndex, startIndex + pageSize);

      return res.json(normalizedPage({
        page,
        pageSize,
        totalResults: allIngredients.length,
        list: paginated
      }));
    }

    try {
      // Try upstream API
      const responseData = await cocktaildbClient.get('/cocktailRecipe-search/ingredientsByFrequency', {
        params: { page, page_size: pageSize },
        suppress404Warning: true
      });

      let list = normalizeIngredientList(responseData);
      
      if (req.query.has_image === 'true') {
        list = list.filter(ing => ing.Wikipedia_Img_Link);
      }

      const totalResults = responseData?.total_results || responseData?.total || list.length;

      return res.json(normalizedPage({
        page: responseData?.page || page,
        pageSize: responseData?.page_size || pageSize,
        totalResults,
        list
      }));
    } catch (err) {
      console.warn(`Upstream ingredientsByFrequency failed: ${err.message}. Using curated fallback list.`);
      
      let allIngredients = await readFallbackIngredients();
      
      if (req.query.has_image === 'true') {
        allIngredients = allIngredients.filter(ing => ing.Wikipedia_Img_Link);
      }

      // Paginate manually
      const startIndex = (page - 1) * pageSize;
      const paginated = allIngredients.slice(startIndex, startIndex + pageSize);

      return res.json(normalizedPage({
        page,
        pageSize,
        totalResults: allIngredients.length,
        list: paginated
      }));
    }
  } catch (error) {
    next(error);
  }
});

// GET /api/ingredients/search
router.get('/search', async (req, res, next) => {
  try {
    const q = req.query.q || '';
    const category = req.query.category || 'All';
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.pageSize, 10) || 10;

    let list = [];

    try {
      const responseData = await cocktaildbClient.get('/cocktailRecipe-search/ingredientSearch', {
        params: {
          ingredient: q,
          page: 1, // Fetch a larger set to allow category filtering if a category is specified
          page_size: category !== 'All' ? 100 : pageSize
        }
      });

      list = normalizeIngredientList(responseData);
    } catch (err) {
      console.warn(`Upstream ingredientSearch failed: ${err.message}. Using curated fallback list.`);
      const fallbackIngredients = await readFallbackIngredients();
      const query = q.trim().toLowerCase();
      list = fallbackIngredients.filter((item) => {
        if (!query) return true;
        return (
          (item.Ingredient || '').toLowerCase().includes(query) ||
          (item.Generic_Name || '').toLowerCase().includes(query)
        );
      });
    }

    // Filter by Category locally
    if (category !== 'All') {
      list = list.filter((item) => matchesCategory(item, category));
    }

    if (req.query.has_image === 'true') {
      list = list.filter((item) => item.Wikipedia_Img_Link);
    }

    // Paginate filtered results
    const startIndex = (page - 1) * pageSize;
    const paginatedList = list.slice(startIndex, startIndex + pageSize);

    return res.json(normalizedPage({
      page,
      pageSize,
      totalResults: list.length,
      list: paginatedList
    }));
  } catch (error) {
    next(error);
  }
});

const readFallbackFlavors = async () => {
  const jsonPath = path.resolve(__dirname, '../data/fallbackFlavors.json');
  const rawData = await fs.readFile(jsonPath, 'utf8');
  return JSON.parse(rawData);
};

// GET /api/ingredients/:id - get ingredient profile details
router.get('/:id', cache(), async (req, res, next) => {
  try {
    const id = req.params.id;
    
    // 1. Fetch main ingredient details
    let details = null;
    if (id === '0' || id.toLowerCase().trim() === 'lime juice') {
      details = {
        Ingredient_ID: 0,
        Ingredient: "lime juice",
        Generic_Name: "Lime",
        Wikipedia_Link: "https://en.wikipedia.org/wiki/Lime_(fruit)",
        Wikipedia_Img_Link: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Lime_Blossom.jpg/220px-Lime_Blossom.jpg",
        Frequency: 2645
      };
    } else if (isNaN(Number(id))) {
      // Resolve ingredient name to details
      try {
        const searchData = await cocktaildbClient.get('/cocktailRecipe-search/ingredientSearch', {
          params: { ingredient: id, page: 1, page_size: 1 }
        });
        const list = searchData?.payload || searchData?.results || searchData?.data || searchData || [];
        if (list.length > 0) {
          details = list[0];
        }
      } catch (err) {
        console.warn(`Resolving ingredient name ${id} failed:`, err.message);
      }
    } else {
      try {
        const response = await cocktaildbClient.get(`/cocktailRecipe-search/ingredientDetails/${id}`);
        details = response?.payload || response?.data || response;
      } catch (err) {
        console.warn(`Upstream details failed for ingredient ${id}:`, err.message);
      }
    }

    // Fall back to the curated ingredient list when upstream has no details
    if (!details) {
      try {
        const fallbackIngredients = await readFallbackIngredients();
        details = fallbackIngredients.find(i => String(i.Ingredient_ID) === String(id)) || null;
      } catch (err) {
        console.warn(`Fallback ingredient lookup failed for ${id}:`, err.message);
      }
    }

    if (!details) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Ingredient not found'
      });
    }

    const name = details.Ingredient || details.Ingredient_Name || '';
    
    // 2. Fetch cocktails containing this ingredient
    let cocktails = [];
    try {
      const response = await cocktaildbClient.post('/cocktailRecipe-search/advancedSearch', {
        includeIngredients: [name],
        excludeIngredients: [],
        page: 1,
        page_size: 50
      });
      
      if (Array.isArray(response)) {
        cocktails = response;
      } else if (response && typeof response === 'object') {
        cocktails = response.payload || response.results || response.data || [];
      }
    } catch (err) {
      console.warn(`Failed to fetch cocktails for ingredient "${name}":`, err.message);
    }

    // 3. Fetch flavor compounds matching this ingredient name
    let flavorCompounds = [];
    try {
      const fallbackFlavors = await readFallbackFlavors();
      const nameLower = name.toLowerCase().trim();
      flavorCompounds = fallbackFlavors.filter(comp =>
        comp.ingredients?.some(ing => ing.name.toLowerCase().trim() === nameLower)
      );
    } catch (err) {
      console.error('Error fetching flavor compounds:', err);
    }

    // 4. Calculate dynamic pairings (ingredients that share compounds)
    let pairings = [];
    try {
      const fallbackFlavors = await readFallbackFlavors();
      const nameLower = name.toLowerCase().trim();
      const coIngredients = {};
      
      const matchingCompounds = fallbackFlavors.filter(comp =>
        comp.ingredients?.some(ing => ing.name.toLowerCase().trim() === nameLower)
      );

      if (matchingCompounds.length > 0) {
        matchingCompounds.forEach(comp => {
          comp.ingredients?.forEach(ing => {
            const otherName = ing.name.toLowerCase().trim();
            if (otherName !== nameLower) {
              if (!coIngredients[otherName]) {
                coIngredients[otherName] = {
                  name: ing.name,
                  count: 0,
                  image: ing.image,
                  category: ing.category
                };
              }
              coIngredients[otherName].count += 1;
            }
          });
        });

        const totalA = matchingCompounds.length;
        pairings = Object.values(coIngredients)
          .map(item => {
            const totalB = fallbackFlavors.filter(comp =>
              comp.ingredients?.some(ing => ing.name.toLowerCase().trim() === item.name.toLowerCase().trim())
            ).length;

            // Symmetric Dice Coefficient: (2 * shared) / (totalA + totalB)
            const shared = item.count;
            const matchPercent = Math.min(100, Math.round(((2 * shared) / (totalA + totalB)) * 100));

            return {
              name: item.name,
              image: item.image,
              category: item.category,
              match: matchPercent
            };
          })
          .sort((a, b) => b.match - a.match)
          .slice(0, 5);
      }
    } catch (err) {
      console.error('Error calculating pairings:', err);
    }

    // 5. Calculate Flavor Wheel values
    let flavorWheel = { floral: 20, citrus: 20, woody: 20, spicy: 20, fresh: 20 };
    try {
      if (flavorCompounds.length > 0) {
        let counts = { floral: 0, citrus: 0, woody: 0, spicy: 0, fresh: 0 };
        flavorCompounds.forEach(comp => {
          comp.flavor_profile?.forEach(tag => {
            const t = tag.toLowerCase().trim();
            if (t.includes('floral') || t.includes('sweet') || t.includes('creamy') || t.includes('rose') || t.includes('lavender')) counts.floral += 1;
            if (t.includes('citrus') || t.includes('lemon') || t.includes('orange') || t.includes('acid') || t.includes('sour')) counts.citrus += 1;
            if (t.includes('woody') || t.includes('pine') || t.includes('terpene') || t.includes('cedar')) counts.woody += 1;
            if (t.includes('spicy') || t.includes('clove') || t.includes('warm') || t.includes('cinnamon')) counts.spicy += 1;
            if (t.includes('fresh') || t.includes('minty') || t.includes('cooling') || t.includes('peppermint') || t.includes('herbal')) counts.fresh += 1;
          });
        });
        
        const sumVal = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
        flavorWheel = {
          floral: Math.max(20, Math.round((counts.floral / sumVal) * 100)),
          citrus: Math.max(20, Math.round((counts.citrus / sumVal) * 100)),
          woody: Math.max(20, Math.round((counts.woody / sumVal) * 100)),
          spicy: Math.max(20, Math.round((counts.spicy / sumVal) * 100)),
          fresh: Math.max(20, Math.round((counts.fresh / sumVal) * 100))
        };
      } else {
        const cat = (details.Generic_Name || '').toLowerCase();
        if (cat.includes('juice') || cat.includes('citrus')) {
          flavorWheel = { floral: 30, citrus: 90, woody: 20, spicy: 20, fresh: 50 };
        } else if (cat.includes('mint') || cat.includes('herb')) {
          flavorWheel = { floral: 40, citrus: 30, woody: 20, spicy: 20, fresh: 95 };
        } else if (cat.includes('rum') || cat.includes('liqueur') || cat.includes('whiskey') || cat.includes('sweet')) {
          flavorWheel = { floral: 65, citrus: 25, woody: 45, spicy: 60, fresh: 20 };
        } else if (cat.includes('gin')) {
          flavorWheel = { floral: 50, citrus: 40, woody: 85, spicy: 30, fresh: 60 };
        }
      }
    } catch (err) {
      console.error('Error generating flavor wheel:', err);
    }

    return res.json({
      success: true,
      data: {
        ingredient: details,
        cocktails,
        flavorCompounds,
        pairings,
        flavorWheel
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
});

export default router;
