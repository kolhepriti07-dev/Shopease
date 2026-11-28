import { request } from './client.js';

export const getProducts = () => request('/products');

export async function getProduct(id) {
  try {
    return await request(`/products/${encodeURIComponent(id)}`);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

export const getCategories = () => request('/categories');
