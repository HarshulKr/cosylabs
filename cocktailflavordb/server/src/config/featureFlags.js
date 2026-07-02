import axios from 'axios';
import env from './env.js';

let features = {
  flavorCompoundSearch: true, // Enabled as documented in new API collection
  nutritionSearch: true,
  ingredientSearch: true,
  pairingExplorer: true,
  cocktailNetwork: true,
  ingredientsByFrequency: false, // Disabled by default, not supported in current upstream API
  version: '1.0.0'
};

export async function initFeatureFlags() {
  const baseURL = env.COCKTAILDB_API_BASE_URL;
  try {
    const response = await axios.get(`${baseURL}/cocktailRecipe-search/version`, { timeout: 3000 });
    const data = response.data;
    
    // Check if upstream response represents success and load version
    const success = data.success === true || data.success === 'true';
    const version = data.version || (data.payload && data.payload.version) || '1.0.0';
    
    features.version = version;
    
    // Parse version or specific flags
    const payloadFeatures = data.features || (data.payload && data.payload.features);
    if (payloadFeatures) {
      features = { ...features, ...payloadFeatures };
    } else {
      // Or infer features from version: version 2.0+ supports flavor compound search
      const major = parseInt(version.split('.')[0], 10);
      if (major >= 2) {
        features.flavorCompoundSearch = true;
      }
    }
    console.log('Loaded feature flags from upstream:', features);
  } catch (error) {
    console.warn(`Could not reach upstream version endpoint (${baseURL}/cocktailRecipe-search/version): ${error.message}. Running with default features.`);
  }
}

export function getFeatureFlags() {
  return features;
}
