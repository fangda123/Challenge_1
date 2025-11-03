/**
 * CHALLENGE 2: Tree & Hierarchy Rendering
 * 
 * เป้าหมาย:
 * - สร้าง tree structure ที่ลึก (depth=10, breadth=20)
 * - Lazy load children (fetch เมื่อ expand)
 * - Search พร้อม auto-expand ancestors
 * - Response time < 300ms
 * 
 * กลยุทธ์:
 * 1. เก็บ nodes ใน Map → O(1) lookup
 * 2. เก็บ children ใน Map<parentId, childIds[]> → O(1) get children
 * 3. Search: pre-index nodes by name
 * 4. Path: traverse parent pointers จาก node → root
 */

import { Router, Request, Response } from 'express';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  TreeNode,
  SearchResult,
  PathNode,
  TreeSeedParams,
  SeedResponse,
} from '../types/index.js';

const router = Router();

// ===== In-Memory Tree Database =====

/**
 * Map สำหรับเก็บ nodes ทั้งหมด
 */
let nodes: Map<string, TreeNode> = new Map();

/**
 * Map สำหรับเก็บ children ของแต่ละ node
 * Key = parentId, Value = array of child ids
 */
let childrenMap: Map<string, string[]> = new Map();

/**
 * Search index: Map จาก name (lowercase) → node ids
 */
let searchIndex: Map<string, string[]> = new Map();

/**
 * Root node ids (nodes ที่ parentId === null)
 */
let rootNodeIds: string[] = [];

// ===== Helper Functions =====

/**
 * สร้าง node ID แบบ hierarchical
 * เช่น: "1", "1-1", "1-1-1", "1-1-2", etc.
 */
function generateNodeId(parentId: string | null, index: number): string {
  return parentId ? `${parentId}-${index}` : `${index}`;
}

/**
 * สร้าง path จาก node ไปยัง root
 * 
 * Algorithm:
 * 1. เริ่มที่ node ปัจจุบัน
 * 2. Traverse ขึ้นไปหา parent จนถึง root
 * 3. Return array ของ ancestors [root, ..., parent, self]
 */
function buildPath(nodeId: string): PathNode[] {
  const path: PathNode[] = [];
  let currentId: string | null = nodeId;
  
  while (currentId) {
    const node = nodes.get(currentId);
    if (!node) break;
    
    // เพิ่มที่ต้น array (เพื่อให้ root อยู่ข้างหน้า)
    path.unshift({
      id: node.id,
      name: node.name,
    });
    
    currentId = node.parentId;
  }
  
  return path;
}

/**
 * เพิ่ม node เข้า search index
 */
function indexNode(node: TreeNode) {
  const nameLower = node.name.toLowerCase();
  
  // Index ทุก token ใน name
  const tokens = nameLower.split(/\s+/);
  for (const token of tokens) {
    if (!searchIndex.has(token)) {
      searchIndex.set(token, []);
    }
    
    const nodeIds = searchIndex.get(token)!;
    if (!nodeIds.includes(node.id)) {
      nodeIds.push(node.id);
    }
  }
  
  // Index ด้วย full name
  if (!searchIndex.has(nameLower)) {
    searchIndex.set(nameLower, []);
  }
  const fullNameIds = searchIndex.get(nameLower)!;
  if (!fullNameIds.includes(node.id)) {
    fullNameIds.push(node.id);
  }
}

// ===== Seeding Endpoint =====

/**
 * POST /dev/seed?breadth=20&depth=10
 * 
 * สร้าง balanced tree:
 * - depth = จำนวนชั้น (0 = root)
 * - breadth = จำนวน children ต่อ node
 * 
 * หมายเหตุ: จำกัดจำนวน nodes ไม่ให้เกิน 100,000 เพื่อป้องกัน memory overflow
 */
