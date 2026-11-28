import { request } from './client.js';

export const getOrders = () => request('/orders');

// Only IDs and quantities are sent; the server looks up prices, checks stock
// and calculates totals.
export const createOrder = ({ items, shipping }) =>
  request('/orders', {
    method: 'POST',
    body: { items: items.map(({ id, qty }) => ({ id, qty })), shipping },
  });
