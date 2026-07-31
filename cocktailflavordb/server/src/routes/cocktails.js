import express from 'express';
import { cocktaildbClient } from '../services/cocktaildbClient.js';
import cache from '../middleware/cache.js';
import { getCocktailOfTheDayId } from '../data/cocktailOfTheDay.js';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

router.param('id', (req, res, next, val) => {
  if (!/^\d+$/.test(val)) {
    return res.status(400).json({ success: false, error: 'Invalid id parameter format' });
  }
  next();
});

const normalizeCocktailList = (responseData) => {
  if (Array.isArray(responseData)) return responseData;
  if (responseData && typeof responseData === 'object') {
    return responseData.payload || responseData.results || responseData.data || [];
  }
  return [];
};

const getVotes = (cocktail) => Number(
  cocktail.Votes ||
  cocktail.votes ||
  cocktail.No_of_Votes ||
  cocktail.Number_of_Votes ||
  cocktail.vote_count ||
  0
);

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

// The UI labels the unfiltered option differently across pages ("All",
// "All Category", ...), so treat any "all*" value as no category filter.
const isAllCategories = (category) => !category || /^all\b/i.test(String(category).trim());

const firstRecord = (responseData) => {
  const list = normalizeCocktailList(responseData);
  if (list.length > 0) return list[0];
  if (responseData && typeof responseData === 'object' && !('success' in responseData)) return responseData;
  return null;
};

const normalizeSupplement = (responseData) => {
  const list = normalizeCocktailList(responseData);
  if (list.length > 0) return list;
  if (responseData && typeof responseData === 'object') return responseData;
  return null;
};

// GET /api/cocktails/of-the-day (cached)
router.get('/of-the-day', cache(), async (req, res, next) => {
  try {
    const cocktailId = getCocktailOfTheDayId();

    try {
      // Preferred endpoint that returns details, ingredients, and nutrition in one request
      const data = await cocktaildbClient.get(`/cocktailRecipe-search/cocktailDetails/${cocktailId}`);
      return res.json(data);
    } catch (err) {
      console.warn(`Preferred details lookup failed for ID ${cocktailId}. Falling back to basic ID endpoint. Error: ${err.message}`);
      const fallbackData = await cocktaildbClient.get(`/cocktailRecipe-search/CocktailId/${cocktailId}`);
      return res.json(fallbackData);
    }
  } catch (error) {
    next(error);
  }
});

// GET /api/cocktails/by-votes?page=1&page_size=10&threshold=50
router.get('/by-votes', cache(), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.page_size, 10) || 10;
    const threshold = parseInt(req.query.threshold, 10) || 50;

    const responseData = await cocktaildbClient.get('/cocktailRecipe-search/votes', {
      params: {
        threshold,
        page,
        page_size: pageSize
      }
    });

    const list = normalizeCocktailList(responseData).sort((a, b) => getVotes(b) - getVotes(a));
    const totalResults = responseData?.total_results || responseData?.total || list.length;

    return res.json(normalizedPage({
      page: responseData?.page || page,
      pageSize: responseData?.page_size || pageSize,
      totalResults,
      list
    }));
  } catch (error) {
    next(error);
  }
});

// GET /api/cocktails/catalog?q=&category=All&page=1&pageSize=10
router.get('/catalog', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    const category = req.query.category || 'All';
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.pageSize || req.query.page_size, 10) || 10;

    let responseData;
    const filterByCategory = !isAllCategories(category);

    if (filterByCategory) {
      responseData = await cocktaildbClient.get('/cocktailRecipe-search/categories', {
        params: {
          category,
          page: q ? 1 : page,
          page_size: q ? 100 : pageSize
        }
      });
    } else if (q) {
      responseData = await cocktaildbClient.get('/cocktailRecipe-search/Name', {
        params: {
          recipeName: q
        }
      });
    } else {
      responseData = await cocktaildbClient.get('/cocktailRecipe-search/votes', {
        params: {
          threshold: 50,
          page,
          page_size: pageSize
        }
      });
    }

    let list = normalizeCocktailList(responseData);

    // When a category is applied the upstream call ignores the text query,
    // so narrow the category page down locally.
    const filteredLocally = Boolean(q) && filterByCategory;

    if (filteredLocally) {
      const query = q.toLowerCase();
      list = list.filter((cocktail) => String(
        cocktail.Cocktail_Title ||
        cocktail.title ||
        cocktail.name ||
        ''
      ).toLowerCase().includes(query));
    }

    const totalResults = filteredLocally
      ? list.length
      : responseData?.total_results || responseData?.total || list.length;

    const paginatedList = filteredLocally
      ? list.slice((page - 1) * pageSize, page * pageSize)
      : list;

    return res.json(normalizedPage({
      page: responseData?.page || page,
      pageSize: responseData?.page_size || pageSize,
      totalResults,
      list: paginatedList
    }));
  } catch (error) {
    next(error);
  }
});

