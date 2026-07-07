// Bridge between Clerk (which only exposes tokens via React hooks) and
// plain modules like extract.js. When Clerk is active, main.jsx registers
// a getter; when it isn't, getAuthToken() returns null and requests go
// out without an Authorization header.
let tokenGetter = null

export function setAuthTokenGetter(fn) {
  tokenGetter = fn
}

export async function getAuthToken() {
  if (!tokenGetter) return null
  try {
    return await tokenGetter()
  } catch {
    return null
  }
}
