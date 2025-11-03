/**
 * CHALLENGE 3: Real-time Dashboard
 * 
 * Real-time stock quotes dashboard พร้อม:
 * - WebSocket connection
 * - Batched UI updates (requestAnimationFrame)
 * - Memoized components
 * - Live chart visualization
 * - Reconnection strategy (exponential backoff)
 * 
 * Performance optimization:
 * - Batch updates ด้วย requestAnimationFrame → max 60fps
 * - useRef สำหรับ pending updates → ไม่ trigger re-render
 * - Memoized components → render เฉพาะที่เปลี่ยน
 */

import { useState, useEffect, useRef, useMemo, memo } from 'react';
import { challenge3API } from '../utils/api';
import { Quote, WSMessage } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';

// ===== QuoteRow Component (Memoized) =====

interface QuoteRowProps {
  quote: Quote;
}

/**
 * Component แสดง quote row เดียว
 * ใช้ memo เพื่อป้องกัน unnecessary re-renders
 */
const QuoteRow = memo(({ quote }: QuoteRowProps) => {
  const changeColor = quote.change && quote.change > 0
    ? 'var(--color-success)'
    : quote.change && quote.change < 0
    ? 'var(--color-error)'
    : 'var(--color-text-secondary)';
  
  return (
    <tr>
      <td className="font-mono" style={{ fontWeight: 600 }}>
        {quote.symbol}
      </td>
      <td className="font-mono" style={{ textAlign: 'right' }}>
        ${quote.price.toFixed(2)}
      </td>
      <td className="font-mono" style={{ textAlign: 'right', color: changeColor }}>
        {quote.change ? (
          <>
            {quote.change > 0 ? '+' : ''}
            {quote.change.toFixed(2)}
          </>
        ) : (
          '-'
        )}
      </td>
      <td className="text-sm text-secondary">
        {new Date(quote.ts).toLocaleTimeString('th-TH')}
      </td>
    </tr>
  );
});

QuoteRow.displayName = 'QuoteRow';

// ===== MiniChart Component =====

interface MiniChartProps {
  data: number[];
  width?: number;
  height?: number;
}

/**
 * Simple line chart ด้วย Canvas
 */
const MiniChart = memo(({ data, width = 200, height = 60 }: MiniChartProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Calculate bounds
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    
    // Draw line
    ctx.strokeStyle = 'rgb(59, 130, 246)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    data.forEach((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    
    ctx.stroke();
  }, [data, width, height]);
  
  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ display: 'block' }}
    />
  );
});

MiniChart.displayName = 'MiniChart';

// ===== Main Challenge Component =====

