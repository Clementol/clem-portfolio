import { Routes, Route, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Docs from './pages/Docs'
import './index.ts'
import { useEffect } from 'react'


export function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    // scroll to top instantly on route change
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' as ScrollBehavior })
  }, [pathname])

  return null
}

export default function App() {
  return (
    <>
      <div className="bg-grid" />
      <div className="orb" />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/docs/:id" element={<Docs />} />
      </Routes>
    </>
  )
}
