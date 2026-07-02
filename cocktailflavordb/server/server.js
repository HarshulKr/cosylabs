import app from './src/app.js';
import { initFeatureFlags } from './src/config/featureFlags.js';
import env from './src/config/env.js';

const PORT = env.PORT;

// Initialize feature flags by checking upstream API version before launching the server
try {
  await initFeatureFlags();
} catch (error) {
  console.warn('Warning: Failed to fetch upstream version at startup. Using default feature flags.', error.message);
}

app.listen(PORT, () => {
  console.log(`BFF Server running on http://localhost:${PORT} in ${env.NODE_ENV} mode`);
});