function Challenge3() {
  // ===== State Management =====
  
  const [quotes, setQuotes] = useState<Map<string, Quote>>(new Map());
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSymbols, setSelectedSymbols] = useState<Set<string>>(new Set(['AAPL', 'MSFT', 'GOOG', 'AMZN', 'TSLA']));
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  
  // WebSocket ref
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  
  // Pending updates (ใช้ ref เพื่อไม่ trigger re-render)
  const pendingUpdatesRef = useRef<Map<string, Quote>>(new Map());
  
  // Chart data (เก็บ 50 data points ล่าสุด)
  const chartDataRef = useRef<Map<string, number[]>>(new Map());
  
  // ===== Load Available Symbols =====
  
  useEffect(() => {
    loadAvailableSymbols();
  }, []);
  
  const loadAvailableSymbols = async () => {
    try {
      const response = await challenge3API.getAvailableSymbols();
      setAvailableSymbols(response.symbols);
    } catch (err) {
      console.error('Failed to load symbols:', err);
    }
  };
  
  // ===== WebSocket Connection =====
  
  useEffect(() => {
    connectWebSocket();
    
    return () => {
      disconnectWebSocket();
    };
  }, []);
  
  const connectWebSocket = () => {
    try {
      const ws = new WebSocket(`${WS_URL}/ws/quotes`);
      wsRef.current = ws;
      
      ws.onopen = () => {
        console.info('✅ WebSocket connected');
        setConnected(true);
        setError(null);
        reconnectAttempts.current = 0;
        
        // Subscribe to selected symbols
        if (selectedSymbols.size > 0) {
          ws.send(JSON.stringify({
            type: 'subscribe',
            symbols: Array.from(selectedSymbols),
          }));
        }
      };
      
      ws.onmessage = (event) => {
        try {
          const message: WSMessage = JSON.parse(event.data);
          
          if (message.type === 'quote' && message.quote) {
            // เก็บ pending update (ไม่ update state ทันที)
            pendingUpdatesRef.current.set(message.quote.symbol, message.quote);
            
            // เพิ่มลง chart data
            const chartData = chartDataRef.current.get(message.quote.symbol) || [];
            chartData.push(message.quote.price);
            if (chartData.length > 50) {
              chartData.shift(); // เก็บแค่ 50 points
            }
            chartDataRef.current.set(message.quote.symbol, chartData);
          } else if (message.type === 'ping') {
            // ตอบ pong
            ws.send(JSON.stringify({ type: 'pong' }));
          } else if (message.type === 'connected') {
            console.info('📡', message.message);
          }
        } catch (err) {
          console.error('Failed to parse message:', err);
        }
      };
      
      ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        setError('WebSocket connection error');
      };
      
      ws.onclose = () => {
        console.warn('⚠️  WebSocket disconnected');
        setConnected(false);
        
        // Reconnect with exponential backoff
        scheduleReconnect();
      };
    } catch (err) {
      console.error('Failed to connect WebSocket:', err);
      setError('Failed to connect to WebSocket');
    }
  };
  
  const disconnectWebSocket = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };
  
  const scheduleReconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    // Exponential backoff: 1s, 2s, 4s, 8s, ... (max 30s)
    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
    reconnectAttempts.current++;
    
    console.info(`⏳ Reconnecting in ${delay / 1000}s...`);
    
    reconnectTimeoutRef.current = setTimeout(() => {
      connectWebSocket();
    }, delay);
  };
  
  // ===== Batched UI Updates (requestAnimationFrame) =====
  
  useEffect(() => {
    let rafId: number;
    
    const flushUpdates = () => {
      // ถ้ามี pending updates → update state
      if (pendingUpdatesRef.current.size > 0) {
        setQuotes(prev => {
          const next = new Map(prev);
          pendingUpdatesRef.current.forEach((quote, symbol) => {
            next.set(symbol, quote);
          });
          return next;
        });
        
        pendingUpdatesRef.current.clear();
      }
      
      // Loop
      rafId = requestAnimationFrame(flushUpdates);
    };
    
    rafId = requestAnimationFrame(flushUpdates);
    
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);
  
  // ===== Subscribe/Unsubscribe =====
  
  const toggleSymbol = (symbol: string) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    
    setSelectedSymbols(prev => {
      const next = new Set(prev);
      
      if (next.has(symbol)) {
        // Unsubscribe
        next.delete(symbol);
        ws.send(JSON.stringify({
          type: 'unsubscribe',
          symbols: [symbol],
        }));
      } else {
        // Subscribe
        next.add(symbol);
        ws.send(JSON.stringify({
          type: 'subscribe',
          symbols: [symbol],
        }));
      }
      
      return next;
    });
  };
  
  // ===== Computed Values =====
  
  const displayedQuotes = useMemo(() => {
    return Array.from(selectedSymbols)
      .map(symbol => quotes.get(symbol))
      .filter((q): q is Quote => q !== undefined)
      .sort((a, b) => a.symbol.localeCompare(b.symbol));
  }, [quotes, selectedSymbols]);
  
  // ===== Render =====
  
  return (
    <div>
      <h1>📈 Challenge 3: Real-time Dashboard</h1>
      
      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom: '1rem' }}>
          <p className="text-secondary">
            Live stock quotes ผ่าน WebSocket (10-50 updates/sec)
          </p>
          
          <div className="flex items-center gap-sm">
            <span
              style={{
                width: '0.5rem',
                height: '0.5rem',
                borderRadius: '50%',
                backgroundColor: connected ? 'var(--color-success)' : 'var(--color-error)',
              }}
            />
            <span className="text-sm">
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
        
        {/* Error */}
        {error && (
          <div className="error" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        
        {/* Symbol Selector */}
        <div style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '0.5rem', fontSize: '0.875rem' }}>
            Select Symbols:
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {availableSymbols.map(symbol => (
              <button
                key={symbol}
                onClick={() => toggleSymbol(symbol)}
                className={selectedSymbols.has(symbol) ? '' : 'secondary'}
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem' }}
              >
                {symbol}
              </button>
            ))}
          </div>
        </div>
        
        {/* Quotes Table */}
        {displayedQuotes.length === 0 ? (
          <div className="empty">
            เลือก symbols เพื่อเริ่มดูข้อมูล real-time
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Symbol</th>
                <th style={{ textAlign: 'right' }}>Price</th>
                <th style={{ textAlign: 'right' }}>Change</th>
                <th>Last Update</th>
              </tr>
            </thead>
            <tbody>
              {displayedQuotes.map(quote => (
                <QuoteRow key={quote.symbol} quote={quote} />
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      {/* Charts */}
      {displayedQuotes.length > 0 && (
        <div className="card">
          <h3>📊 Price Charts (Last 50 updates)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            {displayedQuotes.map(quote => {
              const chartData = chartDataRef.current.get(quote.symbol) || [];
              return (
                <div key={quote.symbol} style={{ padding: '0.75rem', border: '1px solid var(--color-border)', borderRadius: '0.5rem' }}>
                  <div className="text-sm" style={{ marginBottom: '0.5rem', fontWeight: 600 }}>
                    {quote.symbol}
                  </div>
                  {chartData.length > 1 ? (
                    <MiniChart data={chartData} width={200} height={60} />
                  ) : (
                    <div style={{ height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>
                      รอข้อมูล...
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      {/* Performance Notes */}
      <div className="card">
        <h3>⚡ Performance Optimizations</h3>
        <ul style={{ marginLeft: '1.5rem', fontSize: '0.875rem' }}>
          <li>✅ Batched updates → requestAnimationFrame (max 60fps แทน 400+ updates/sec)</li>
          <li>✅ useRef สำหรับ pending updates → ไม่ trigger re-render ทุก message</li>
          <li>✅ Memoized components → QuoteRow render เฉพาะเมื่อข้อมูลเปลี่ยน</li>
          <li>✅ Canvas charts → เร็วกว่า SVG/DOM manipulation</li>
          <li>✅ Reconnection strategy → exponential backoff (1s, 2s, 4s, ...)</li>
          <li>✅ Heartbeat ping/pong → ตรวจสอบ connection health</li>
        </ul>
      </div>
    </div>
  );
}

export default Challenge3;

