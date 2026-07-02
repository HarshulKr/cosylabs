import express from 'express';
import { cocktaildbClient } from '../services/cocktaildbClient.js';

const router = express.Router();

// GET /api/cocktails/search/nutrition?field=&min=&max=
router.get('/', async (req, res, next) => {
  try {
    const { field, min, max } = req.query;
    
    // Normalize "Energy" to "Calories" which is standard in the database
    let databaseField = field;
    if (field && (field.toLowerCase() === 'energy' || field.toLowerCase() === 'calories')) {
      databaseField = 'Calories';
    }

    const data = await cocktaildbClient.get('/cocktailRecipe-search/MinMax', {
      params: {
        field: databaseField,
        min: min || 0,
        max: max || 1000
      }
    });
    return res.json(data);
  } catch (error) {
    next(error);
  }
});

// POST /api/cocktails/search/nutrition-all
router.post('/nutrition-all', async (req, res, next) => {
  try {
    const { energy, carbohydrates, protein, fat, page = 1 } = req.body;

    // Build payload using both naming patterns to guarantee upstream compatibility
    const payload = {
      caloriesMin: energy?.min ?? 0,
      caloriesMax: energy?.max ?? 2000,
      carbohydratesMin: carbohydrates?.min ?? 0,
      carbohydratesMax: carbohydrates?.max ?? 500,
      proteinMin: protein?.min ?? 0,
      proteinMax: protein?.max ?? 500,
      fatMin: fat?.min ?? 0,
      fatMax: fat?.max ?? 500,

      // Alternative names:
      minCalories: energy?.min ?? 0,
      maxCalories: energy?.max ?? 2000,
      minCarbohydrates: carbohydrates?.min ?? 0,
      maxCarbohydrates: carbohydrates?.max ?? 500,
      minProtein: protein?.min ?? 0,
      maxProtein: protein?.max ?? 500,
      minFat: fat?.min ?? 0,
      maxFat: fat?.max ?? 500,

      page: parseInt(page, 10) || 1,
      page_size: 10
    };

    const data = await cocktaildbClient.post('/cocktailRecipe-search/nutritionSearch', payload);
    return res.json(data);
  } catch (error) {
    next(error);
  }
});

export default router;
