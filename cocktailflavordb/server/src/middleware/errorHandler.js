export default function errorHandler(err, req, res, next) {
  console.error('BFF Error Handler caught an error:', err);

  const statusCode = err.status || err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  
  // Redact message for 500 errors in production to prevent leaking upstream secrets/endpoints
  const message = isProd && statusCode >= 500 
    ? 'Internal Server Error' 
    : err.message || 'Internal Server Error';

  // Return formatted error. normalizeResponse middleware will capture this JSON structure.
  res.status(statusCode).json({
    success: false,
    error: message
  });
}
