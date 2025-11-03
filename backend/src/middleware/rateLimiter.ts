/**
 * Rate Limiter Middleware
 * 
 * ป้องกัน abuse โดยจำกัดจำนวน requests ต่อ IP
 * - Default: 100 requests / 15 minutes
 * - ใช้ in-memory store (Map)
 * 
 * หมายเหตุ: ใน production ควรใช้ Redis แทน
 */

import { Request, Response, NextFunction } from 'express';

// เก็บ request count ของแต่ละ IP
const requestCounts = new Map<string, { count: number; resetTime: number }>();

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'); // 15 minutes
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100');

/**
 * ทำความสะอาด expired entries ทุก 1 นาที
 */
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of requestCounts.entries()) {
    if (now > data.resetTime) {
      requestCounts.delete(ip);
    }
  }
}, 60000);

export const rateLimiter = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // ดึง IP address (รองรับ proxy)
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  
  // ดึงข้อมูล rate limit ของ IP นี้
  let rateLimitData = requestCounts.get(ip);
  
  if (!rateLimitData) {
    // สร้างใหม่สำหรับ IP นี้
    rateLimitData = {
      count: 0,
      resetTime: now + WINDOW_MS,
    };
    requestCounts.set(ip, rateLimitData);
  }
  
  // ตรวจสอบว่า window หมดเวลาหรือยัง
  if (now > rateLimitData.resetTime) {
    // รีเซ็ต window ใหม่
    rateLimitData.count = 0;
    rateLimitData.resetTime = now + WINDOW_MS;
  }
  
  // เพิ่ม count
  rateLimitData.count++;
  
  // ตรวจสอบว่าเกิน limit หรือไม่
  if (rateLimitData.count > MAX_REQUESTS) {
    const retryAfter = Math.ceil((rateLimitData.resetTime - now) / 1000);
    
    res.status(429).json({
      error: 'Too Many Requests',
      message: `Rate limit exceeded. Please try again in ${retryAfter} seconds.`,
      statusCode: 429,
      retryAfter,
    });
    return;
  }
  
  // เพิ่ม rate limit headers
  res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
  res.setHeader('X-RateLimit-Remaining', MAX_REQUESTS - rateLimitData.count);
  res.setHeader('X-RateLimit-Reset', Math.ceil(rateLimitData.resetTime / 1000));
  
  next();
};

