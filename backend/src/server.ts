/**
 * Backend Server - Main Entry Point
 * 
 * สร้างด้วย: Express + TypeScript + WebSocket
 * 
 * โครงสร้าง:
 * - Express app สำหรับ REST API
 * - WebSocket server สำหรับ real-time updates
 * - Middleware: CORS, compression, rate limiting, error handling
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Import routes
import { challenge1Router } from './challenges/challenge1.js';
import { challenge2Router } from './challenges/challenge2.js';
import { setupWebSocketServer, challenge3Router } from './challenges/challenge3.js';

// Import middleware
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/logger.js';
import { rateLimiter } from './middleware/rateLimiter.js';

// โหลด environment variables
dotenv.config();

const PORT = process.env.PORT || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// ===== สร้าง Express App =====

const app = express();

// ===== Middleware Stack =====
// หมายเหตุ: ลำดับของ middleware สำคัญมาก!

// 1. Security headers (helmet)
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// 2. CORS - อนุญาตให้ frontend เรียก API
app.use(cors({
  origin: CORS_ORIGIN,
  credentials: true,
}));

// 3. Compression - บีบอัด response เพื่อลดขนาด
app.use(compression());

// 4. Body parser - แปลง JSON body
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 5. Request logger - log ทุก request
app.use(requestLogger);

// ===== Health Check =====

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ===== API Routes =====

// Challenge 1: Data Processing
app.use('/api', rateLimiter, challenge1Router);
app.use('/dev', challenge1Router); // Seeding endpoint (no rate limit)

// Challenge 2: Tree Hierarchy
app.use('/api', rateLimiter, challenge2Router);
app.use('/dev', challenge2Router); // Seeding endpoint

// Challenge 3: Real-time Dashboard
app.use('/api', rateLimiter, challenge3Router);

// ===== Error Handling =====
// จัดการ 404 และ errors ทั้งหมด
app.use(errorHandler);

// ===== สร้าง HTTP Server + WebSocket =====

const server = createServer(app);

// WebSocket Server สำหรับ Challenge 3
const wss = new WebSocketServer({
  server,
  path: '/ws/quotes',
});

// Setup WebSocket handlers
setupWebSocketServer(wss);

// ===== Start Server =====

server.listen(PORT, () => {
  console.info('╔════════════════════════════════════════════════════════╗');
  console.info('║  🚀 Backend Server Started Successfully!              ║');
  console.info('╠════════════════════════════════════════════════════════╣');
  console.info(`║  📍 HTTP:       http://localhost:${PORT}                 ║`);
  console.info(`║  🔌 WebSocket:  ws://localhost:${PORT}/ws/quotes        ║`);
  console.info(`║  🌍 CORS:       ${CORS_ORIGIN.padEnd(36)}║`);
  console.info(`║  🔧 Node:       ${process.version.padEnd(36)}║`);
  console.info(`║  📦 Env:        ${process.env.NODE_ENV || 'development'.padEnd(36)}║`);
  console.info('╚════════════════════════════════════════════════════════╝');
  console.info('');
  console.info('💡 Available Endpoints:');
  console.info('   GET  /health - Health check');
  console.info('   POST /dev/seed - Seed data (Challenge 1 & 2)');
  console.info('   GET  /api/users - Get users with pagination');
  console.info('   GET  /api/nodes/root - Get tree root nodes');
  console.info('   GET  /api/quotes/snapshot - Get quote snapshot');
  console.info('   WS   /ws/quotes - Real-time quotes');
  console.info('');
});

// ===== Graceful Shutdown =====

/**
 * จัดการ shutdown อย่างสง่างาม
 * - ปิด HTTP server
 * - ปิด WebSocket connections
 * - ทำความสะอาด resources
 */
const gracefulShutdown = (signal: string) => {
  console.info(`\n⚠️  Received ${signal}, shutting down gracefully...`);
  
  server.close(() => {
    console.info('✅ HTTP server closed');
    
    // ปิด WebSocket connections
    wss.clients.forEach((client) => {
      client.close();
    });
    
    console.info('✅ WebSocket connections closed');
    console.info('👋 Goodbye!');
    process.exit(0);
  });
  
  // Force shutdown หลัง 10 วินาที
  setTimeout(() => {
    console.error('❌ Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

// รับสัญญาณ shutdown
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// จัดการ unhandled errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

export { app, server, wss };

