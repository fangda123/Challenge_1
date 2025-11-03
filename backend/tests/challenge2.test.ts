/**
 * Challenge 2 Unit Tests
 * 
 * ทดสอบ:
 * - Path building algorithm
 * - Tree traversal
 * - Search functionality
 */

import { describe, it, expect } from 'vitest';

interface TreeNode {
  id: string;
  parentId: string | null;
  name: string;
}

describe('Challenge 2: Tree Hierarchy', () => {
  describe('Path Building', () => {
    it('should build correct path from node to root', () => {
      const nodes = new Map<string, TreeNode>([
        ['1', { id: '1', parentId: null, name: 'Root' }],
        ['1-1', { id: '1-1', parentId: '1', name: 'Child 1' }],
        ['1-1-1', { id: '1-1-1', parentId: '1-1', name: 'Grandchild 1' }],
      ]);
      
      function buildPath(nodeId: string): string[] {
        const path: string[] = [];
        let currentId: string | null = nodeId;
        
        while (currentId) {
          const node = nodes.get(currentId);
          if (!node) break;
          path.unshift(node.name);
          currentId = node.parentId;
        }
        
        return path;
      }
      
      const path = buildPath('1-1-1');
      expect(path).toEqual(['Root', 'Child 1', 'Grandchild 1']);
    });
    
    it('should handle root node path', () => {
      const nodes = new Map<string, TreeNode>([
        ['1', { id: '1', parentId: null, name: 'Root' }],
      ]);
      
      function buildPath(nodeId: string): string[] {
        const path: string[] = [];
        let currentId: string | null = nodeId;
        
        while (currentId) {
          const node = nodes.get(currentId);
          if (!node) break;
          path.unshift(node.name);
          currentId = node.parentId;
        }
        
        return path;
      }
      
      const path = buildPath('1');
      expect(path).toEqual(['Root']);
    });
  });
  
  describe('Node ID Generation', () => {
    it('should generate hierarchical IDs correctly', () => {
      function generateNodeId(parentId: string | null, index: number): string {
        return parentId ? `${parentId}-${index}` : `${index}`;
      }
      
      expect(generateNodeId(null, 1)).toBe('1');
      expect(generateNodeId('1', 1)).toBe('1-1');
      expect(generateNodeId('1-1', 2)).toBe('1-1-2');
    });
  });
  
  describe('Search', () => {
    it('should find nodes by name (case-insensitive)', () => {
      const nodes = [
        { id: '1', name: 'Engineering' },
        { id: '2', name: 'Design' },
        { id: '3', name: 'Engineering - Alpha Team' },
      ];
      
      const query = 'engineering';
      const results = nodes.filter(node =>
        node.name.toLowerCase().includes(query.toLowerCase())
      );
      
      expect(results).toHaveLength(2);
      expect(results[0].name).toBe('Engineering');
    });
  });
});

