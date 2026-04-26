import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { DiaryPage } from './pages/DiaryPage'
import { AddFoodPage } from './pages/AddFoodPage'
import { AddExpensePage } from './pages/AddExpensePage'
import { ProfilePage } from './pages/ProfilePage'
import { ReportPage } from './pages/ReportPage'
import { RecommendPage } from './pages/RecommendPage'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-stone-50">
        {/* 顶部导航 */}
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-stone-200">
          <nav className="flex items-center justify-around h-14 max-w-lg mx-auto">
            <NavLink to="/diary" icon="📋">日报</NavLink>
            <NavLink to="/add-food" icon="🍽️">记饮食</NavLink>
            <NavLink to="/add-expense" icon="💰">记账单</NavLink>
            <NavLink to="/report" icon="📊">统计</NavLink>
            <NavLink to="/recommend" icon="✨">推荐</NavLink>
          </nav>
        </header>

        {/* 页面内容 */}
        <main className="max-w-lg mx-auto p-4 pb-20">
          <Routes>
            <Route path="/" element={<Navigate to="/diary" replace />} />
            <Route path="/diary" element={<DiaryPage />} />
            <Route path="/add-food" element={<AddFoodPage />} />
            <Route path="/add-expense" element={<AddExpensePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/recommend" element={<RecommendPage />} />
          </Routes>
        </main>

        {/* 底部 Profile 入口 */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
          <button
            onClick={() => window.location.href = '/profile'}
            className="w-12 h-12 rounded-full bg-primary-500 text-white shadow-lg flex items-center justify-center text-xl hover:bg-primary-600 transition-colors"
          >
            👤
          </button>
        </div>
      </div>
    </BrowserRouter>
  )
}

function NavLink({ to, icon, children }: { to: string; icon: string; children: React.ReactNode }) {
  return (
    <a
      href={to}
      className="flex flex-col items-center gap-0.5 text-xs text-stone-500 hover:text-primary-500 transition-colors"
    >
      <span className="text-lg">{icon}</span>
      <span>{children}</span>
    </a>
  )
}

export default App
