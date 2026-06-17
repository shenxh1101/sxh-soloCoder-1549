const BASE_URL = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || '请求失败');
  return data.data;
}

export const api = {
  getCustomers: (search?: string) =>
    request<any[]>(`/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getCustomer: (id: number) => request<any>(`/customers/${id}`),
  createCustomer: (data: { name: string; phone: string }) =>
    request<any>('/customers', { method: 'POST', body: JSON.stringify(data) }),
  updateCustomer: (id: number, data: { name: string; phone: string }) =>
    request<any>(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getIdPhotos: (filters?: { status?: string; date?: string }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.date) params.set('date', filters.date);
    const qs = params.toString();
    return request<any[]>(`/id-photos${qs ? `?${qs}` : ''}`);
  },
  getIdPhoto: (id: number) => request<any>(`/id-photos/${id}`),
  createIdPhoto: (data: { customer_id: number; size: string; background: string; note?: string }) =>
    request<any>('/id-photos', { method: 'POST', body: JSON.stringify(data) }),
  updateIdPhoto: (id: number, data: any) =>
    request<any>(`/id-photos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getPrintings: (filters?: { status?: string; date?: string }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.date) params.set('date', filters.date);
    const qs = params.toString();
    return request<any[]>(`/printings${qs ? `?${qs}` : ''}`);
  },
  getPrinting: (id: number) => request<any>(`/printings/${id}`),
  createPrinting: (data: { customer_id: number; size: string; quantity: number }) =>
    request<any>('/printings', { method: 'POST', body: JSON.stringify(data) }),
  updatePrinting: (id: number, data: any) =>
    request<any>(`/printings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getInventory: () => request<any[]>('/inventory'),
  restockInventory: (data: { size: string; quantity: number }) =>
    request<any>('/inventory/restock', { method: 'POST', body: JSON.stringify(data) }),
  getInventoryAlerts: () => request<any[]>('/inventory/alerts'),

  getMonthlyStats: (month: string) => request<any>(`/statistics/monthly?month=${month}`),
  getTrend: () => request<any[]>('/statistics/trend'),
  getRanking: (month: string) => request<any[]>(`/statistics/ranking?month=${month}`),
};
