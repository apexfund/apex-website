import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  articles: defineTable({
    title: v.string(),
    date: v.string(),
    category: v.optional(v.string()),
    description: v.optional(v.string()),
    content: v.string(),
    slug: v.string(),
    images: v.optional(v.array(v.id('_storage'))),
  }).index('by_slug', ['slug']),

  adminSessions: defineTable({
    token: v.string(),
    createdAt: v.number(),
    version: v.optional(v.string()),
  }).index('by_token', ['token']),

  adminLoginLimits: defineTable({
    windowStartedAt: v.number(),
    failedAttempts: v.number(),
  }),

  placements: defineTable({
    name: v.string(),
    storageId: v.optional(v.id('_storage')),
    catalogKey: v.optional(v.string()),
    order: v.number(),
  }),

  sponsors: defineTable({
    name: v.string(),
    storageId: v.id('_storage'),
    order: v.number(),
  }),

  teamMembers: defineTable({
    name: v.string(),
    role: v.string(),
    team: v.optional(v.string()),
    execBoard: v.optional(v.boolean()),
    linkedIn: v.optional(v.string()),
    storageId: v.optional(v.id('_storage')),
  }),
})
