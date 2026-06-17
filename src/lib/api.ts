const BASE_URL = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!data.success) {
    const err: any = new Error(data.error || '请求失败');
    err.data = data.data;
    throw err;
  }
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

  getIdPhotos: (filters?: { status?: string; date?: string; has_photo?: boolean; photo_status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.date) params.set('date', filters.date);
    if (filters?.has_photo !== undefined) params.set('has_photo', String(filters.has_photo));
    if (filters?.photo_status) params.set('photo_status', filters.photo_status);
    const qs = params.toString();
    return request<any[]>(`/id-photos${qs ? `?${qs}` : ''}`);
  },
  getIdPhoto: (id: number) => request<any>(`/id-photos/${id}`),
  createIdPhoto: (data: { customer_id: number; size: string; background: string; note?: string; photo_url?: string }) =>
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
    request<{ order: any; inventory: any }>('/printings', { method: 'POST', body: JSON.stringify(data) }),
  updatePrinting: (id: number, data: any) =>
    request<any>(`/printings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getInventory: () => request<any[]>('/inventory'),
  restockInventory: (data: { size: string; quantity: number; note?: string }) =>
    request<any>('/inventory/restock', { method: 'POST', body: JSON.stringify(data) }),
  getInventoryAlerts: () => request<any[]>('/inventory/alerts'),
  getInventoryLogs: (size?: string) =>
    request<any[]>(`/inventory/logs${size ? `?size=${size}` : ''}`),

  getMonthlyStats: (month: string) => request<any>(`/statistics/monthly?month=${month}`),
  getTrend: (month?: string) => {
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    const qs = params.toString();
    return request<any[]>(`/statistics/trend${qs ? `?${qs}` : ''}`);
  },
  getRanking: (month: string) => request<any[]>(`/statistics/ranking?month=${month}`),

  getFollowups: (filters?: { date?: string; customer_id?: number; status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.date) params.set('date', filters.date);
    if (filters?.customer_id !== undefined) params.set('customer_id', String(filters.customer_id));
    if (filters?.status) params.set('status', filters.status);
    const qs = params.toString();
    return request<any[]>(`/followups${qs ? `?${qs}` : ''}`);
  },
  getTodayFollowups: () => request<any[]>('/followups/today'),
  createFollowup: (data: { customer_id: number; followup_date: string; content?: string; status?: string }) =>
    request<any>('/followups', { method: 'POST', body: JSON.stringify(data) }),
  updateFollowup: (id: number, data: any) =>
    request<any>(`/followups/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFollowup: (id: number) =>
    request<void>(`/followups/${id}`, { method: 'DELETE' }),
};
