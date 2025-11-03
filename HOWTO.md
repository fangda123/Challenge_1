# 🚀 Quick Start Guide

## Prerequisites

- Node.js >= 18.x
- npm >= 9.x

## Installation & Run (5 minutes)

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (new terminal)
cd frontend  
npm install
```

### 2. Seed Data

**Easy Way: ใช้ UI บนเว็บ** ⭐
```
1. รัน servers ก่อน (ดูขั้นตอน 3)
2. เปิด http://localhost:3000
3. คลิก "🚀 Seed ทั้งหมด" บนหน้าแรก
4. รอ ~10-15 วินาที
```

**หรือ CLI:**
```bash
curl -X POST "http://localhost:3001/dev/seed-users?users=50000&orders=500000&products=10000"
curl -X POST "http://localhost:3001/dev/seed-tree?breadth=5&depth=4"
```

### 3. Run Servers

```bash
# Terminal 1 - Backend
cd backend
npm run dev
# Running on http://localhost:3001

# Terminal 2 - Frontend
cd frontend
npm run dev
# Running on http://localhost:3000
```

### 4. Open Browser

```
http://localhost:3000
```

---

## Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

---

## Docker (Alternative)

```bash
# One command to run everything
docker-compose up --build

# Open http://localhost:3000
```

---

## Troubleshooting

### Backend port 3001 already in use
```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9
```

### Frontend not loading data
1. Check backend is running: `curl http://localhost:3001/health`
2. Check seeding completed: `curl http://localhost:3001/api/stats`
3. Check browser console for errors (F12)

### Need to re-seed
```bash
cd backend
npm run seed
```

---

## API Endpoints

### Challenge 1
- `POST /dev/seed` - Seed data
- `GET /api/users` - Get users (pagination, sorting, filtering)
- `GET /api/users/:id/orders` - Get user orders

### Challenge 2
- `POST /dev/seed?breadth=20&depth=10` - Seed tree
- `GET /api/nodes/root` - Get root nodes
- `GET /api/nodes/:id/children` - Get children
- `GET /api/search?q=alpha` - Search nodes

### Challenge 3
- `GET /api/quotes/snapshot` - Get current quotes
- `WS /ws/quotes` - WebSocket for real-time updates

---

## Import Postman Collection

1. Open Postman
2. Import `postman/collection.json`
3. Test all endpoints

---

## Documentation

- [README.md](README.md) - Full documentation (English + Thai)
- [GUIDE_TH.md](GUIDE_TH.md) - Detailed guide (Thai)
- API Collection: `postman/collection.json`

---

**Happy Coding! 🎉**

