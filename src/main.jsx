import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider, SignedIn, SignedOut, SignIn, UserButton, useAuth } from '@clerk/clerk-react'
import './index.css'
import App from './App.jsx'
import { setAuthTokenGetter } from './lib/auth'

// Clerk activates only when VITE_CLERK_PUBLISHABLE_KEY is set (Phase 2).
// Without it the app renders open — the first-deploy milestone isn't
// blocked on auth. Invite-only access is enforced in the Clerk dashboard
// by turning off public sign-ups.
const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

function TokenBridge() {
  const { getToken } = useAuth()
  useEffect(() => {
    setAuthTokenGetter(getToken)
    return () => setAuthTokenGetter(null)
  }, [getToken])
  return null
}

const root = createRoot(document.getElementById('root'))

if (clerkKey) {
  root.render(
    <StrictMode>
      <ClerkProvider publishableKey={clerkKey} afterSignOutUrl="/">
        <SignedIn>
          <TokenBridge />
          <App />
          <div className="fixed top-2.5 right-4 z-50">
            <UserButton />
          </div>
        </SignedIn>
        <SignedOut>
          <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <SignIn />
          </div>
        </SignedOut>
      </ClerkProvider>
    </StrictMode>
  )
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  )
}
