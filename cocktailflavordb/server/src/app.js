import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import normalizeResponse from './middleware/normalizeResponse.js';
import errorHandler from './middleware/errorHandler.js';

import cocktailsRouter from './routes/cocktails.js';
import searchRouter from './routes/search.js';
import nutritionRouter from './routes/nutrition.js';
import networkRouter from './routes/network.js';
import imagesRouter from './routes/images.js';
import structureRouter from './routes/structure.js';
import metaRouter from './routes/meta.js';
import ingredientsRouter from './routes/ingredients.js';
import flavorsRouter from './routes/flavors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 1. Security Headers (Helmet)
app.use(helmet({
  contentSecurityPolicy: false, // Avoid blocking React UI assets and scripts
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: false
}));

// 2. Response Compression (GZIP)
app.use(compression());

// 3. Rate Limiter Configuration
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many requests, please try again later.'
  }
});
app.use(limiter);

// 4. CORS configuration with production whitelist fallback
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, or same-origin)
    if (!origin) return callback(null, true);
    
    const envOrigins = process.env.ALLOWED_ORIGINS || process.env.CORS_ALLOWED_ORIGINS;
    const allowedOrigins = envOrigins ? envOrigins.split(',').map(o => o.trim()) : [];
    
    const isProd = process.env.NODE_ENV === 'production';
    const whitelist = isProd && allowedOrigins.length > 0 
      ? allowedOrigins 
      : ['http://localhost:5173', 'http://localhost:4000', 'http://localhost:4001'];
      
    if (!isProd || whitelist.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json({ limit: '50kb' }));

// Normalization middleware (runs on all JSON responses)
app.use(normalizeResponse);

// Routing Mount Points

// 1. Cocktails routing (/api/cocktails/of-the-day, /api/cocktails/top-rated)
app.use('/api/cocktails', cocktailsRouter);

// 2. Autocomplete suggestions (/api/cocktails/suggest -> searchRouter's /suggest)
app.use('/api/cocktails/suggest', (req, res, next) => {
  req.url = '/suggest';
  searchRouter(req, res, next);
});

// 3. Search routing (/api/cocktails/search/title, /api/cocktails/search/ingredients, /api/cocktails/search/flavor-compound)
app.use('/api/cocktails/search', searchRouter);

// 4. Nutrition routing (/api/cocktails/search/nutrition -> nutritionRouter's /)
app.use('/api/cocktails/search/nutrition', nutritionRouter);

// 5. Nutrition search-all routing (/api/cocktails/search/nutrition-all -> nutritionRouter's /nutrition-all)
app.use('/api/cocktails/search/nutrition-all', (req, res, next) => {
  req.url = '/nutrition-all';
  nutritionRouter(req, res, next);
});

// 6. Network routing (/api/network/cocktail/:id, /api/network/ingredient/:name, /api/network/flavor/:name)
app.use('/api/network', networkRouter);

// 7. Images proxy routing (/api/images/:imageId)
app.use('/api/images', imagesRouter);

// 7b. PubChem structure image proxy routing (/api/structure/:pubchemId)
app.use('/api/structure', structureRouter);

// 8. Meta routing (/api/features)
app.use('/api', metaRouter);

// 10. Ingredients routing (/api/ingredients/frequency, /api/ingredients/search)
app.use('/api/ingredients', ingredientsRouter);

// 11. Flavors routing (/api/flavors/search, /api/flavors/:pubchemId/cocktails, /api/flavors/:pubchemId/ingredients)
app.use('/api/flavors', flavorsRouter);

// 9. Nutrition range metadata routing (/api/meta/nutrition-ranges -> metaRouter's /nutrition-ranges)
app.use('/api/meta/nutrition-ranges', (req, res, next) => {
  req.url = '/nutrition-ranges';
  metaRouter(req, res, next);
});

// 12. Base ingredients metadata routing (/api/meta/base-ingredients -> metaRouter's /base-ingredients)
app.use('/api/meta/base-ingredients', (req, res, next) => {
  const queryString = req.originalUrl.includes('?') ? `?${req.originalUrl.split('?')[1]}` : '';
  req.url = `/base-ingredients${queryString}`;
  metaRouter(req, res, next);
});

// Serve static frontend assets in production
if (process.env.NODE_ENV === 'production') {
  const clientBuildPath = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientBuildPath));
  
  // Serve React app index.html for client-side routes
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next(); // Fall through to standard 404 / error handler
    }
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// Centralized error handler (must be registered last)
app.use(errorHandler);

export default app;
