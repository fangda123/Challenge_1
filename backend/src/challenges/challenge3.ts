/**
 * CHALLENGE 3: Real-time Dashboard
 * 
 * เป้าหมาย:
 * - WebSocket server สำหรับ real-time stock quotes
 * - รองรับ 10-50 updates/second
 * - Heartbeat ping/pong (15s)
 * - Reconnection strategy
 * 
 * กลยุทธ์:
 * 1. Publisher-Subscriber pattern
 * 2. Batch updates ก่อนส่ง (reduce messages)
 * 3. Heartbeat เพื่อตรวจสอบ connection
 * 4. Max clients limit
 */

import { WebSocketServer, WebSocket } from 'ws';
import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { Quote, WSMessage } from '../types/index.js';

const router = Router();

// ===== In-Memory Quote Store =====

/**
 * เก็บ quote ล่าสุดของแต่ละ symbol
 */
const quotes: Map<string, Quote> = new Map();

/**
 * รายชื่อ symbols ทั้งหมด
 */
const AVAILABLE_SYMBOLS = [
  'AAPL', 'MSFT', 'GOOG', 'AMZN', 'TSLA',
  'META', 'NVDA', 'AMD', 'NFLX', 'DIS',
  'INTC', 'CSCO', 'ORCL', 'IBM', 'CRM',
  'ADBE', 'PYPL', 'UBER', 'SQ', 'SHOP',
];

/**
 * ราคาเริ่มต้น (base prices)
 */
const BASE_PRICES: Record<string, number> = {
  AAPL: 150.0,
  MSFT: 300.0,
  GOOG: 2800.0,
  AMZN: 3300.0,
  TSLA: 800.0,
  META: 350.0,
  NVDA: 500.0,
  AMD: 120.0,
  NFLX: 450.0,
  DIS: 180.0,
  INTC: 50.0,
  CSCO: 55.0,
  ORCL: 85.0,
  IBM: 140.0,
  CRM: 220.0,
  ADBE: 600.0,
  PYPL: 110.0,
  UBER: 45.0,
  SQ: 200.0,
  SHOP: 1200.0,
};

// Initialize quotes
AVAILABLE_SYMBOLS.forEach(symbol => {
  quotes.set(symbol, {
    symbol,
    price: BASE_PRICES[symbol] || 100,
    ts: new Date().toISOString(),
  });
});

// ===== WebSocket Server Setup =====

/**
 * Client subscription tracker
 * Map<WebSocket, Set<symbols>>
 */
const subscriptions = new Map<WebSocket, Set<string>>();

/**
 * Heartbeat tracker
 * Map<WebSocket, { isAlive: boolean, lastPing: number }>
 */
const heartbeats = new Map<WebSocket, { isAlive: boolean; lastPing: number }>();

const MAX_CLIENTS = parseInt(process.env.WS_MAX_CLIENTS || '1000');
const HEARTBEAT_INTERVAL = parseInt(process.env.WS_HEARTBEAT_INTERVAL || '15000'); // 15s

/**
 * Setup WebSocket server และ handlers
 */
export function setupWebSocketServer(wss: WebSocketServer) {
  console.info('🔌 Setting up WebSocket server...');
  
  // ===== Connection Handler =====
  
  wss.on('connection', (ws: WebSocket, req) => {
    // ตรวจสอบจำนวน clients
    if (wss.clients.size > MAX_CLIENTS) {
      console.warn(`⚠️  Max clients reached (${MAX_CLIENTS}), rejecting connection`);
      ws.close(1008, 'Max clients reached');
      return;
    }
    
    const clientIp = req.socket.remoteAddress;
    console.info(`✅ Client connected: ${clientIp} (Total: ${wss.clients.size})`);
    
    // Initialize subscription และ heartbeat
    subscriptions.set(ws, new Set());
    heartbeats.set(ws, { isAlive: true, lastPing: Date.now() });
    
    // ===== Message Handler =====
    
    ws.on('message', (data: Buffer) => {
      try {
        const message: WSMessage = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'subscribe':
            handleSubscribe(ws, message.symbols || []);
            break;
          
          case 'unsubscribe':
            handleUnsubscribe(ws, message.symbols || []);
            break;
          
          case 'pong':
            // Client ตอบกลับ ping
            const hb = heartbeats.get(ws);
            if (hb) {
              hb.isAlive = true;
            }
            break;
          
          default:
            console.warn(`⚠️  Unknown message type: ${message.type}`);
        }
      } catch (error) {
        console.error('❌ Error parsing message:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format',
        }));
      }
    });
    
    // ===== Close Handler =====
    
    ws.on('close', () => {
      console.info(`👋 Client disconnected: ${clientIp} (Total: ${wss.clients.size})`);
      subscriptions.delete(ws);
      heartbeats.delete(ws);
    });
    
    // ===== Error Handler =====
    
    ws.on('error', (error) => {
      console.error('❌ WebSocket error:', error);
    });
    
    // ส่ง welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to quote stream',
      availableSymbols: AVAILABLE_SYMBOLS,
    }));
  });
  
  // ===== Heartbeat (Ping/Pong) =====
  
  /**
   * ส่ง ping ทุก 15s เพื่อตรวจสอบ connection
   * ถ้า client ไม่ตอบ pong → terminate connection
   */
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      const hb = heartbeats.get(ws);
      
      if (!hb) return;
      
      // ถ้าไม่ได้ตอบ pong จากรอบก่อน → terminate
      if (!hb.isAlive) {
        console.warn('⚠️  Client not responding, terminating...');
        ws.terminate();
        return;
      }
      
      // รีเซ็ต flag และส่ง ping
      hb.isAlive = false;
      hb.lastPing = Date.now();
      
      ws.send(JSON.stringify({
        type: 'ping',
        ts: new Date().toISOString(),
      }));
    });
  }, HEARTBEAT_INTERVAL);
  
  // ===== Quote Publisher =====
  
  /**
   * สร้าง random quote updates และส่งให้ subscribers
   * อัพเดตทุก 50ms → 20 updates/second per symbol
   */
  const publishInterval = setInterval(() => {
    AVAILABLE_SYMBOLS.forEach(symbol => {
      // สุ่มราคาใหม่ (+/- 0.1% ถึง 1%)
      const currentQuote = quotes.get(symbol)!;
      const changePercent = (Math.random() - 0.5) * 0.02; // -1% to +1%
      const newPrice = currentQuote.price * (1 + changePercent);
      
      const newQuote: Quote = {
        symbol,
        price: Math.round(newPrice * 100) / 100, // 2 decimal places
        ts: new Date().toISOString(),
        change: newPrice - currentQuote.price,
      };
      
      quotes.set(symbol, newQuote);
      
      // ส่งให้ subscribers ที่ subscribe symbol นี้
      broadcastQuote(wss, newQuote);
    });
  }, 50); // 50ms = 20 updates/sec
  
  // ===== Cleanup on Server Close =====
  
  wss.on('close', () => {
    clearInterval(heartbeatInterval);
    clearInterval(publishInterval);
    console.info('🛑 WebSocket server closed');
  });
  
  console.info('✅ WebSocket server ready');
}

