/**
 * Home Page
 * 
 * แสดงคำอธิบายและลิงก์ไปยัง 3 challenges
 * เพิ่ม Seed UI สำหรับ seed ข้อมูลผ่านหน้าเว็บ
 */

import { Link } from 'react-router-dom';
import { useState } from 'react';

function Home() {
  const [seedLoading, setSeedLoading] = useState<string | null>(null);
  const [seedStatus, setSeedStatus] = useState<{type: 'success' | 'error', message: string} | null>(null);

  /**
   * Seed Challenge 1 Data
   */
  const handleSeedChallenge1 = async () => {
    setSeedLoading('challenge1');
    setSeedStatus(null);
    
    try {
      const response = await fetch(
        'http://localhost:3001/dev/seed-users?users=50000&orders=500000&products=10000',
        { method: 'POST' }
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      setSeedStatus({
        type: 'success',
        message: `✅ ${data.message} (ใช้เวลา ~${Math.round(performance.now() / 1000)}s)`
      });
    } catch (error) {
      setSeedStatus({
        type: 'error',
        message: `❌ เกิดข้อผิดพลาด: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setSeedLoading(null);
    }
  };

  /**
   * Seed Challenge 2 Tree Data
   */
  const handleSeedChallenge2 = async () => {
    setSeedLoading('challenge2');
    setSeedStatus(null);
    
    try {
      const response = await fetch(
        'http://localhost:3001/dev/seed-tree?breadth=5&depth=4',
        { method: 'POST' }
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      setSeedStatus({
        type: 'success',
        message: `✅ ${data.message}`
      });
    } catch (error) {
      setSeedStatus({
        type: 'error',
        message: `❌ เกิดข้อผิดพลาด: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setSeedLoading(null);
    }
  };

  /**
   * Seed All Challenges
   */
  const handleSeedAll = async () => {
    setSeedLoading('all');
    setSeedStatus(null);
    
    try {
      // Seed Challenge 1
      const res1 = await fetch(
        'http://localhost:3001/dev/seed-users?users=50000&orders=500000&products=10000',
        { method: 'POST' }
      );
      if (!res1.ok) throw new Error('Challenge 1 seed failed');
      
      // Seed Challenge 2
      const res2 = await fetch(
        'http://localhost:3001/dev/seed-tree?breadth=5&depth=4',
        { method: 'POST' }
      );
      if (!res2.ok) throw new Error('Challenge 2 seed failed');
      
      setSeedStatus({
        type: 'success',
        message: '✅ Seed ข้อมูลทั้งหมดสำเร็จ! พร้อมใช้งาน Challenge 1 และ 2'
      });
    } catch (error) {
      setSeedStatus({
        type: 'error',
        message: `❌ เกิดข้อผิดพลาด: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setSeedLoading(null);
    }
  };

  return (
    <div>
      <h1>🚀 Full-Stack Interview Challenges</h1>

      {/* Seed Data Section */}
      <div className="card" style={{ backgroundColor: '#f0f9ff', borderLeft: '4px solid var(--color-primary)' }}>
        <h3>🌱 Seed ข้อมูลทดสอบ</h3>
        <p className="text-secondary" style={{ marginBottom: '1rem' }}>
          ก่อนเริ่มใช้งาน Challenge 1 และ 2 ต้อง seed ข้อมูลก่อน (Challenge 3 ใช้งานได้ทันที)
        </p>
        
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <button
            onClick={handleSeedAll}
            disabled={seedLoading !== null}
            style={{ backgroundColor: 'var(--color-success)' }}
          >
            {seedLoading === 'all' ? '⏳ กำลัง Seed ทั้งหมด...' : '🚀 Seed ทั้งหมด (แนะนำ)'}
          </button>
          
          <button
            onClick={handleSeedChallenge1}
            disabled={seedLoading !== null}
            className="secondary"
          >
            {seedLoading === 'challenge1' ? '⏳ Seeding...' : '📊 Seed Challenge 1 (50k users)'}
          </button>
          
          <button
            onClick={handleSeedChallenge2}
            disabled={seedLoading !== null}
            className="secondary"
          >
            {seedLoading === 'challenge2' ? '⏳ Seeding...' : '🌲 Seed Challenge 2 (Tree)'}
          </button>
        </div>
        
        {/* Status Messages */}
        {seedStatus && (
          <div
            style={{
              padding: '0.75rem',
              borderRadius: '0.5rem',
              backgroundColor: seedStatus.type === 'success' ? '#dcfce7' : '#fee2e2',
              border: `1px solid ${seedStatus.type === 'success' ? '#86efac' : '#fecaca'}`,
              color: seedStatus.type === 'success' ? '#166534' : '#991b1b',
              fontSize: '0.875rem'
            }}
          >
            {seedStatus.message}
          </div>
        )}
        
        <div className="text-sm text-secondary" style={{ marginTop: '0.5rem' }}>
          💡 <strong>หมายเหตุ:</strong> Seed ทั้งหมดใช้เวลา ~10-15 วินาที
        </div>
      </div>
      
      <div className="card">
        <p style={{ marginBottom: '1rem', color: 'var(--color-text-secondary)' }}>
          โปรเจคนี้ประกอบด้วย 3 challenges หลัก แต่ละ challenge แสดงให้เห็นถึง skills ที่แตกต่างกัน
        </p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Challenge 1 */}
          <div className="card">
            <h3>📊 Challenge 1: Data Processing & Rendering</h3>
            <p className="text-secondary" style={{ marginBottom: '1rem' }}>
              Data table พร้อม server-side pagination, sorting, filtering สำหรับข้อมูล 50,000+ records
            </p>
            <div className="text-sm" style={{ marginBottom: '1rem' }}>
              <strong>Features:</strong>
              <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                <li>✅ Server-side pagination (50 items/page)</li>
                <li>✅ Sorting (name, email, createdAt, orderTotal)</li>
                <li>✅ Filtering (debounced search 250ms)</li>
                <li>✅ Aggregated columns (orderCount, orderTotal)</li>
                <li>✅ Response time &lt; 500ms</li>
              </ul>
            </div>
            <Link to="/challenge1">
              <button>เริ่มทดสอบ Challenge 1 →</button>
            </Link>
          </div>
          
          {/* Challenge 2 */}
          <div className="card">
            <h3>🌲 Challenge 2: Tree & Hierarchy Rendering</h3>
            <p className="text-secondary" style={{ marginBottom: '1rem' }}>
              Tree explorer พร้อม lazy loading, search และ auto-expand ancestors
            </p>
            <div className="text-sm" style={{ marginBottom: '1rem' }}>
              <strong>Features:</strong>
              <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                <li>✅ Lazy load children (fetch เมื่อ expand)</li>
                <li>✅ Search พร้อม highlight</li>
                <li>✅ Auto-expand ancestors ของ search results</li>
                <li>✅ Breadcrumb path display</li>
                <li>✅ Cache loaded nodes (ไม่ fetch ซ้ำ)</li>
              </ul>
            </div>
            <Link to="/challenge2">
              <button>เริ่มทดสอบ Challenge 2 →</button>
            </Link>
          </div>
          
          {/* Challenge 3 */}
          <div className="card">
            <h3>📈 Challenge 3: Real-time Dashboard</h3>
            <p className="text-secondary" style={{ marginBottom: '1rem' }}>
              Live stock quotes dashboard พร้อม WebSocket และ chart visualization
            </p>
            <div className="text-sm" style={{ marginBottom: '1rem' }}>
              <strong>Features:</strong>
              <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                <li>✅ WebSocket connection (10-50 updates/sec)</li>
                <li>✅ Batched UI updates (requestAnimationFrame)</li>
                <li>✅ Live chart visualization</li>
                <li>✅ Reconnection strategy (exponential backoff)</li>
                <li>✅ Heartbeat ping/pong</li>
              </ul>
            </div>
            <Link to="/challenge3">
              <button>เริ่มทดสอบ Challenge 3 →</button>
            </Link>
          </div>
        </div>
      </div>
      
      <div className="card" style={{ marginTop: '2rem' }}>
        <h3>📚 เอกสารเพิ่มเติม</h3>
        <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
          <li>
            <a href="http://localhost:3001/health" target="_blank" rel="noopener noreferrer">
              Backend Health Check
            </a>
          </li>
          <li>API Documentation: ดูใน README.md</li>
          <li>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer">
              Source Code (GitHub)
            </a>
          </li>
        </ul>
      </div>
    </div>
  );
}

export default Home;

