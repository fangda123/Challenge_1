/**
 * CHALLENGE 2: Tree & Hierarchy Rendering
 * 
 * Tree explorer พร้อม:
 * - Lazy loading (fetch children เมื่อ expand)
 * - Search พร้อม auto-expand ancestors
 * - Highlight matched text
 * - Cache loaded nodes
 * 
 * Performance optimization:
 * - Map-based state → O(1) lookup
 * - Debounced search
 * - Render เฉพาะ visible branches
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { challenge2API } from '../utils/api';
import { TreeNode, SearchResult, PathNode } from '../types';

/**
 * Hook สำหรับ debounce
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

// ===== TreeNode Component =====

interface TreeNodeProps {
  node: TreeNode;
  level: number;
  expanded: Set<string>;
  childrenMap: Map<string, TreeNode[]>;
  loadingNodes: Set<string>;
  searchQuery: string;
  onToggle: (nodeId: string) => void;
}

/**
 * Component แสดง tree node เดียว (recursive)
 */
function TreeNodeComponent({
  node,
  level,
  expanded,
  childrenMap,
  loadingNodes,
  searchQuery,
  onToggle,
}: TreeNodeProps) {
  const isExpanded = expanded.has(node.id);
  const children = childrenMap.get(node.id) || [];
  const isLoading = loadingNodes.has(node.id);
  
  /**
   * Highlight ข้อความที่ match กับ search query
   */
  const highlightText = (text: string, query: string) => {
    if (!query) return text;
    
    const parts = text.split(new RegExp(`(${query})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark key={i} style={{ backgroundColor: '#fef08a', padding: '0 2px' }}>
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </>
    );
  };
  
  return (
    <div>
      {/* Node row */}
      <div
        style={{
          paddingLeft: `${level * 1.5}rem`,
          padding: '0.5rem',
          paddingLeft: `${level * 1.5 + 0.5}rem`,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          cursor: node.hasChildren ? 'pointer' : 'default',
          borderRadius: '0.25rem',
          transition: 'background-color 150ms',
        }}
        onClick={() => node.hasChildren && onToggle(node.id)}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'var(--color-bg-secondary)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
        }}
      >
        {/* Expand/Collapse icon */}
        <span style={{ width: '1rem', textAlign: 'center', fontSize: '0.875rem' }}>
          {node.hasChildren ? (
            isLoading ? (
              <div className="spinner" style={{ width: '0.875rem', height: '0.875rem' }} />
            ) : isExpanded ? (
              '▼'
            ) : (
              '▶'
            )
          ) : (
            '•'
          )}
        </span>
        
        {/* Node name */}
        <span style={{ fontSize: '0.875rem' }}>
          {highlightText(node.name, searchQuery)}
        </span>
        
        {/* Node ID (เล็กๆ) */}
        <span
          className="font-mono"
          style={{
            fontSize: '0.75rem',
            color: 'var(--color-text-secondary)',
          }}
        >
          {node.id}
        </span>
      </div>
      
      {/* Children (แสดงเมื่อ expanded) */}
      {isExpanded && children.length > 0 && (
        <div>
          {children.map((child) => (
            <TreeNodeComponent
              key={child.id}
              node={child}
              level={level + 1}
              expanded={expanded}
              childrenMap={childrenMap}
              loadingNodes={loadingNodes}
              searchQuery={searchQuery}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ===== Main Challenge Component =====

function Challenge2() {
  // ===== State Management =====
  
  const [rootNodes, setRootNodes] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Tree state
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [childrenMap, setChildrenMap] = useState<Map<string, TreeNode[]>>(new Map());
  const [loadingNodes, setLoadingNodes] = useState<Set<string>>(new Set());
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  
  const debouncedSearch = useDebounce(searchQuery, 300);
  
  // ===== Load Root Nodes =====
  
  useEffect(() => {
    loadRootNodes();
  }, []);
  
  const loadRootNodes = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await challenge2API.getRootNodes();
      setRootNodes(response.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tree');
    } finally {
      setLoading(false);
    }
  };
  
  // ===== Toggle Expand/Collapse =====
  
  const handleToggle = useCallback(async (nodeId: string) => {
    // ถ้า expanded อยู่แล้ว → collapse
    if (expanded.has(nodeId)) {
      setExpanded(prev => {
        const next = new Set(prev);
        next.delete(nodeId);
        return next;
      });
      return;
    }
    
    // ถ้ายังไม่ได้โหลด children → fetch
    if (!childrenMap.has(nodeId)) {
      setLoadingNodes(prev => new Set(prev).add(nodeId));
      
      try {
        const response = await challenge2API.getNodeChildren(nodeId);
        
        setChildrenMap(prev => {
          const next = new Map(prev);
          next.set(nodeId, response.items);
          return next;
        });
      } catch (err) {
        console.error('Failed to load children:', err);
        setLoadingNodes(prev => {
          const next = new Set(prev);
          next.delete(nodeId);
          return next;
        });
        return;
      } finally {
        setLoadingNodes(prev => {
          const next = new Set(prev);
          next.delete(nodeId);
          return next;
        });
      }
    }
    
    // Expand
    setExpanded(prev => new Set(prev).add(nodeId));
  }, [expanded, childrenMap]);
  
  // ===== Search =====
  
  useEffect(() => {
    if (!debouncedSearch || debouncedSearch.length < 2) {
      setSearchResults([]);
      return;
    }
    
    performSearch(debouncedSearch);
  }, [debouncedSearch]);
  
  const performSearch = async (query: string) => {
    setSearchLoading(true);
    
    try {
      const response = await challenge2API.searchNodes(query);
      setSearchResults(response.items);
      
      // Auto-expand ancestors ของทุก result
      if (response.items.length > 0) {
        const nodeIdsToExpand = new Set<string>();
        
        response.items.forEach(result => {
          // เพิ่ม ancestors ทั้งหมด (ยกเว้น node สุดท้าย)
          result.path.slice(0, -1).forEach(pathNode => {
            nodeIdsToExpand.add(pathNode.id);
          });
        });
        
        setExpanded(prev => new Set([...prev, ...nodeIdsToExpand]));
        
        // โหลด children ของ ancestors ที่ยังไม่ได้โหลด
        for (const nodeId of nodeIdsToExpand) {
          if (!childrenMap.has(nodeId)) {
            try {
              const response = await challenge2API.getNodeChildren(nodeId);
              setChildrenMap(prev => {
                const next = new Map(prev);
                next.set(nodeId, response.items);
                return next;
              });
            } catch (err) {
              console.error('Failed to load ancestor children:', err);
            }
          }
        }
      }
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setSearchLoading(false);
    }
  };
  
  // ===== Render =====
  
  return (
    <div>
      <h1>🌲 Challenge 2: Tree & Hierarchy Rendering</h1>
      
      {/* Warning if no data */}
      {!loading && !error && rootNodes.length === 0 && (
        <div className="card" style={{ backgroundColor: '#fff7ed', borderLeft: '4px solid #fb923c' }}>
          <h3>⚠️ ยังไม่มีข้อมูล Tree</h3>
          <p style={{ marginBottom: '1rem' }}>
            กรุณากลับไปที่ <a href="/" style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>หน้าแรก</a> เพื่อ Seed ข้อมูล Tree ก่อนใช้งาน
          </p>
        </div>
      )}
      
      <div className="card">
        <p className="text-secondary" style={{ marginBottom: '1rem' }}>
          Tree explorer พร้อม lazy loading และ search
        </p>
        
        {/* Search */}
        <div style={{ marginBottom: '1rem' }}>
          <input
            type="search"
            placeholder="ค้นหา nodes... (อย่างน้อย 2 ตัวอักษร)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', maxWidth: '500px' }}
          />
          
          {searchLoading && (
            <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              <div className="spinner" style={{ width: '1rem', height: '1rem', display: 'inline-block' }} />
              {' '}กำลังค้นหา...
            </div>
          )}
          
          {searchResults.length > 0 && (
            <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              พบ {searchResults.length} รายการ (ancestors ถูก expand อัตโนมัติ)
            </div>
          )}
        </div>
        
        {/* Loading State */}
        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            <span style={{ marginLeft: '0.5rem' }}>กำลังโหลด tree...</span>
          </div>
        )}
        
        {/* Error State */}
        {error && (
          <div className="error">
            ❌ เกิดข้อผิดพลาด: {error}
            <button onClick={loadRootNodes} style={{ marginLeft: '1rem' }}>
              ลองอีกครั้ง
            </button>
          </div>
        )}
        
        {/* Tree */}
        {!loading && !error && (
          <div
            style={{
              border: '1px solid var(--color-border)',
              borderRadius: '0.5rem',
              padding: '0.5rem',
              backgroundColor: 'white',
              maxHeight: '600px',
              overflowY: 'auto',
            }}
          >
            {rootNodes.map((node) => (
              <TreeNodeComponent
                key={node.id}
                node={node}
                level={0}
                expanded={expanded}
                childrenMap={childrenMap}
                loadingNodes={loadingNodes}
                searchQuery={searchQuery}
                onToggle={handleToggle}
              />
            ))}
          </div>
        )}
      </div>
      
      {/* Performance Notes */}
      <div className="card">
        <h3>⚡ Performance Optimizations</h3>
        <ul style={{ marginLeft: '1.5rem', fontSize: '0.875rem' }}>
          <li>✅ Lazy loading → fetch children เมื่อ expand ครั้งแรก</li>
          <li>✅ Cache loaded nodes → เก็บใน Map, ไม่ fetch ซ้ำ</li>
          <li>✅ Debounced search → ลด API calls (300ms delay)</li>
          <li>✅ Auto-expand ancestors → แสดง path ไปยัง search results</li>
          <li>✅ Highlight matched text → ใช้ &lt;mark&gt; tag</li>
        </ul>
      </div>
    </div>
  );
}

export default Challenge2;

