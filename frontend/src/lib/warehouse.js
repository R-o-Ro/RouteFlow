import api from './axios';

export const getWarehouse = async () => {
  try {
    const { data } = await api.get('/settings/warehouse');
    return data;
  } catch {
    return { lat: 26.9124, lng: 75.7873, name: 'Main Warehouse', address: 'Jaipur, Rajasthan' };
  }
};