router.post('/seed-tree', asyncHandler(async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  // Parse params
  const params: TreeSeedParams = {
    breadth: Math.min(parseInt(req.query.breadth as string) || 20, 100), // max 100
    depth: Math.min(parseInt(req.query.depth as string) || 10, 15), // max 15
  };
  
  console.info('🌱 Seeding tree...');
  console.info(`   Breadth: ${params.breadth}`);
  console.info(`   Depth: ${params.depth}`);
  
  // คำนวณจำนวน nodes โดยประมาณ (geometric series)
  const estimatedNodes = Math.min(
    Math.floor((Math.pow(params.breadth!, params.depth! + 1) - 1) / (params.breadth! - 1)),
    100000 // จำกัดไว้ที่ 100k nodes
  );
  
  console.info(`   Estimated nodes: ${estimatedNodes.toLocaleString()}`);
  
  // รีเซ็ตข้อมูล
  nodes = new Map();
  childrenMap = new Map();
  searchIndex = new Map();
  rootNodeIds = [];
  
  const categories = [
    'Engineering', 'Design', 'Product', 'Marketing', 'Sales',
    'Finance', 'HR', 'Operations', 'Legal', 'Support',
  ];
  
  const teams = [
    'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon',
    'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa',
  ];
  
  let nodeCount = 0;
  const maxNodes = 100000;
  
  /**
   * สร้าง nodes แบบ recursive (BFS style)
   */
  function createNodes(
    parentId: string | null,
    currentDepth: number,
    parentName: string
  ) {
    if (currentDepth > params.depth! || nodeCount >= maxNodes) {
      return;
    }
    
    const childCount = currentDepth === 0 ? 5 : params.breadth!; // root มี 5 children
    
    for (let i = 1; i <= childCount && nodeCount < maxNodes; i++) {
      nodeCount++;
      
      const nodeId = generateNodeId(parentId, i);
      
      // สร้างชื่อ node
      let nodeName: string;
      if (currentDepth === 0) {
        // Root level: ใช้ categories
        nodeName = categories[i - 1] || `Department ${i}`;
      } else if (currentDepth === 1) {
        // Level 1: ใช้ teams
        nodeName = `${parentName} - ${teams[(i - 1) % teams.length]} Team`;
      } else {
        // Deeper levels
        nodeName = `${parentName} - Item ${i}`;
      }
      
      // ตรวจสอบว่ามี children หรือไม่
      const hasChildren = currentDepth < params.depth!;
      
      // สร้าง node
      const node: TreeNode = {
        id: nodeId,
        parentId,
        name: nodeName,
        hasChildren,
      };
      
      nodes.set(nodeId, node);
      indexNode(node);
      
      // เพิ่มใน childrenMap
      if (parentId) {
        if (!childrenMap.has(parentId)) {
          childrenMap.set(parentId, []);
        }
        childrenMap.get(parentId)!.push(nodeId);
      } else {
        rootNodeIds.push(nodeId);
      }
      
      // สร้าง children (recursive)
      if (hasChildren) {
        createNodes(nodeId, currentDepth + 1, nodeName);
      }
    }
  }
  
  // สร้าง tree
  createNodes(null, 0, '');
  
  const duration = Date.now() - startTime;
  
  console.info(`✅ Tree seeding completed in ${duration}ms`);
  console.info(`   Total nodes: ${nodeCount.toLocaleString()}`);
  
  const response: SeedResponse = {
    success: true,
    message: `Successfully created tree with ${nodeCount.toLocaleString()} nodes`,
    counts: {
      nodes: nodeCount,
    },
  };
  
  res.json(response);
}));

// ===== Get Root Nodes =====

/**
 * GET /api/nodes/root
 * 
 * Return root nodes (parentId === null)
 */
router.get('/nodes/root', asyncHandler(async (_req: Request, res: Response) => {
  const rootNodes = rootNodeIds.map(id => nodes.get(id)!).filter(Boolean);
  
  res.json({
    items: rootNodes,
    count: rootNodes.length,
  });
}));

// ===== Get Node Children =====

/**
 * GET /api/nodes/:id/children
 * 
 * Return children ของ node นี้ (lazy load)
 * Response time: < 300ms
 */
router.get('/nodes/:id/children', asyncHandler(async (req: Request, res: Response) => {
  const nodeId = req.params.id;
  
  // ตรวจสอบว่า node มีอยู่จริง
  const node = nodes.get(nodeId);
  if (!node) {
    throw new AppError(404, 'Node not found');
  }
  
  // ดึง children จาก childrenMap
  const childIds = childrenMap.get(nodeId) || [];
  const children = childIds.map(id => nodes.get(id)!).filter(Boolean);
  
  res.json({
    items: children,
    count: children.length,
  });
}));

// ===== Search Nodes =====

/**
 * GET /api/search?q=alpha&limit=100
 * 
 * ค้นหา nodes ที่ match กับ query
 * Return พร้อม path จาก root → node
 * 
 * Algorithm:
 * 1. Search ใน index (O(1))
 * 2. Build path สำหรับแต่ละ result
 * 3. Limit results
 */
router.get('/search', asyncHandler(async (req: Request, res: Response) => {
  const query = (req.query.q as string)?.trim().toLowerCase();
  const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
  
  if (!query) {
    throw new AppError(400, 'Search query is required');
  }
  
  if (query.length < 2) {
    throw new AppError(400, 'Search query must be at least 2 characters');
  }
  
  // ค้นหา matching nodes
  const matchedNodeIds = new Set<string>();
  
  // 1. ค้นหาด้วย exact match
  if (searchIndex.has(query)) {
    searchIndex.get(query)!.forEach(id => matchedNodeIds.add(id));
  }
  
  // 2. ค้นหาด้วย partial match (substring)
  for (const [key, nodeIds] of searchIndex.entries()) {
    if (key.includes(query)) {
      nodeIds.forEach(id => matchedNodeIds.add(id));
    }
  }
  
  // 3. Fallback: search ใน name ทุก node (ช้ากว่า แต่ครอบคลุม)
  if (matchedNodeIds.size === 0) {
    for (const node of nodes.values()) {
      if (node.name.toLowerCase().includes(query)) {
        matchedNodeIds.add(node.id);
      }
    }
  }
  
  // Build results พร้อม paths
  const results: SearchResult[] = Array.from(matchedNodeIds)
    .slice(0, limit)
    .map(nodeId => {
      const node = nodes.get(nodeId)!;
      return {
        id: node.id,
        name: node.name,
        path: buildPath(nodeId),
      };
    });
  
  res.json({
    items: results,
    count: results.length,
    total: matchedNodeIds.size,
    query,
  });
}));

// ===== Get Node Details =====

/**
 * GET /api/nodes/:id
 * 
 * ดึงข้อมูล node เดียว
 */
router.get('/nodes/:id', asyncHandler(async (req: Request, res: Response) => {
  const nodeId = req.params.id;
  
  const node = nodes.get(nodeId);
  if (!node) {
    throw new AppError(404, 'Node not found');
  }
  
  res.json({
    ...node,
    path: buildPath(nodeId),
  });
}));

export { router as challenge2Router };