// GET /api/cocktails/detail?id=100003&title=Mojito
router.get('/detail', async (req, res, next) => {
  try {
    const id = req.query.id;
    const title = req.query.title;

    if (!id && !title) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Cocktail id or title is required'
      });
    }

    let cocktail = null;

    if (id) {
      try {
        cocktail = firstRecord(await cocktaildbClient.get(`/cocktailRecipe-search/cocktailDetails/${id}`));
      } catch (error) {
        console.warn(`cocktailDetails lookup failed for ${id}: ${error.message}. Falling back to CocktailId.`);
        cocktail = firstRecord(await cocktaildbClient.get(`/cocktailRecipe-search/CocktailId/${id}`));
      }
    }

    if (!cocktail && title) {
      try {
        cocktail = firstRecord(await cocktaildbClient.get('/cocktailRecipe-search/cocktailByExactName', {
          params: { title }
        }));
      } catch (error) {
        console.warn(`Exact cocktail lookup failed for "${title}": ${error.message}. Falling back to name search.`);
      }
    }

    if (!cocktail && title) {
      cocktail = firstRecord(await cocktaildbClient.get('/cocktailRecipe-search/Name', {
        params: { recipeName: title }
      }));
    }

    if (!cocktail) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Cocktail not found'
      });
    }

    const resolvedId = cocktail.Cocktail_ID || cocktail.id || id;
    const resolvedTitle = cocktail.Cocktail_Title || cocktail.title || cocktail.name || title;

    const [ingredientsResult, nutritionResult] = await Promise.allSettled([
      resolvedTitle
        ? cocktaildbClient.get('/cocktailRecipe-search/ingredientsByCocktail', {
            params: {
              cocktailTitle: resolvedTitle,
              page: 1,
              page_size: 50
            }
          })
        : Promise.resolve(null),
      resolvedId
        ? cocktaildbClient.get(`/cocktailRecipe-search/nutritionByCocktailId/${resolvedId}`)
        : cocktaildbClient.get('/cocktailRecipe-search/getNutritonsOfCocktail', {
            params: {
              Cocktail_Title: resolvedTitle,
              page: 1,
              page_size: 5
            }
          })
    ]);

    let ingredients = null;
    if (ingredientsResult.status === 'fulfilled') {
      ingredients = normalizeSupplement(ingredientsResult.value);
      if (Array.isArray(ingredients)) {
        try {
          const fallbackFlavorsPath = path.resolve(__dirname, '../data/fallbackFlavors.json');
          const rawFlavors = await fs.readFile(fallbackFlavorsPath, 'utf8');
          const fallbackFlavors = JSON.parse(rawFlavors);

          const mappedIngredientNames = new Set();
          fallbackFlavors.forEach(comp => {
            comp.ingredients?.forEach(ing => {
              if (ing.name) {
                mappedIngredientNames.add(ing.name.toLowerCase().trim());
              }
            });
          });

          ingredients = ingredients.map(ing => {
            const ingName = ing.Ingredient || ing.Ingredient_Name || ing.name || ing.Generic_Name || '';
            const hasFlavorMapping = mappedIngredientNames.has(ingName.toLowerCase().trim());
            return {
              ...ing,
              hasFlavorMapping
            };
          });
        } catch (err) {
          console.error('Error enriching ingredients with flavor mapping:', err);
        }
      }
    }

    return res.json({
      success: true,
      data: {
        cocktail,
        ingredients,
        nutrition: nutritionResult.status === 'fulfilled' ? normalizeSupplement(nutritionResult.value) : null
      },
      error: null
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/cocktails/top-rated (cached)
router.get('/top-rated', cache(), async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 10;
    
    // Call upstream rating endpoint
    const responseData = await cocktaildbClient.get(`/cocktailRecipe-search/rating`, {
      params: {
        threshold: 4.5,
        page: 1,
        page_size: limit * 2 // Fetch more to allow proper sorting
      }
    });

    // Unpack data before sorting
    let list = [];
    if (Array.isArray(responseData)) {
      list = responseData;
    } else if (responseData && typeof responseData === 'object') {
      list = responseData.payload || responseData.results || responseData.data || [];
    }

    // Sort descending by Ratings
    list.sort((a, b) => {
      const ratingA = parseFloat(a.Ratings || a.rating || 0);
      const ratingB = parseFloat(b.Ratings || b.rating || 0);
      return ratingB - ratingA;
    });

    return res.json(list.slice(0, limit));
  } catch (error) {
    next(error);
  }
});

// GET /api/cocktails/:id/related
router.get('/:id/related', cache(), async (req, res, next) => {
  try {
    const id = req.params.id;
    const limit = parseInt(req.query.limit, 10) || 10;

    const response = await cocktaildbClient.get(`/cocktailRecipe-search/relatedCocktails/${id}`, {
      params: { limit }
    });

    const list = response?.payload || response?.results || response?.data || response || [];
    return res.json({
      success: true,
      data: list
    });
  } catch (error) {
    next(error);
  }
});

export default router;
