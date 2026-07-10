import express from 'express';
import { cocktaildbClient } from '../services/cocktaildbClient.js';
import fs from 'fs/promises';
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

router.param('name', (req, res, next, val) => {
  if (val.includes('/') || val.includes('\\') || val.includes('..')) {
    return res.status(400).json({ success: false, error: 'Invalid name parameter format' });
  }
  next();
});

router.param('nameOrId', (req, res, next, val) => {
  if (val.includes('/') || val.includes('\\') || val.includes('..')) {
    return res.status(400).json({ success: false, error: 'Invalid nameOrId parameter format' });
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

// GET /api/network/cocktail/:id
router.get('/cocktail/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Fetch center cocktail
    let centerCocktail;
    try {
      centerCocktail = await cocktaildbClient.get(`/cocktailRecipe-search/CocktailId/${id}`);
    } catch (err) {
      console.warn(`CocktailId lookup failed for network center ${id}. Trying details lookup fallback.`);
      centerCocktail = await cocktaildbClient.get(`/cocktailRecipe-search/cocktailDetails/${id}`);
    }

    let centerObj = {};
    if (centerCocktail && typeof centerCocktail === 'object') {
      centerObj = centerCocktail.payload || centerCocktail.results || centerCocktail.data || centerCocktail;
      if (Array.isArray(centerObj)) centerObj = centerObj[0] || {};
    }

    const centerTitle = centerObj.Cocktail_Title || centerObj.name || centerObj.title || 'Focal Cocktail';
    const centerId = `c_${id}`;

    // 2. Fetch related cocktails and ingredients in parallel
    const [relatedRes, ingredientsRes] = await Promise.allSettled([
      cocktaildbClient.get(`/cocktailRecipe-search/relatedCocktails/${id}`, {
        params: { limit: 5 }
      }),
      cocktaildbClient.get('/cocktailRecipe-search/ingredientsByCocktail', {
        params: { cocktailTitle: centerTitle }
      })
    ]);

    const nodes = [
      { id: centerId, name: centerTitle, type: 'cocktail', val: 20 }
    ];
    const links = [];
    const ingredientList = [];
    const relatedList = [];

    // Process related cocktails
    if (relatedRes.status === 'fulfilled') {
      const data = relatedRes.value;
      let rawList = [];
      if (Array.isArray(data)) {
        rawList = data;
      } else if (data && typeof data === 'object') {
        rawList = data.payload || data.results || data.data || [];
      }
      if (Array.isArray(rawList)) {
        rawList.forEach(item => {
          const rId = item.Cocktail_ID || item.id;
          const rTitle = item.Cocktail_Title || item.name;
          if (rId && rTitle && String(rId) !== String(id)) {
            const nodeId = `c_${rId}`;
            if (!nodes.some(n => n.id === nodeId)) {
              nodes.push({ id: nodeId, name: rTitle, type: 'cocktail', val: 12 });
            }
            links.push({ source: centerId, target: nodeId });
            relatedList.push({ id: rId, name: rTitle, reason: item.reason || 'Similar ingredients' });
          }
        });
      }
    }

    // Process ingredients used in this cocktail
    if (ingredientsRes.status === 'fulfilled') {
      const data = ingredientsRes.value;
      let rawList = [];
      if (Array.isArray(data)) {
        rawList = data;
      } else if (data && typeof data === 'object') {
        rawList = data.payload || data.results || data.data || [];
      }
      if (Array.isArray(rawList)) {
        rawList.forEach(item => {
          const iName = item.Ingredient || item.Ingredient_Name || item.ingredientName || item.name || (typeof item === 'string' ? item : null);
          const iId = item.Ingredient_ID !== undefined ? item.Ingredient_ID : item.id;
          if (iName) {
            const nodeId = `i_${iName}`;
            if (!nodes.some(n => n.id === nodeId)) {
              nodes.push({ id: nodeId, name: iName, type: 'ingredient', val: 8 });
            }
            links.push({ source: centerId, target: nodeId });
            ingredientList.push({ id: iId, name: iName });
          }
        });
      }
    }

    // Details for relationship inspector
    const details = {
      name: centerTitle,
      type: 'cocktail',
      category: centerObj.Categories || centerObj.category || 'Cocktail',
      rating: parseFloat(centerObj.Ratings || centerObj.rating || 4.5).toFixed(1),
      votes: centerObj.Votes || '120',
      ingredients: ingredientList,
      connections: [
        ...relatedList.map(item => ({ name: item.name, relationship: item.reason, type: 'cocktail', id: item.id })),
        ...ingredientList.map(item => ({ name: item.name, relationship: 'Used in recipe', type: 'ingredient', id: item.id || item.name }))
      ]
    };

    return res.json({ nodes, links, details });
  } catch (error) {
    next(error);
  }
});

// GET /api/network/ingredient/:name
router.get('/ingredient/:name', async (req, res, next) => {
  try {
    const { name } = req.params;
    const centerId = `i_${name}`;

    // 1. Fetch search details to get ingredient ID and category
    let detailsObj = { Ingredient: name, Generic_Name: 'Ingredient', Frequency: 10 };
    try {
      const searchData = await cocktaildbClient.get('/cocktailRecipe-search/ingredientSearch', {
        params: { ingredient: name, page: 1, page_size: 1 }
      });
      const list = searchData?.payload || searchData?.results || searchData?.data || searchData || [];
      if (list.length > 0) {
        detailsObj = list[0];
      }
    } catch (e) {
      console.warn(`Details lookup failed for ingredient ${name}:`, e.message);
    }

    const ingId = detailsObj.Ingredient_ID || detailsObj.id || 0;

    // 2. Fetch cocktails containing this ingredient
    let cocktails = [];
    try {
      const response = await cocktaildbClient.post('/cocktailRecipe-search/advancedSearch', {
        includeIngredients: [name],
        excludeIngredients: [],
        page: 1,
        page_size: 5
      });
      cocktails = response?.payload || response?.results || response?.data || [];
    } catch (err) {
      console.warn(`Failed to fetch cocktails for network ingredient "${name}":`, err.message);
    }

    // 3. Fetch similar ingredients (using Dice similarity on local fallback compounds)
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
                category: ing.category
              };
            }
            coIngredients[otherName].count += 1;
          }
        });
      });
    }

    const totalA = matchingCompounds.length || 1;
    const similarIngredients = Object.values(coIngredients)
      .map(item => {
        const totalB = fallbackFlavors.filter(comp =>
          comp.ingredients?.some(ing => ing.name.toLowerCase().trim() === item.name.toLowerCase().trim())
        ).length;
        const shared = item.count;
        const matchPercent = Math.min(100, Math.round(((2 * shared) / (totalA + totalB)) * 100));
        return { name: item.name, match: matchPercent, category: item.category };
      })
      .sort((a, b) => b.match - a.match)
      .slice(0, 5);

    // Assemble nodes and links
    const nodes = [
      { id: centerId, name, type: 'ingredient', val: 20 }
    ];
    const links = [];
    const connectedEntities = [];

    // Add similar ingredients nodes
    similarIngredients.forEach(item => {
      const nodeId = `i_${item.name}`;
      if (!nodes.some(n => n.id === nodeId)) {
        nodes.push({ id: nodeId, name: item.name, type: 'ingredient', val: 12 });
      }
      links.push({ source: centerId, target: nodeId });
      connectedEntities.push({ name: item.name, relationship: `${item.match}%`, type: 'ingredient', id: item.name });
    });

    // Add flavor compounds nodes
    matchingCompounds.forEach(comp => {
      const nodeId = `f_${comp.pubchem_id}`;
      if (!nodes.some(n => n.id === nodeId)) {
        nodes.push({ id: nodeId, name: comp.common_name, type: 'compound', val: 8 });
      }
      links.push({ source: centerId, target: nodeId });
      connectedEntities.push({ name: comp.common_name, relationship: 'Contains', type: 'compound', id: comp.pubchem_id });
    });

    // Add cocktail nodes
    cocktails.slice(0, 5).forEach(c => {
      const cId = c.Cocktail_ID || c.id;
      const cTitle = c.Cocktail_Title || c.name || c.title;
      if (cId && cTitle) {
        const nodeId = `c_${cId}`;
        if (!nodes.some(n => n.id === nodeId)) {
          nodes.push({ id: nodeId, name: cTitle, type: 'cocktail', val: 10 });
        }
        links.push({ source: centerId, target: nodeId });
        connectedEntities.push({ name: cTitle, relationship: 'Used in recipe', type: 'cocktail', id: cId });
      }
    });

    // Details for relationship inspector
    const details = {
      name,
      type: 'ingredient',
      category: detailsObj.Generic_Name || 'Ingredient',
      frequency: detailsObj.Frequency || 10,
      compounds: matchingCompounds.map(comp => ({ pubchem_id: comp.pubchem_id, common_name: comp.common_name })),
      cocktails: cocktails.slice(0, 5).map(c => ({ id: c.Cocktail_ID || c.id, name: c.Cocktail_Title || c.name || c.title })),
      connections: connectedEntities
    };

    return res.json({ nodes, links, details });
  } catch (error) {
    next(error);
  }
});

