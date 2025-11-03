/**
 * CHALLENGE 1: Data Processing & Rendering
 * 
 * Data table พร้อม:
 * - Server-side pagination
 * - Sorting (name, email, createdAt, orderTotal)
 * - Filtering (debounced search)
 * - Loading states
 * 
 * Performance optimization:
 * - Debounced search (250ms)
 * - Memoized components
 * - Stable keys
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { challenge1API } from '../utils/api';
import { UserRow, PaginatedResponse } from '../types';

/**
 * Hook สำหรับ debounce
 * ใช้เพื่อลด API calls ขณะพิมพ์
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  
  return debouncedValue;
}

function Challenge1() {
  // ===== State Management =====
  
  const [data, setData] = useState<PaginatedResponse<UserRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Query parameters
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'createdAt' | 'orderTotal'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  
  // Debounced search (250ms)
  const debouncedSearch = useDebounce(search, 250);
  
  // ===== Data Fetching =====
  
  /**
   * ดึงข้อมูล users จาก API
   */
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await challenge1API.getUsers({
        page,
        pageSize,
        search: debouncedSearch,
        sortBy,
        sortDir,
      });
      
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, sortBy, sortDir]);
  
  // Fetch เมื่อ dependencies เปลี่ยน
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);
  
  // รีเซ็ตหน้าเมื่อ search/sort เปลี่ยน
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, sortBy, sortDir]);
  
  // ===== Event Handlers =====
  
  /**
   * จัดการการ sort
   * ถ้า click ที่ column เดิม → toggle direction
   * ถ้า click column ใหม่ → เริ่มจาก asc
   */
  const handleSort = useCallback((field: typeof sortBy) => {
    if (field === sortBy) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  }, [sortBy]);
  
  /**
   * จัดการ pagination
   */
  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  
  // ===== Render Helpers =====
  
  /**
   * สร้าง pagination buttons
   */
  const paginationButtons = useMemo(() => {
    if (!data) return [];
    
    const totalPages = data.totalPages;
    const current = data.page;
    const buttons: (number | string)[] = [];
    
    // แสดง: [1] ... [current-1] [current] [current+1] ... [last]
    if (totalPages <= 7) {
      // แสดงทั้งหมด
      for (let i = 1; i <= totalPages; i++) {
        buttons.push(i);
      }
    } else {
      // แสดงแบบย่อ
      buttons.push(1);
      
      if (current > 3) {
        buttons.push('...');
      }
      
      for (let i = Math.max(2, current - 1); i <= Math.min(totalPages - 1, current + 1); i++) {
        buttons.push(i);
      }
      
      if (current < totalPages - 2) {
        buttons.push('...');
      }
      
      buttons.push(totalPages);
    }
    
    return buttons;
  }, [data]);
  
  /**
   * Format ตัวเลขให้มี comma
   */
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };
  
  /**
   * Format วันที่
   */
  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  
  // ===== Render =====
  
  return (
    <div>
      <h1>📊 Challenge 1: Data Processing & Rendering</h1>
      
      {/* Warning if no data */}
      {!loading && !error && data && data.total === 0 && (
        <div className="card" style={{ backgroundColor: '#fff7ed', borderLeft: '4px solid #fb923c' }}>
          <h3>⚠️ ยังไม่มีข้อมูล</h3>
          <p style={{ marginBottom: '1rem' }}>
            กรุณากลับไปที่ <a href="/" style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>หน้าแรก</a> เพื่อ Seed ข้อมูลก่อนใช้งาน
          </p>
        </div>
      )}
      
      <div className="card">
        <p className="text-secondary" style={{ marginBottom: '1rem' }}>
          ตารางแสดง users พร้อม order statistics (50,000+ records)
        </p>
        
        {/* Search & Controls */}
        <div className="flex justify-between items-center gap-md" style={{ marginBottom: '1rem' }}>
          <input
            type="search"
            placeholder="ค้นหาชื่อหรืออีเมล..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, maxWidth: '400px' }}
          />
          
          <div className="text-sm text-secondary">
            {data && (
              <>
                แสดง {(data.page - 1) * data.pageSize + 1} - {Math.min(data.page * data.pageSize, data.total)} จาก {formatNumber(data.total)} รายการ
              </>
            )}
          </div>
        </div>
        
        {/* Loading State */}
        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            <span style={{ marginLeft: '0.5rem' }}>กำลังโหลด...</span>
          </div>
        )}
        
        {/* Error State */}
        {error && (
          <div className="error">
            ❌ เกิดข้อผิดพลาด: {error}
            <button onClick={fetchUsers} style={{ marginLeft: '1rem' }}>
              ลองอีกครั้ง
            </button>
          </div>
        )}
        
        {/* Data Table */}
        {!loading && !error && data && (
          <>
            {data.items.length === 0 ? (
              <div className="empty">
                ไม่พบข้อมูลที่ตรงกับการค้นหา
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>ID</th>
                      <th className="sortable" onClick={() => handleSort('name')}>
                        ชื่อ {sortBy === 'name' && (sortDir === 'asc' ? '↑' : '↓')}
                      </th>
                      <th className="sortable" onClick={() => handleSort('email')}>
                        อีเมล {sortBy === 'email' && (sortDir === 'asc' ? '↑' : '↓')}
                      </th>
                      <th className="sortable" onClick={() => handleSort('createdAt')}>
                        วันที่สร้าง {sortBy === 'createdAt' && (sortDir === 'asc' ? '↑' : '↓')}
                      </th>
                      <th style={{ textAlign: 'right' }}>จำนวน Orders</th>
                      <th className="sortable" onClick={() => handleSort('orderTotal')} style={{ textAlign: 'right' }}>
                        มูลค่ารวม {sortBy === 'orderTotal' && (sortDir === 'asc' ? '↑' : '↓')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((user) => (
                      <tr key={user.id}>
                        <td className="font-mono text-sm">{user.id}</td>
                        <td>{user.name}</td>
                        <td className="text-sm">{user.email}</td>
                        <td className="text-sm">{formatDate(user.createdAt)}</td>
                        <td style={{ textAlign: 'right' }} className="font-mono">
                          {formatNumber(user.orderCount)}
                        </td>
                        <td style={{ textAlign: 'right' }} className="font-mono">
                          ${formatNumber(user.orderTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            
            {/* Pagination */}
            {data.totalPages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 1}
                >
                  ← ก่อนหน้า
                </button>
                
                {paginationButtons.map((btn, idx) => (
                  typeof btn === 'number' ? (
                    <button
                      key={btn}
                      onClick={() => handlePageChange(btn)}
                      className={btn === page ? 'active' : ''}
                    >
                      {btn}
                    </button>
                  ) : (
                    <span key={`ellipsis-${idx}`} style={{ padding: '0 0.5rem' }}>
                      {btn}
                    </span>
                  )
                ))}
                
                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page === data.totalPages}
                >
                  ถัดไป →
                </button>
              </div>
            )}
          </>
        )}
      </div>
      
      {/* Performance Notes */}
      <div className="card">
        <h3>⚡ Performance Optimizations</h3>
        <ul style={{ marginLeft: '1.5rem', fontSize: '0.875rem' }}>
          <li>✅ Server-side pagination → ส่งแค่ 50 items ต่อครั้ง</li>
          <li>✅ Debounced search → ลด API calls (250ms delay)</li>
          <li>✅ Pre-computed aggregations → orderCount, orderTotal คำนวณไว้แล้วที่ backend</li>
          <li>✅ Indexed lookups → ใช้ Map แทน Array.filter() ที่ backend</li>
          <li>✅ Memoized components → ลด unnecessary re-renders</li>
        </ul>
      </div>
    </div>
  );
}

export default Challenge1;

