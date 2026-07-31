import express from 'express';
import axios from 'axios';
import env from '../config/env.js';

const router = express.Router();

router.get('/:imageId', async (req, res) => {
  const { imageId } = req.params;

  if (!/^[a-zA-Z0-9_\-\.]+$/.test(imageId) || imageId.includes('..')) {
    return res.status(400).send('Invalid image identifier');
  }

  const idLower = imageId.toLowerCase();
  if (idLower.includes('placeholder') || idLower.includes('socialandcocktail') || idLower.includes('social_and_cocktail')) {
    return res.status(404).send('Image blocked');
  }

  const baseURL = env.COCKTAILDB_API_BASE_URL;

  // Format file name and append fallback extension if missing
  let fileName = imageId;
  if (!/\.(jpg|jpeg|png|gif|webp)$/i.test(fileName)) {
    fileName = `${fileName}.jpeg`;
  }

  // Attempt different casing directories and filename variations to resolve upstream image inconsistencies
  const urlsToTry = [
    `${baseURL}/cocktailRecipe-search/imageId/${fileName}`,
    `${baseURL}/cocktailRecipe-search/imageID/${fileName}`,
    `${baseURL}/cocktailRecipe-search/imageId/${imageId}`,
    `${baseURL}/cocktailRecipe-search/imageID/${imageId}`
  ];

  for (const url of urlsToTry) {
    try {
      const response = await axios({
        method: 'GET',
        url,
        responseType: 'stream',
        timeout: 3000
      });

      res.setHeader('Content-Type', response.headers['content-type'] || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
      response.data.pipe(res);
      return; // Terminate successfully
    } catch (err) {
      // Continue to try the next path variation
    }
  }

  // Return 404 if all resolution paths fail
  return res.status(404).send('Image not found');
});

export default router;
