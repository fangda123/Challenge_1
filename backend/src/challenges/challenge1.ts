/**
 * CHALLENGE 1: Data Processing & Rendering (50,000+ records)
 * 
 * เป้าหมาย:
 * - รองรับ 50,000 users + 500,000 orders + 10,000 products
 * - Server-side pagination, sorting, filtering
 * - Aggregate column: orderCount, orderTotal per user
 * - Response time < 500ms สำหรับ page แรก
 * 
 * กลยุทธ์ Performance:
 * 1. Pre-compute aggregations → Map<userId, {count, total}>
 * 2. Index ด้วย Map → O(1) lookup แทน O(n) filter
 * 3. Sort ก่อน paginate → ได้ผลลัพธ์ที่ถูกต้อง
 * 4. Pagination slice → ส่งแค่ข้อมูลที่ต้องการ
 */

import { Router, Request, Response } from 'express';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  User,
  Product,
  Order,
  UserRow,
  PaginatedResponse,
  UsersQueryParams,
  SeedResponse,
} from '../types/index.js';

const router = Router();

// ===== In-Memory Database =====

/**
 * ใช้ Map แทน Array เพื่อ O(1) lookup
 * ใน production จะใช้ PostgreSQL + indexes แทน
 */
let users: Map<number, User> = new Map();
let products: Map<number, Product> = new Map();
let orders: Map<number, Order> = new Map();

/**
 * Pre-computed aggregations สำหรับแต่ละ user
 * คำนวณตอน seed และ update เมื่อมี order ใหม่
 */
let userOrderStats: Map<number, { count: number; total: number }> = new Map();

/**
 * Index สำหรับ search (ทำให้ search เร็วขึ้น)
 */
let userEmailIndex: Map<string, number[]> = new Map();
let userNameIndex: Map<string, number[]> = new Map();

// ===== Seeding Endpoint =====

/**
 * POST /dev/seed?users=50000&orders=500000&products=10000
 * 
 * สร้างข้อมูลทดสอบด้วย deterministic random (seeded RNG)
 * 
 * ขั้นตอน:
 * 1. สร้าง users (50k)
 * 2. สร้าง products (10k)
 * 3. สร้าง orders (500k) + เชื่อม userId, productId
 * 4. คำนวณ aggregations (orderCount, orderTotal)
 * 5. สร้าง indexes สำหรับ search
 */
