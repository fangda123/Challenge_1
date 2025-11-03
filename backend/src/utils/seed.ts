/**
 * Seeding Script (CLI)
 * 
 * รัน: npm run seed
 * หรือ: node dist/utils/seed.js
 * 
 * ใช้สำหรับ seed ข้อมูลก่อนรัน server
 */

import fetch from 'node-fetch';

const API_URL = process.env.API_URL || 'http://localhost:3001';

async function seed() {
  console.info('🌱 Starting seeding process...\n');
  
  try {
    // Challenge 1: Data Processing
    console.info('📊 Seeding Challenge 1 (Data Processing)...');
    const res1 = await fetch(
      `${API_URL}/dev/seed?users=50000&orders=500000&products=10000`,
      { method: 'POST' }
    );
    
    if (!res1.ok) {
      throw new Error(`Failed to seed Challenge 1: ${res1.statusText}`);
    }
    
    const data1 = await res1.json();
    console.info(`   ✅ ${data1.message}\n`);
    
    // Challenge 2: Tree Hierarchy
    console.info('🌲 Seeding Challenge 2 (Tree Hierarchy)...');
    const res2 = await fetch(
      `${API_URL}/dev/seed?breadth=20&depth=10`,
      { method: 'POST' }
    );
    
    if (!res2.ok) {
      throw new Error(`Failed to seed Challenge 2: ${res2.statusText}`);
    }
    
    const data2 = await res2.json();
    console.info(`   ✅ ${data2.message}\n`);
    
    console.info('🎉 Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// รัน seed
seed();

