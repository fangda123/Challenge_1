/**
 * Request Logger Middleware
 * 
 * Log ทุก HTTP request พร้อม:
 * - Method, URL
 * - Response time
 * - Status code
 * - Response size
 */

import { Request, Response, NextFunction } from 'express';

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const startTime = Date.now();
  
  // เก็บ original end function
  const originalEnd = res.end;
  
  // Override res.end เพื่อ log เมื่อ response เสร็จ
  res.end = function (chunk?: unknown, encoding?: unknown, ...args: unknown[]) {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    
    // สีสำหรับ status code (terminal colors)
    let statusColor = '\x1b[32m'; // Green
    if (statusCode >= 400 && statusCode < 500) {
      statusColor = '\x1b[33m'; // Yellow
    } else if (statusCode >= 500) {
      statusColor = '\x1b[31m'; // Red
    }
    
    // สีสำหรับ method
    const methodColor = '\x1b[36m'; // Cyan
    const resetColor = '\x1b[0m';
    
    console.info(
      `${methodColor}${req.method}${resetColor} ` +
      `${req.url} ` +
      `${statusColor}${statusCode}${resetColor} ` +
      `${duration}ms`
    );
    
    // เรียก original end
    return originalEnd.call(
      this,
      chunk as never,
      encoding as never,
      ...(args as never[])
    ) as unknown as Response;
  };
  
  next();
};

