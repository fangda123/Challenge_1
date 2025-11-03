/**
 * ไฟล์ Type Definitions สำหรับทุก Challenge
 * 
 * หมายเหตุ: ใช้ TypeScript เพื่อ type safety และลด bugs
 * กำหนด interface ทุกอย่างไว้ที่นี่เพื่อให้ reuse ได้ทั้ง backend และ frontend
 */

// ===== CHALLENGE 1: Data Processing =====

/**
 * User: ข้อมูลผู้ใช้พื้นฐาน
 */
export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string; // ISO timestamp
}

/**
 * Product: สินค้า
 */
export interface Product {
  id: number;
  name: string;
  price: number;
}

/**
 * Order: คำสั่งซื้อที่เชื่อมระหว่าง User และ Product
 */
export interface Order {
  id: number;
  userId: number;
  productId: number;
  amount: number; // จำนวนสินค้า
  createdAt: string; // ISO timestamp
}

/**
 * UserRow: User + ข้อมูล aggregate (orderCount, orderTotal)
 * ใช้สำหรับแสดงในตารางหน้าแรก
 */
export interface UserRow extends User {
  orderCount: number;    // จำนวน orders ทั้งหมดของ user นี้
  orderTotal: number;    // มูลค่ารวมของ orders ทั้งหมด (amount × price)
}

/**
 * PaginatedResponse: Generic type สำหรับ response ที่มี pagination
 */
export interface PaginatedResponse<T> {
  items: T[];           // ข้อมูลในหน้านี้
  total: number;        // จำนวนข้อมูลทั้งหมด (ก่อน pagination)
  page: number;         // หน้าปัจจุบัน (1-based)
  pageSize: number;     // จำนวน items ต่อหน้า
  totalPages: number;   // จำนวนหน้าทั้งหมด
}

/**
 * UsersQueryParams: Query parameters สำหรับ GET /api/users
 */
export interface UsersQueryParams {
  page?: number;        // Default: 1
  pageSize?: number;    // Default: 50, Max: 200
  search?: string;      // ค้นหาใน name, email
  sortBy?: 'name' | 'email' | 'createdAt' | 'orderTotal'; // Default: name
  sortDir?: 'asc' | 'desc'; // Default: asc
}

// ===== CHALLENGE 2: Tree Hierarchy =====

/**
 * TreeNode: โหนดใน tree structure
 */
export interface TreeNode {
  id: string;
  parentId: string | null;  // null = root node
  name: string;
  hasChildren: boolean;     // บอกว่ามี children หรือไม่ (สำหรับ lazy load)
}

/**
 * TreeNodeWithChildren: TreeNode + children ที่โหลดมาแล้ว
 */
export interface TreeNodeWithChildren extends TreeNode {
  children?: TreeNode[];
}

/**
 * PathNode: โหนดที่ใช้แสดง breadcrumb path
 */
export interface PathNode {
  id: string;
  name: string;
}

/**
 * SearchResult: ผลลัพธ์การค้นหาพร้อม path จาก root
 */
export interface SearchResult {
  id: string;
  name: string;
  path: PathNode[];  // [root, ..., parent, self]
}

/**
 * TreeSeedParams: Parameters สำหรับ seeding tree
 */
export interface TreeSeedParams {
  breadth?: number;  // จำนวน children ต่อ node (Default: 20)
  depth?: number;    // ความลึกของ tree (Default: 10)
}

// ===== CHALLENGE 3: Real-time Dashboard =====

/**
 * Quote: ราคาหุ้น ณ เวลาหนึ่ง
 */
export interface Quote {
  symbol: string;      // เช่น "AAPL", "MSFT"
  price: number;       // ราคาปัจจุบัน
  ts: string;          // ISO timestamp
  change?: number;     // การเปลี่ยนแปลงจากราคาก่อนหน้า (optional)
}

/**
 * WSMessage: Message format สำหรับ WebSocket
 */
export interface WSMessage {
  type: 'subscribe' | 'unsubscribe' | 'quote' | 'ping' | 'pong';
  symbols?: string[];  // สำหรับ subscribe/unsubscribe
  quote?: Quote;       // สำหรับ quote message
}

/**
 * SubscribeMessage: Client → Server (subscribe to symbols)
 */
export interface SubscribeMessage {
  type: 'subscribe';
  symbols: string[];
}

/**
 * QuoteMessage: Server → Client (quote update)
 */
export interface QuoteMessage {
  type: 'quote';
  quote: Quote;
}

// ===== Common Types =====

/**
 * ErrorResponse: Standard error response format
 */
export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

/**
 * SeedResponse: Response จาก seeding endpoint
 */
export interface SeedResponse {
  success: boolean;
  message: string;
  counts: {
    users?: number;
    products?: number;
    orders?: number;
    nodes?: number;
  };
}

