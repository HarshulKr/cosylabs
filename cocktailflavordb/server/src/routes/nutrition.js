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

    const payload = {
      filters: {
        Calories: {
          min: energy?.min ?? 0,
          max: energy?.max ?? 2000
        },
        Carbohydrates: {
          min: carbohydrates?.min ?? 0,
          max: carbohydrates?.max ?? 500
        },
        Protein: {
          min: protein?.min ?? 0,
          max: protein?.max ?? 500
        },
        Fat: {
          min: fat?.min ?? 0,
          max: fat?.max ?? 500
        }
      },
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
