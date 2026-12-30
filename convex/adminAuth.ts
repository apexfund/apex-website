import { mutation, query, type QueryCtx } from './_generated/server'
import { v } from 'convex/values'

const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000
const LOGIN_WINDOW_MS = 60 * 1000
const MAX_FAILED_ATTEMPTS = 10

function sessionVersion() {
  return process.env.ADMIN_SESSION_VERSION ?? '1'
}

async function findSession(ctx: QueryCtx, token: string) {
  return await ctx.db
    .query('adminSessions')
    .withIndex('by_token', q => q.eq('token', token))
    .unique()
}

async function sessionExpiry(ctx: QueryCtx, token: string) {
  const session = await findSession(ctx, token)
  if (!session || session.version !== sessionVersion() || !process.env.ADMIN_PASSWORD) return null
  const expiresAt = session.createdAt + SESSION_LIFETIME_MS
  return expiresAt > Date.now() ? expiresAt : null
}

export async function requireAdminSession(ctx: QueryCtx, token: string) {
  if (await sessionExpiry(ctx, token) === null) throw new Error('Unauthorized: sign in again')
}

/**
 * Validate a password against the ADMIN_PASSWORD environment variable and,
 * if correct, create a session token stored in the adminSessions table.
 * Returns the token string on success, or null on failure.
 *
 * Set the password via: npx convex env set ADMIN_PASSWORD "your-password-here"
 */
export const adminLogin = mutation({
  args: { password: v.string() },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, { password }) => {
    const adminPassword = process.env.ADMIN_PASSWORD
    if (!adminPassword) return null

    const now = Date.now()
    const limit = await ctx.db.query('adminLoginLimits').unique()
    const activeWindow = limit !== null && now - limit.windowStartedAt < LOGIN_WINDOW_MS
    if (activeWindow && limit.failedAttempts >= MAX_FAILED_ATTEMPTS) return null

    if (password !== adminPassword) {
      const windowStartedAt = activeWindow ? limit.windowStartedAt : now
      const failedAttempts = activeWindow ? limit.failedAttempts + 1 : 1
      if (limit) {
        await ctx.db.patch('adminLoginLimits', limit._id, { windowStartedAt, failedAttempts })
      } else {
        await ctx.db.insert('adminLoginLimits', { windowStartedAt, failedAttempts })
      }
      return null
    }

    const token = crypto.randomUUID()
    await ctx.db.insert('adminSessions', { token, createdAt: now, version: sessionVersion() })
    return token
  },
})

/**
 * Invalidate a session by deleting it from the database.
 */
export const adminLogout = mutation({
  args: { token: v.string() },
  returns: v.null(),
  handler: async (ctx, { token }) => {
    const session = await findSession(ctx, token)
    if (session) await ctx.db.delete('adminSessions', session._id)
    return null
  },
})

/**
 * Return the expiry of a valid session so the UI can sign out on time.
 */
export const validateSession = query({
  args: { token: v.string() },
  returns: v.union(v.number(), v.null()),
  handler: async (ctx, { token }) => await sessionExpiry(ctx, token),
})
