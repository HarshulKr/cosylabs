import axios from 'axios';
import env from '../config/env.js';

const getClient = () => {
  const baseURL = env.COCKTAILDB_API_BASE_URL;
  return axios.create({
    baseURL,
    timeout: 5000,
    headers: {
      'Content-Type': 'application/json'
    }
  });
};

export const cocktaildbClient = {
  async get(url, config = {}) {
    const client = getClient();
    const { suppress404Warning, ...axiosConfig } = config;
    try {
      const response = await client.get(url, axiosConfig);
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        if (!suppress404Warning) {
          console.warn(`Upstream API GET returned 404 on ${url}`);
        }
      } else {
        console.error(`Upstream API GET error on ${url}:`, error.message);
      }
      throw error;
    }
  },

  async post(url, data, config = {}) {
    const client = getClient();
    const { suppress404Warning, ...axiosConfig } = config;
    try {
      const response = await client.post(url, data, axiosConfig);
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        if (!suppress404Warning) {
          console.warn(`Upstream API POST returned 404 on ${url}`);
        }
      } else {
        console.error(`Upstream API POST error on ${url}:`, error.message);
      }
      throw error;
    }
  }
};