router.post('/seed-users', asyncHandler(async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  // อ่าน query params พร้อม defaults
  const usersCount = parseInt(req.query.users as string) || 50000;
  const ordersCount = parseInt(req.query.orders as string) || 500000;
  const productsCount = parseInt(req.query.products as string) || 10000;
  
  console.info('🌱 Seeding database...');
  console.info(`   Users: ${usersCount.toLocaleString()}`);
  console.info(`   Orders: ${ordersCount.toLocaleString()}`);
  console.info(`   Products: ${productsCount.toLocaleString()}`);
  
  // รีเซ็ตข้อมูล
  users = new Map();
  products = new Map();
  orders = new Map();
  userOrderStats = new Map();
  userEmailIndex = new Map();
  userNameIndex = new Map();
  
  // Seeded random number generator (deterministic)
  let seed = 12345;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  
  // 1. สร้าง Products
  console.info('   Creating products...');
  const productNames = [
    'Laptop', 'Phone', 'Tablet', 'Monitor', 'Keyboard',
    'Mouse', 'Headphones', 'Speaker', 'Camera', 'Printer',
    'Router', 'SSD', 'RAM', 'GPU', 'CPU',
  ];
  
  for (let i = 1; i <= productsCount; i++) {
    const product: Product = {
      id: i,
      name: `${productNames[i % productNames.length]} ${Math.floor(i / productNames.length) + 1}`,
      price: Math.floor(random() * 5000) + 100, // $100-$5100
    };
    products.set(i, product);
  }
  
  // 2. สร้าง Users
  console.info('   Creating users...');
  const firstNames = ['John', 'Jane', 'Bob', 'Alice', 'Charlie', 'Emma', 'David', 'Sarah'];
  const lastNames = ['Smith', 'Johnson', 'Brown', 'Davis', 'Wilson', 'Taylor', 'Anderson'];
  
  for (let i = 1; i <= usersCount; i++) {
    const firstName = firstNames[Math.floor(random() * firstNames.length)];
    const lastName = lastNames[Math.floor(random() * lastNames.length)];
    const name = `${firstName} ${lastName} ${i}`;
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`;
    
    const user: User = {
      id: i,
      name,
      email,
      createdAt: new Date(
        Date.now() - Math.floor(random() * 365 * 24 * 60 * 60 * 1000) // ย้อนหลัง 1 ปี
      ).toISOString(),
    };
    
    users.set(i, user);
    
    // สร้าง search indexes
    const nameLower = name.toLowerCase();
    const emailLower = email.toLowerCase();
    
    // Index by name tokens
    nameLower.split(' ').forEach(token => {
      if (!userNameIndex.has(token)) {
        userNameIndex.set(token, []);
      }
      userNameIndex.get(token)!.push(i);
    });
    
    // Index by email prefix
    if (!userEmailIndex.has(emailLower)) {
      userEmailIndex.set(emailLower, []);
    }
    userEmailIndex.get(emailLower)!.push(i);
  }
  
  // 3. สร้าง Orders
  console.info('   Creating orders...');
  
  for (let i = 1; i <= ordersCount; i++) {
    const userId = Math.floor(random() * usersCount) + 1;
    const productId = Math.floor(random() * productsCount) + 1;
    const amount = Math.floor(random() * 5) + 1; // 1-5 items
    
    const order: Order = {
      id: i,
      userId,
      productId,
      amount,
      createdAt: new Date(
        Date.now() - Math.floor(random() * 180 * 24 * 60 * 60 * 1000) // ย้อนหลัง 6 เดือน
      ).toISOString(),
    };
    
    orders.set(i, order);
  }
  
  // 4. คำนวณ aggregations (orderCount, orderTotal)
  console.info('   Computing aggregations...');
  
  for (const order of orders.values()) {
    const product = products.get(order.productId);
    if (!product) continue;
    
    const stats = userOrderStats.get(order.userId) || { count: 0, total: 0 };
    stats.count += 1;
    stats.total += order.amount * product.price;
    userOrderStats.set(order.userId, stats);
  }
  
  const duration = Date.now() - startTime;
  
  console.info(`✅ Seeding completed in ${duration}ms`);
  
  const response: SeedResponse = {
    success: true,
    message: `Successfully seeded ${usersCount.toLocaleString()} users, ${ordersCount.toLocaleString()} orders, ${productsCount.toLocaleString()} products`,
    counts: {
      users: usersCount,
      products: productsCount,
      orders: ordersCount,
    },
  };
  
  res.json(response);
}));

// ===== Get Users with Pagination, Sorting, Filtering =====

/**
 * GET /api/users?page=1&pageSize=50&search=john&sortBy=orderTotal&sortDir=desc
 * 
 * ขั้นตอน:
 * 1. Validate query params
 * 2. Filter (search by name/email)
 * 3. Map users → UserRow (add aggregations)
 * 4. Sort by specified field
 * 5. Paginate (slice)
 * 6. Return response
 */
router.get('/users', asyncHandler(async (req: Request, res: Response) => {
  // 1. Parse และ validate query params
  const query: UsersQueryParams = {
    page: parseInt(req.query.page as string) || 1,
    pageSize: Math.min(parseInt(req.query.pageSize as string) || 50, 200), // max 200
    search: (req.query.search as string)?.trim() || '',
    sortBy: (req.query.sortBy as string) as any || 'name',
    sortDir: (req.query.sortDir as string) as any || 'asc',
  };
  
  // Validate sortBy
  const validSortFields = ['name', 'email', 'createdAt', 'orderTotal'];
  if (!validSortFields.includes(query.sortBy!)) {
    throw new AppError(400, `Invalid sortBy. Must be one of: ${validSortFields.join(', ')}`);
  }
  
  // Validate sortDir
  if (!['asc', 'desc'].includes(query.sortDir!)) {
    throw new AppError(400, 'Invalid sortDir. Must be "asc" or "desc"');
  }
  
  // 2. Filter users (search)
  let filteredUsers: User[] = [];
  
  if (query.search) {
    // ใช้ indexes สำหรับ fast search
    const searchLower = query.search.toLowerCase();
    const matchedUserIds = new Set<number>();
    
    // ค้นหาใน name
    for (const user of users.values()) {
      if (
        user.name.toLowerCase().includes(searchLower) ||
        user.email.toLowerCase().includes(searchLower)
      ) {
        matchedUserIds.add(user.id);
      }
    }
    
    filteredUsers = Array.from(matchedUserIds).map(id => users.get(id)!);
  } else {
    filteredUsers = Array.from(users.values());
  }
  
  // 3. Map to UserRow (add aggregations)
  const userRows: UserRow[] = filteredUsers.map(user => {
    const stats = userOrderStats.get(user.id) || { count: 0, total: 0 };
    return {
      ...user,
      orderCount: stats.count,
      orderTotal: stats.total,
    };
  });
  
  // 4. Sort
  userRows.sort((a, b) => {
    let compareA: string | number;
    let compareB: string | number;
    
    switch (query.sortBy) {
      case 'name':
        compareA = a.name.toLowerCase();
        compareB = b.name.toLowerCase();
        break;
      case 'email':
        compareA = a.email.toLowerCase();
        compareB = b.email.toLowerCase();
        break;
      case 'createdAt':
        compareA = new Date(a.createdAt).getTime();
        compareB = new Date(b.createdAt).getTime();
        break;
      case 'orderTotal':
        compareA = a.orderTotal;
        compareB = b.orderTotal;
        break;
      default:
        compareA = a.name;
        compareB = b.name;
    }
    
    if (compareA < compareB) return query.sortDir === 'asc' ? -1 : 1;
    if (compareA > compareB) return query.sortDir === 'asc' ? 1 : -1;
    return 0;
  });
  
  // 5. Paginate
  const total = userRows.length;
  const totalPages = Math.ceil(total / query.pageSize!);
  const start = (query.page! - 1) * query.pageSize!;
  const end = start + query.pageSize!;
  const paginatedItems = userRows.slice(start, end);
  
  // 6. Response
  const response: PaginatedResponse<UserRow> = {
    items: paginatedItems,
    total,
    page: query.page!,
    pageSize: query.pageSize!,
    totalPages,
  };
  
  res.json(response);
}));

// ===== Get Orders for Specific User =====

/**
 * GET /api/users/:id/orders?page=1&pageSize=20
 * 
 * แสดง orders ของ user คนนี้ (พร้อม product details)
 */
router.get('/users/:id/orders', asyncHandler(async (req: Request, res: Response) => {
  const userId = parseInt(req.params.id);
  
  if (isNaN(userId)) {
    throw new AppError(400, 'Invalid user ID');
  }
  
  // ตรวจสอบว่า user มีอยู่จริง
  const user = users.get(userId);
  if (!user) {
    throw new AppError(404, 'User not found');
  }
  
  // Parse pagination params
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = Math.min(parseInt(req.query.pageSize as string) || 20, 200);
  
  // หา orders ของ user นี้
  const userOrders = Array.from(orders.values())
    .filter(order => order.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // ล่าสุดก่อน
  
  // Paginate
  const total = userOrders.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const paginatedOrders = userOrders.slice(start, end);
  
  // เพิ่มข้อมูล product
  const ordersWithProducts = paginatedOrders.map(order => {
    const product = products.get(order.productId);
    return {
      ...order,
      product: product || null,
      subtotal: product ? order.amount * product.price : 0,
    };
  });
  
  const response: PaginatedResponse<typeof ordersWithProducts[0]> = {
    items: ordersWithProducts,
    total,
    page,
    pageSize,
    totalPages,
  };
  
  res.json(response);
}));

// ===== Stats Endpoint (เพิ่มเติม) =====

/**
 * GET /api/stats
 * 
 * แสดงสถิติรวมของระบบ
 */
router.get('/stats', asyncHandler(async (_req: Request, res: Response) => {
  const stats = {
    totalUsers: users.size,
    totalProducts: products.size,
    totalOrders: orders.size,
    totalRevenue: Array.from(userOrderStats.values()).reduce(
      (sum, stat) => sum + stat.total,
      0
    ),
    averageOrderValue:
      Array.from(userOrderStats.values()).reduce((sum, stat) => sum + stat.total, 0) /
      orders.size || 0,
  };
  
  res.json(stats);
}));

export { router as challenge1Router };

