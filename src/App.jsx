import { UserButton } from '@clerk/clerk-react'
import JobsPage from './pages/JobsPage'

const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY)

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Nav */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-blue-900 rounded-lg flex items-center justify-center">
              <span className="text-white text-xs font-bold">Q</span>
            </div>
            <span className="font-bold text-slate-900 text-sm tracking-tight">Quiver</span>
          </div>
          <span className="text-slate-300 text-xs">|</span>
          <span className="text-xs text-slate-500">Tenant Rep Tools</span>
          {clerkEnabled && (
            <div className="ml-auto">
              <UserButton />
            </div>
          )}
        </div>
      </nav>

      {/* Main */}
      <main>
        <JobsPage />
      </main>
    </div>
  )
}