// GET /api/network/flavor/:nameOrId
router.get('/flavor/:nameOrId', async (req, res, next) => {
  try {
    const { nameOrId } = req.params;
    const fallbackFlavors = await readFallbackFlavors();
    
    // Find matching flavor compound
    const isId = /^\d+$/.test(nameOrId);
    const compound = fallbackFlavors.find(c => 
      isId ? String(c.pubchem_id) === String(nameOrId) : c.common_name.toLowerCase().trim() === nameOrId.toLowerCase().trim()
    );

    if (!compound) {
      return res.status(404).json({
        success: false,
        error: 'Flavor compound not found in molecular database'
      });
    }

    const centerId = `f_${compound.pubchem_id}`;
    const nodes = [
      { id: centerId, name: compound.common_name, type: 'compound', val: 20 }
    ];
    const links = [];
    const connectedEntities = [];

    // Add ingredients containing this compound
    const ingredients = compound.ingredients || [];
    ingredients.forEach(ing => {
      const nodeId = `i_${ing.name}`;
      if (!nodes.some(n => n.id === nodeId)) {
        nodes.push({ id: nodeId, name: ing.name, type: 'ingredient', val: 12 });
      }
      links.push({ source: centerId, target: nodeId });
      connectedEntities.push({ name: ing.name, relationship: 'Found in', type: 'ingredient', id: ing.id || ing.name });
    });

    // Add cocktails containing this compound
    const cocktails = compound.cocktails || [];
    cocktails.forEach(c => {
      const cId = c.id || c.Cocktail_ID;
      const title = c.name || c.Cocktail_Title;
      if (cId && title) {
        const nodeId = `c_${cId}`;
        if (!nodes.some(n => n.id === nodeId)) {
          nodes.push({ id: nodeId, name: title, type: 'cocktail', val: 10 });
        }
        links.push({ source: centerId, target: nodeId });
        connectedEntities.push({ name: title, relationship: 'Used in', type: 'cocktail', id: cId });
      }
    });

    // Add similar compounds (compounds sharing ingredients)
    const similarCompounds = fallbackFlavors.filter(c => 
      c.pubchem_id !== compound.pubchem_id &&
      c.ingredients?.some(ing => ingredients.some(myIng => myIng.name.toLowerCase() === ing.name.toLowerCase()))
    );

    similarCompounds.slice(0, 3).forEach(other => {
      const nodeId = `f_${other.pubchem_id}`;
      if (!nodes.some(n => n.id === nodeId)) {
        nodes.push({ id: nodeId, name: other.common_name, type: 'compound', val: 8 });
      }
      links.push({ source: centerId, target: nodeId });
      connectedEntities.push({ name: other.common_name, relationship: 'Shared Compounds', type: 'compound', id: other.pubchem_id });
    });

    // Details for relationship inspector
    const details = {
      name: compound.common_name,
      type: 'compound',
      formula: compound.chemical_formula,
      weight: compound.molecular_weight,
      classification: compound.classification,
      description: compound.description,
      ingredients: ingredients,
      cocktails: cocktails,
      connections: connectedEntities
    };

    return res.json({ nodes, links, details });
  } catch (error) {
    next(error);
  }
});

export default router;
