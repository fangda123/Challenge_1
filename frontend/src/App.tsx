/**
 * Main App Component
 * 
 * Router และ navigation สำหรับ 3 challenges
 */

import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import Challenge1 from './challenges/Challenge1';
import Challenge2 from './challenges/Challenge2';
import Challenge3 from './challenges/Challenge3';
import Home from './pages/Home';

function Navigation() {
  const location = useLocation();
  
  const isActive = (path: string) => {
    return location.pathname === path ? 'active' : '';
  };
  
  return (
    <nav>
      <ul>
        <li>
          <Link to="/" className={isActive('/')}>
            🏠 Home
          </Link>
        </li>
        <li>
          <Link to="/challenge1" className={isActive('/challenge1')}>
            📊 Challenge 1: Data Table
          </Link>
        </li>
        <li>
          <Link to="/challenge2" className={isActive('/challenge2')}>
            🌲 Challenge 2: Tree Hierarchy
          </Link>
        </li>
        <li>
          <Link to="/challenge3" className={isActive('/challenge3')}>
            📈 Challenge 3: Real-time Dashboard
          </Link>
        </li>
      </ul>
    </nav>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Navigation />
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/challenge1" element={<Challenge1 />} />
          <Route path="/challenge2" element={<Challenge2 />} />
          <Route path="/challenge3" element={<Challenge3 />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;

