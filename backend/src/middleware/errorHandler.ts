/**
 * Error Handler Middleware
 * 
 * จัดการ errors ทั้งหมดในแอป:
 * - Validation errors (400)
 * - Not found (404)
 * - Server errors (500)
 * 
 * ส่ง response ในรูปแบบ JSON ที่สม่ำเสมอ
 */

import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from '../types/index.js';

/**
 * Custom Error Class พร้อม statusCode
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error Handler Middleware
 * ต้องวางเป็น middleware สุดท้าย (หลัง routes ทั้งหมด)
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) => {
  // Default status code = 500 (Internal Server Error)
  const statusCode = (err as AppError).statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  // Log error (ยกเว้น 404)
  if (statusCode === 500) {
    console.error('❌ Error:', {
      method: req.method,
      url: req.url,
      error: message,
      stack: err.stack,
    });
  }
  
  // สร้าง error response
  const errorResponse: ErrorResponse = {
    error: err.name || 'Error',
    message,
    statusCode,
  };
  
  // เพิ่ม details ถ้ามี (เช่น validation errors)
  if ((err as AppError).details) {
    errorResponse.details = (err as AppError).details;
  }
  
  // เพิ่ม stack trace ใน development mode
  if (process.env.NODE_ENV === 'development') {
    errorResponse.details = {
      ...errorResponse.details,
      stack: err.stack,
    };
  }
  
  res.status(statusCode).json(errorResponse);
};

/**
 * Not Found Handler
 * จัดการ routes ที่ไม่มีอยู่
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  next(new AppError(404, `Route ${req.method} ${req.url} not found`));
};

/**
 * Async Handler Wrapper
 * ช่วยจัดการ async errors โดยอัตโนมัติ
 * 
 * ใช้งาน:
 * app.get('/api/users', asyncHandler(async (req, res) => {
 *   const users = await getUsers();
 *   res.json(users);
 * }));
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

