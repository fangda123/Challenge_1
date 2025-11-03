/**
 * Frontend Types (Shared with Backend)
 * 
 * Note: ในโปรเจคจริงควรสร้าง shared package แยก
 * แต่สำหรับ interview จะ copy types มาใช้
 */

// ===== Challenge 1: Data Processing =====

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
}

export interface Order {
  id: number;
  userId: number;
  productId: number;
  amount: number;
  createdAt: string;
}

export interface UserRow extends User {
  orderCount: number;
  orderTotal: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UsersQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: 'name' | 'email' | 'createdAt' | 'orderTotal';
  sortDir?: 'asc' | 'desc';
}

// ===== Challenge 2: Tree Hierarchy =====

export interface TreeNode {
  id: string;
  parentId: string | null;
  name: string;
  hasChildren: boolean;
}

export interface PathNode {
  id: string;
  name: string;
}

export interface SearchResult {
  id: string;
  name: string;
  path: PathNode[];
}

// ===== Challenge 3: Real-time Dashboard =====

export interface Quote {
  symbol: string;
  price: number;
  ts: string;
  change?: number;
}

export interface WSMessage {
  type: 'subscribe' | 'unsubscribe' | 'quote' | 'ping' | 'pong' | 'connected' | 'error';
  symbols?: string[];
  quote?: Quote;
  message?: string;
  availableSymbols?: string[];
}

// ===== Common =====

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

