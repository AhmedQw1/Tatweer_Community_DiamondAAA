import { lazy, useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'

const loaders = {
  explore: () => import('./pages/Explore'),
  community: () => import('./pages/Community'),
  passport: () => import('./pages/Passport'),
  login: () => import('./pages/Login'),
  vendor: () => import('./pages/Vendor'),
  admin: () => import('./pages/Admin'),
  checkin: () => import('./pages/Checkin'),
}
const Explore = lazy(loaders.explore)
const Community = lazy(loaders.community)
const Passport = lazy(loaders.passport)
const Login = lazy(loaders.login)
const Vendor = lazy(loaders.vendor)
const Admin = lazy(loaders.admin)
const Checkin = lazy(loaders.checkin)

// Fetch the other screens once the browser is idle so navigating feels instant.
const whenIdle = (fn: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn) : setTimeout(fn, 2000))

export default function App() {
  useEffect(() => {
    whenIdle(() => Object.values(loaders).forEach((load) => load()))
  }, [])

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="community" element={<Community />} />
        <Route path="passport" element={<Passport />} />
        <Route path="login" element={<Login />} />
        <Route path="vendor" element={<Vendor />} />
        <Route path="admin" element={<Admin />} />
        <Route path="checkin" element={<Checkin />} />
      </Route>
    </Routes>
  )
}
