/**
 * API Client
 * 
 * Centralized API calls พร้อม error handling
 * 
 * แนวคิด:
 * - Reusable fetch wrapper
 * - Automatic error handling
 * - Type-safe responses
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

/**
 * Generic fetch wrapper with error handling
 */
async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        error: 'Unknown Error',
        message: response.statusText,
      }));
      
      throw new Error(errorData.message || `HTTP ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Network error');
  }
}

// ===== Challenge 1 APIs =====

export const challenge1API = {
  /**
   * ดึงรายชื่อ users พร้อม pagination, sorting, filtering
   */
  getUsers: async (params: {
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortDir?: string;
  }) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        queryParams.append(key, String(value));
      }
    });
    
    return fetchAPI<any>(`/api/users?${queryParams.toString()}`);
  },
  
  /**
   * ดึง orders ของ user คนหนึ่ง
   */
  getUserOrders: async (userId: number, page = 1, pageSize = 20) => {
    return fetchAPI<any>(`/api/users/${userId}/orders?page=${page}&pageSize=${pageSize}`);
  },
  
  /**
   * ดึงสถิติรวม
   */
  getStats: async () => {
    return fetchAPI<any>('/api/stats');
  },
};

// ===== Challenge 2 APIs =====

export const challenge2API = {
  /**
   * ดึง root nodes
   */
  getRootNodes: async () => {
    return fetchAPI<{ items: any[]; count: number }>('/api/nodes/root');
  },
  
  /**
   * ดึง children ของ node
   */
  getNodeChildren: async (nodeId: string) => {
    return fetchAPI<{ items: any[]; count: number }>(`/api/nodes/${nodeId}/children`);
  },
  
  /**
   * ค้นหา nodes
   */
  searchNodes: async (query: string, limit = 100) => {
    return fetchAPI<{ items: any[]; count: number; total: number; query: string }>(
      `/api/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
  },
  
  /**
   * ดึงข้อมูล node เดียว
   */
  getNode: async (nodeId: string) => {
    return fetchAPI<any>(`/api/nodes/${nodeId}`);
  },
};

// ===== Challenge 3 APIs =====

export const challenge3API = {
  /**
   * ดึง quote snapshot
   */
  getQuoteSnapshot: async (symbols?: string[]) => {
    const url = symbols && symbols.length > 0
      ? `/api/quotes/snapshot?symbols=${symbols.join(',')}`
      : '/api/quotes/snapshot';
    return fetchAPI<{ quotes: any[]; count: number }>(url);
  },
  
  /**
   * ดึงรายชื่อ symbols ที่มี
   */
  getAvailableSymbols: async () => {
    return fetchAPI<{ symbols: string[]; count: number }>('/api/quotes/available');
  },
};

export default {
  challenge1: challenge1API,
  challenge2: challenge2API,
  challenge3: challenge3API,
};

