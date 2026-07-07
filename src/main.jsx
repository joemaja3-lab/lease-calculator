import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider, SignedIn, SignedOut, SignIn } from '@clerk/clerk-react'
import './index.css'
import App from './App.jsx'

// Auth is toggled by the presence of the Clerk publishable key:
// unset → app runs open (milestone 1), set → sign-in required (milestone 2).
const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {clerkPublishableKey ? (
      <ClerkProvider publishableKey={clerkPublishableKey} afterSignOutUrl="/">
        <SignedIn>
          <App />
        </SignedIn>
        <SignedOut>
          <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-6 px-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-blue-900 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm font-bold">Q</span>
              </div>
              <span className="font-bold text-slate-900 text-lg tracking-tight">Quiver</span>
              <span className="text-slate-300">|</span>
              <span className="text-sm text-slate-500">Tenant Rep Tools</span>
            </div>
            <SignIn />
          </div>
        </SignedOut>
      </ClerkProvider>
    ) : (
      <App />
    )}
  </StrictMode>,
)
