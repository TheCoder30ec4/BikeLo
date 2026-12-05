import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ThemeProvider } from '@/hooks/use-theme'
import { AuthProvider } from '@/hooks/use-auth'
import { BackgroundComponents } from '@/components/ui/background-components'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import Home from '@/pages/Home'
import { RequireAuth, RequireAdmin } from '@/components/RouteGuards'
import { ErrorBoundary } from '@/components/ErrorBoundary'

// Home stays eager (first paint); every other route is its own chunk.
const Bikes = lazy(() => import('@/pages/Bikes'))
const Buy = lazy(() => import('@/pages/Buy'))
const Sell = lazy(() => import('@/pages/Sell'))
const Parts = lazy(() => import('@/pages/Parts'))
const About = lazy(() => import('@/pages/About'))
const Auth = lazy(() => import('@/pages/Auth'))
const Profile = lazy(() => import('@/pages/Profile'))
const VerifyOTP = lazy(() => import('@/pages/VerifyOTP'))
const Admin = lazy(() => import('@/pages/Admin'))
const AdminAddBike = lazy(() => import('@/pages/AdminAddBike'))
const AdminAddPart = lazy(() => import('@/pages/AdminAddPart'))
const PartDetails = lazy(() => import('@/pages/PartDetails'))
const Insurance = lazy(() => import('@/pages/Insurance'))
const AdminInsurance = lazy(() => import('@/pages/AdminInsurance'))
const AdminUsers = lazy(() => import('@/pages/AdminUsers'))
const BikeDetails = lazy(() => import('@/pages/BikeDetails'))
const Privacy = lazy(() => import('@/pages/Privacy'))
const Terms = lazy(() => import('@/pages/Terms'))
const AccountDeletion = lazy(() => import('@/pages/AccountDeletion'))
const NotFound = lazy(() => import('@/pages/NotFound'))

const BRAND = '2TruePrice'
const TITLES: Record<string, string> = {
  '/': `${BRAND} | True Price. Right Ride.`,
  '/login': `Sign in | ${BRAND}`,
  '/signup': `Create account | ${BRAND}`,
  '/verify-otp': `Verify your email | ${BRAND}`,
  '/profile': `Your profile | ${BRAND}`,
  '/bikes': `Browse bikes | ${BRAND}`,
  '/buy': `Buy a bike | ${BRAND}`,
  '/sell': `Sell your bike | ${BRAND}`,
  '/insurance': `Bike insurance | ${BRAND}`,
  '/parts': `Spare parts | ${BRAND}`,
  '/about': `About us | ${BRAND}`,
  '/privacy': `Privacy policy | ${BRAND}`,
  '/terms': `Terms & conditions | ${BRAND}`,
  '/account-deletion': `Account deletion | ${BRAND}`,
  '/admin': `Admin | ${BRAND}`,
  '/admin/add-bike': `Add bike | Admin | ${BRAND}`,
  '/admin/add-part': `Add part | Admin | ${BRAND}`,
  '/admin/users': `Users | Admin | ${BRAND}`,
  '/admin/insurance': `Insurance requests | Admin | ${BRAND}`,
}

function titleFor(pathname: string) {
  if (TITLES[pathname]) return TITLES[pathname]
  if (pathname.startsWith('/buy/')) return `Bike details | ${BRAND}`
  if (pathname.startsWith('/parts/')) return `Part details | ${BRAND}`
  return `Page not found | ${BRAND}`
}

function RouteFallback() {
  return (
    <div role="status" aria-live="polite" className="min-h-[60vh] flex items-center justify-center pt-20 text-muted-foreground">
      Loading...
    </div>
  )
}

function App() {
  const location = useLocation();
  const p = location.pathname;
  const shouldShowFooter = !['/login', '/signup'].includes(p) && !p.startsWith('/buy/') && !p.startsWith('/parts/');

  useEffect(() => {
    document.title = titleFor(location.pathname)
  }, [location.pathname])

  // Footer links land mid-page or on a lazy route: top on plain navigation, else wait for the #anchor to mount.
  useEffect(() => {
    const id = location.hash.slice(1)
    if (!id) {
      window.scrollTo(0, 0)
      return
    }
    let tries = 0
    const t = window.setInterval(() => {
      const el = document.getElementById(id)
      if (el || ++tries > 30) {
        window.clearInterval(t)
        el?.scrollIntoView()
      }
    }, 100)
    return () => window.clearInterval(t)
  }, [location.pathname, location.hash])

  return (
    <ThemeProvider>
      <AuthProvider>
        <BackgroundComponents>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-brand-ink focus:px-4 focus:py-2 focus:text-white"
          >
            Skip to content
          </a>
          <Navbar />
          <main id="main" className="min-h-screen">
            <ErrorBoundary>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Auth />} />
                  <Route path="/signup" element={<Auth />} />
                  <Route path="/verify-otp" element={<VerifyOTP />} />
                  <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
                  <Route path="/bikes" element={<Bikes />} />
                  <Route path="/buy" element={<Buy />} />
                  <Route path="/sell" element={<Sell />} />
                  <Route path="/service" element={<Navigate to="/" replace />} />
                  <Route path="/insurance" element={<Insurance />} />
                  <Route path="/parts" element={<Parts />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/account-deletion" element={<AccountDeletion />} />
                  <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
                  <Route path="/admin/add-bike" element={<RequireAdmin><AdminAddBike /></RequireAdmin>} />
                  <Route path="/admin/add-part" element={<RequireAdmin><AdminAddPart /></RequireAdmin>} />
                  <Route path="/admin/users" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
                  <Route path="/admin/insurance" element={<RequireAdmin><AdminInsurance /></RequireAdmin>} />
                  <Route path="/buy/:id" element={<BikeDetails />} />
                  <Route path="/parts/:id" element={<PartDetails />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </main>
          {shouldShowFooter && <Footer />}
          <Toaster position="bottom-right" theme="light" />
        </BackgroundComponents>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
