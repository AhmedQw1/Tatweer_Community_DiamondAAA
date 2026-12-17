import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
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
  gettingHere: () => import('./pages/GettingHere'),
  emailAction: () => import('./pages/EmailAction'),
  submission: () => import('./pages/Submission'),
}
const Explore = lazy(loaders.explore)
const Community = lazy(loaders.community)
const Passport = lazy(loaders.passport)
const Login = lazy(loaders.login)
const Vendor = lazy(loaders.vendor)
const Admin = lazy(loaders.admin)
const Checkin = lazy(loaders.checkin)
const GettingHere = lazy(loaders.gettingHere)
const EmailAction = lazy(loaders.emailAction)
const Submission = lazy(loaders.submission)

// After the page has loaded and the browser is idle, fetch the tabs everyone sees so switching feels instant.
// Vendor, admin and check-in screens are role or QR specific: they load when opened (the service worker
// already keeps a copy for offline), so first-time visitors don't parse Leaflet and Firestore code they won't use.
const PREFETCH = [loaders.explore, loaders.gettingHere, loaders.community, loaders.passport, loaders.login]
function prefetchTabs() {
  const run = () => PREFETCH.forEach((load) => load().catch(() => {}))
  const idle = () => ('requestIdleCallback' in window ? window.requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 2000))
  if (document.readyState === 'complete') idle()
  else window.addEventListener('load', idle, { once: true })
}

export default function App() {
  useEffect(prefetchTabs, [])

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
        <Route path="getting-here" element={<GettingHere />} />
        <Route path="auth/action" element={<EmailAction />} />
        {/* A mistyped or old link lands on Home instead of a blank page. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      {/* Hackathon submission page: its own screen without the tab bar, reached only by direct link. */}
      <Route
        path="submission"
        element={
          <Suspense fallback={null}>
            <Submission />
          </Suspense>
        }
      />
    </Routes>
  )
}
