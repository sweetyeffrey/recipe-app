import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  BookOpen, ShoppingCart, LogOut, Plus, Moon, Sun, Download,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/utils/cn'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const NAV = [
  { to: '/', label: 'Recipes', icon: BookOpen, end: true },
  { to: '/shopping', label: 'Shopping', icon: ShoppingCart, end: false },
]

function usePageTitle() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/shopping')) return 'Shopping'
  if (pathname.startsWith('/recipes/new')) return 'New Recipe'
  if (pathname.startsWith('/recipes') && pathname.includes('/edit')) return 'Edit Recipe'
  if (pathname.startsWith('/recipes/')) return 'Recipe'
  return 'My Recipe Book'
}

export function AppLayout() {
  const { user, signOut } = useAuth()
  const { dark, toggle: toggleDark } = useTheme()
  const navigate = useNavigate()
  const pageTitle = usePageTitle()
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    if (outcome === 'accepted') setInstallPrompt(null)
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex">

      {/* ── Desktop sidebar ───────────────────────────────── */}
      <aside
        data-print-hide
        className="hidden md:flex fixed inset-y-0 left-0 z-40 w-60 flex-col
                   bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800"
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gray-900 dark:bg-gray-100 flex items-center justify-center shrink-0">
            <BookOpen size={16} className="text-white dark:text-gray-900" />
          </div>
          <span className="font-semibold text-gray-900 dark:text-gray-100">My Recipe Book</span>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
                )
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div className="px-3 pb-4 space-y-2 shrink-0 border-t border-gray-100 dark:border-gray-800 pt-3">
          <button onClick={() => navigate('/recipes/new')} className="btn-primary w-full">
            <Plus size={16} />
            New Recipe
          </button>

          {installPrompt && (
            <button onClick={handleInstall} className="btn-secondary w-full text-xs">
              <Download size={14} />
              Install App
            </button>
          )}

          <div className="flex items-center gap-2 px-1 pt-1">
            <span className="text-xs text-gray-400 dark:text-gray-500 flex-1 truncate min-w-0">
              {user?.email}
            </span>
            <button
              onClick={toggleDark}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              onClick={handleSignOut}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Mobile top header ─────────────────────────────── */}
      <header
        data-print-hide
        className="md:hidden fixed top-0 inset-x-0 z-40 h-14
                   bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800
                   flex items-center px-4 gap-3"
      >
        <div className="w-7 h-7 rounded-lg bg-gray-900 dark:bg-gray-100 flex items-center justify-center shrink-0">
          <BookOpen size={13} className="text-white dark:text-gray-900" />
        </div>
        <span className="font-semibold text-gray-900 dark:text-gray-100 flex-1 truncate text-sm">
          {pageTitle}
        </span>
        <button
          onClick={toggleDark}
          className="w-10 h-10 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button
          onClick={handleSignOut}
          className="w-10 h-10 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <LogOut size={18} />
        </button>
      </header>

      {/* ── Main content ──────────────────────────────────── */}
      <main className="flex-1 md:pl-60 pt-14 md:pt-0 pb-20 md:pb-0 print:pl-0 print:pt-0 print:pb-0">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Outlet />
        </div>
      </main>

      {/* ── Mobile bottom nav ─────────────────────────────── */}
      <nav
        data-print-hide
        className="md:hidden fixed bottom-0 inset-x-0 z-40
                   bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800
                   safe-area-bottom"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-center justify-around h-16 px-4">
          {/* Recipes */}
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-0.5 px-5 py-2 rounded-xl text-xs font-medium transition-colors',
                isActive
                  ? 'text-gray-900 dark:text-gray-100'
                  : 'text-gray-400 dark:text-gray-500'
              )
            }
          >
            {({ isActive }) => (
              <>
                <BookOpen size={22} strokeWidth={isActive ? 2.5 : 1.75} />
                <span>Recipes</span>
              </>
            )}
          </NavLink>

          {/* Center FAB — New Recipe */}
          <button
            onClick={() => navigate('/recipes/new')}
            className="w-14 h-14 -mt-6 rounded-full shadow-lg flex items-center justify-center
                       bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900
                       hover:bg-gray-700 dark:hover:bg-gray-200 transition-colors active:scale-95"
          >
            <Plus size={26} />
          </button>

          {/* Shopping */}
          <NavLink
            to="/shopping"
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-0.5 px-5 py-2 rounded-xl text-xs font-medium transition-colors',
                isActive
                  ? 'text-gray-900 dark:text-gray-100'
                  : 'text-gray-400 dark:text-gray-500'
              )
            }
          >
            {({ isActive }) => (
              <>
                <ShoppingCart size={22} strokeWidth={isActive ? 2.5 : 1.75} />
                <span>Shopping</span>
              </>
            )}
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