// ===== Helper Functions =====

/**
 * จัดการ subscribe request
 */
function handleSubscribe(ws: WebSocket, symbols: string[]) {
  const clientSubs = subscriptions.get(ws);
  if (!clientSubs) return;
  
  // Validate symbols
  const validSymbols = symbols.filter(s => AVAILABLE_SYMBOLS.includes(s));
  
  if (validSymbols.length === 0) {
    ws.send(JSON.stringify({
      type: 'error',
      message: 'No valid symbols provided',
      availableSymbols: AVAILABLE_SYMBOLS,
    }));
    return;
  }
  
  // เพิ่ม subscriptions
  validSymbols.forEach(symbol => clientSubs.add(symbol));
  
  console.info(`📊 Client subscribed to: ${validSymbols.join(', ')}`);
  
  // ส่ง confirmation
  ws.send(JSON.stringify({
    type: 'subscribed',
    symbols: validSymbols,
  }));
  
  // ส่ง snapshot ของ quotes ปัจจุบัน
  validSymbols.forEach(symbol => {
    const quote = quotes.get(symbol);
    if (quote) {
      ws.send(JSON.stringify({
        type: 'quote',
        quote,
      }));
    }
  });
}

/**
 * จัดการ unsubscribe request
 */
function handleUnsubscribe(ws: WebSocket, symbols: string[]) {
  const clientSubs = subscriptions.get(ws);
  if (!clientSubs) return;
  
  symbols.forEach(symbol => clientSubs.delete(symbol));
  
  console.info(`📊 Client unsubscribed from: ${symbols.join(', ')}`);
  
  ws.send(JSON.stringify({
    type: 'unsubscribed',
    symbols,
  }));
}

/**
 * Broadcast quote ให้ทุก client ที่ subscribe symbol นั้น
 */
function broadcastQuote(wss: WebSocketServer, quote: Quote) {
  wss.clients.forEach(ws => {
    if (ws.readyState !== WebSocket.OPEN) return;
    
    const clientSubs = subscriptions.get(ws);
    if (!clientSubs) return;
    
    // ถ้า client subscribe symbol นี้ → ส่ง
    if (clientSubs.has(quote.symbol)) {
      ws.send(JSON.stringify({
        type: 'quote',
        quote,
      }));
    }
  });
}

// ===== REST API Endpoints =====

/**
 * GET /api/quotes/snapshot?symbols=AAPL,MSFT,GOOG
 * 
 * ดึง quote ล่าสุดของ symbols ที่ระบุ
 */
router.get('/quotes/snapshot', asyncHandler(async (req: Request, res: Response) => {
  const symbolsParam = req.query.symbols as string;
  
  if (!symbolsParam) {
    // ถ้าไม่ระบุ symbols → return ทั้งหมด
    res.json({
      quotes: Array.from(quotes.values()),
      count: quotes.size,
    });
    return;
  }
  
  const requestedSymbols = symbolsParam.split(',').map(s => s.trim().toUpperCase());
  const results = requestedSymbols
    .filter(symbol => quotes.has(symbol))
    .map(symbol => quotes.get(symbol)!);
  
  res.json({
    quotes: results,
    count: results.length,
  });
}));

/**
 * GET /api/quotes/available
 * 
 * ดึงรายชื่อ symbols ทั้งหมดที่มี
 */
router.get('/quotes/available', asyncHandler(async (_req: Request, res: Response) => {
  res.json({
    symbols: AVAILABLE_SYMBOLS,
    count: AVAILABLE_SYMBOLS.length,
  });
}));

export { router as challenge3Router };

