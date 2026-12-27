import { query, mutation, internalMutation, type MutationCtx } from './_generated/server'
import { v } from 'convex/values'
import { fileUrl } from './storageUrl'
import { getPlacementArtwork, placementCatalog } from './placementCatalog'

async function requireAdminSession(ctx: MutationCtx, token: string) {
  const session = await ctx.db
    .query('adminSessions')
    .withIndex('by_token', q => q.eq('token', token))
    .first()
  if (!session) throw new Error('Unauthorized: invalid or expired session')
}

/**
 * Return a short-lived URL that the admin client POSTs the logo file to.
 * The upload itself happens directly from the browser to Convex storage.
 */
export const generateUploadUrl = mutation({
  args: { sessionToken: v.string() },
  returns: v.string(),
  handler: async (ctx, { sessionToken }) => {
    await requireAdminSession(ctx, sessionToken)
    return await ctx.storage.generateUploadUrl()
  },
})

export const create = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    storageId: v.id('_storage'),
  },
  returns: v.id('placements'),
  handler: async (ctx, { sessionToken, name, storageId }) => {
    await requireAdminSession(ctx, sessionToken)
    const existing = await ctx.db.query('placements').collect()
    const order = existing.reduce((max, item) => Math.max(max, item.order), -1) + 1
    return await ctx.db.insert('placements', { name, storageId, order })
  },
})

export const list = query({
  args: {},
  returns: v.array(v.object({
    _id: v.id('placements'),
    _creationTime: v.number(),
    name: v.string(),
    storageId: v.optional(v.id('_storage')),
    asset: v.optional(v.string()),
    catalogKey: v.optional(v.string()),
    order: v.number(),
    url: v.union(v.string(), v.null()),
  })),
  handler: async (ctx) => {
    const placements = await ctx.db.query('placements').collect()
    placements.sort((a, b) => a.order - b.order)
    return await Promise.all(
      placements.map(async ({ catalogKey, storageId, ...placement }) => {
        if (storageId && await ctx.db.system.get('_storage', storageId)) {
          return { ...placement, storageId, catalogKey, url: fileUrl(storageId) }
        }

        const artwork = getPlacementArtwork(catalogKey)
        return { ...placement, storageId, catalogKey, asset: artwork ? catalogKey : undefined, url: artwork?.url ?? null }
      })
    )
  },
})

export const rename = mutation({
  args: {
    sessionToken: v.string(),
    id: v.id('placements'),
    name: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, { sessionToken, id, name }) => {
    await requireAdminSession(ctx, sessionToken)
    await ctx.db.patch(id, { name })
    return null
  },
})

export const replaceImage = mutation({
  args: {
    sessionToken: v.string(),
    id: v.id('placements'),
    storageId: v.id('_storage'),
  },
  returns: v.null(),
  handler: async (ctx, { sessionToken, id, storageId }) => {
    await requireAdminSession(ctx, sessionToken)
    const doc = await ctx.db.get(id)
    if (!doc) throw new Error('Placement not found')
    const oldStorageId = doc.storageId
    await ctx.db.patch(id, { storageId })
    if (oldStorageId && oldStorageId !== storageId) {
      await ctx.storage.delete(oldStorageId)
    }
    return null
  },
})

export const reorder = mutation({
  args: {
    sessionToken: v.string(),
    orderedIds: v.array(v.id('placements')),
  },
  returns: v.null(),
  handler: async (ctx, { sessionToken, orderedIds }) => {
    await requireAdminSession(ctx, sessionToken)
    for (let i = 0; i < orderedIds.length; i++) {
      await ctx.db.patch(orderedIds[i], { order: i })
    }
    return null
  },
})

export const remove = mutation({
  args: { sessionToken: v.string(), id: v.id('placements') },
  returns: v.null(),
  handler: async (ctx, { sessionToken, id }) => {
    await requireAdminSession(ctx, sessionToken)
    const doc = await ctx.db.get(id)
    if (doc) {
      if (doc.storageId) await ctx.storage.delete(doc.storageId)
      await ctx.db.delete(id)
    }
    return null
  },
})

/** Apply the curated roster once while preserving record IDs and other employers. */
export const refreshCatalog = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  returns: v.object({ added: v.number(), updated: v.number(), retained: v.number() }),
  handler: async (ctx, { dryRun }) => {
    const rows = (await ctx.db.query('placements').collect()).sort((a, b) => a.order - b.order)
    const normalize = (name: string) => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '')
    const matches = new Set<string>()
    const plan = placementCatalog.map((entry, order) => {
      const names = [entry.name, ...(entry.previousNames ?? [])].map(normalize)
      const row = rows.find(row => row.catalogKey === entry.key)
        ?? rows.find(row => !row.catalogKey && row.storageId && entry.previousStorageId === row.storageId)
        ?? rows.find(row => !row.catalogKey && names.includes(normalize(row.name)))
      if (row) matches.add(row._id)
      return { entry, order, row }
    })
    const retained = rows.filter(row => !matches.has(row._id))
    const added = plan.filter(({ row }) => !row).length
    const updated = plan.filter(({ row, entry }) => row && row.catalogKey !== entry.key).length
    if (dryRun || added + updated === 0) return { added, updated, retained: retained.length }

    for (const { entry, order, row } of plan) {
      if (!row) {
        await ctx.db.insert('placements', { name: entry.name, catalogKey: entry.key, order })
      } else if (row.catalogKey) {
        await ctx.db.patch('placements', row._id, { order })
      } else {
        // Keep the old file in storage during rollout. The catalog keeps its original storage ID.
        await ctx.db.patch('placements', row._id, {
          name: entry.name,
          catalogKey: entry.key,
          storageId: undefined,
          order,
        })
      }
    }

    for (const [index, row] of retained.entries()) {
      await ctx.db.patch('placements', row._id, { order: plan.length + index })
    }
    return { added, updated, retained: retained.length }
  },
})
