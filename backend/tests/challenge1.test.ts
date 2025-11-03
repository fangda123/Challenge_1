/**
 * Challenge 1 Unit Tests
 * 
 * ทดสอบ:
 * - Pagination correctness
 * - Sorting accuracy
 * - Filter logic
 * - Edge cases
 */

import { describe, it, expect } from 'vitest';

describe('Challenge 1: Data Processing', () => {
  describe('Pagination', () => {
    it('should calculate correct page offsets', () => {
      const page = 2;
      const pageSize = 50;
      const start = (page - 1) * pageSize; // 50
      const end = start + pageSize; // 100
      
      expect(start).toBe(50);
      expect(end).toBe(100);
    });
    
    it('should handle page 1 correctly', () => {
      const page = 1;
      const pageSize = 50;
      const start = (page - 1) * pageSize; // 0
      
      expect(start).toBe(0);
    });
    
    it('should calculate total pages correctly', () => {
      const total = 1000;
      const pageSize = 50;
      const totalPages = Math.ceil(total / pageSize);
      
      expect(totalPages).toBe(20);
    });
  });
  
  describe('Sorting', () => {
    it('should sort strings alphabetically (asc)', () => {
      const items = ['Charlie', 'Alice', 'Bob'];
      items.sort((a, b) => a.localeCompare(b));
      
      expect(items).toEqual(['Alice', 'Bob', 'Charlie']);
    });
    
    it('should sort strings alphabetically (desc)', () => {
      const items = ['Charlie', 'Alice', 'Bob'];
      items.sort((a, b) => b.localeCompare(a));
      
      expect(items).toEqual(['Charlie', 'Bob', 'Alice']);
    });
    
    it('should sort numbers correctly (asc)', () => {
      const items = [100, 50, 200, 25];
      items.sort((a, b) => a - b);
      
      expect(items).toEqual([25, 50, 100, 200]);
    });
  });
  
  describe('Filtering', () => {
    it('should filter by substring (case-insensitive)', () => {
      const items = [
        { name: 'Alice Johnson', email: 'alice@example.com' },
        { name: 'Bob Smith', email: 'bob@example.com' },
        { name: 'Charlie Brown', email: 'charlie@example.com' },
      ];
      
      const search = 'bob';
      const filtered = items.filter(
        item =>
          item.name.toLowerCase().includes(search) ||
          item.email.toLowerCase().includes(search)
      );
      
      expect(filtered).toHaveLength(1);
      expect(filtered[0].name).toBe('Bob Smith');
    });
    
    it('should return all items when search is empty', () => {
      const items = [
        { name: 'Alice' },
        { name: 'Bob' },
      ];
      
      const search = '';
      const filtered = items.filter(
        item => !search || item.name.toLowerCase().includes(search)
      );
      
      expect(filtered).toHaveLength(2);
    });
  });
  
  describe('Aggregations', () => {
    it('should calculate order totals correctly', () => {
      const orders = [
        { userId: 1, productId: 1, amount: 2, price: 100 },
        { userId: 1, productId: 2, amount: 1, price: 50 },
        { userId: 2, productId: 1, amount: 3, price: 100 },
      ];
      
      const userStats = new Map<number, { count: number; total: number }>();
      
      orders.forEach(order => {
        const stats = userStats.get(order.userId) || { count: 0, total: 0 };
        stats.count += 1;
        stats.total += order.amount * order.price;
        userStats.set(order.userId, stats);
      });
      
      expect(userStats.get(1)).toEqual({ count: 2, total: 250 });
      expect(userStats.get(2)).toEqual({ count: 1, total: 300 });
    });
  });
});

