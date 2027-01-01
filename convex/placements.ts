import { query, mutation, internalMutation } from './_generated/server'
import { v } from 'convex/values'
import { requireAdminSession } from './adminAuth'
import { fileUrl } from './storageUrl'
import { getCatalogPlacement, getPlacementArtwork, normalizePlacementName, placementCatalog } from './placementCatalog'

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
    const catalogKey = getCatalogPlacement({ name, storageId })?.key
    if (catalogKey) {
      const removed = await ctx.db.query('removedPlacementKeys')
        .withIndex('by_catalogKey', q => q.eq('catalogKey', catalogKey)).unique()
      if (removed) await ctx.db.delete('removedPlacementKeys', removed._id)
    }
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
      const catalogKey = getCatalogPlacement(doc)?.key
      if (catalogKey) {
        const removed = await ctx.db.query('removedPlacementKeys')
          .withIndex('by_catalogKey', q => q.eq('catalogKey', catalogKey)).unique()
        if (!removed) await ctx.db.insert('removedPlacementKeys', { catalogKey })
      }
      if (doc.storageId) await ctx.storage.delete(doc.storageId)
      await ctx.db.delete(id)
    }
    return null
  },
})

export const listRemovedCatalogKeys = query({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => (await ctx.db.query('removedPlacementKeys').collect()).map(row => row.catalogKey),
})

/** Apply the curated roster once while preserving record IDs and other employers. */
export const refreshCatalog = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  returns: v.object({ added: v.number(), updated: v.number(), retained: v.number() }),
  handler: async (ctx, { dryRun }) => {
    const rows = (await ctx.db.query('placements').collect()).sort((a, b) => a.order - b.order)
    const initialImport = !rows.some(row => row.catalogKey)
    let nextOrder = (rows[rows.length - 1]?.order ?? -1) + 1
    const removed = new Set((await ctx.db.query('removedPlacementKeys').collect()).map(row => row.catalogKey))
    const matches = new Set<string>()
    const plan = placementCatalog.filter(entry => !removed.has(entry.key)).map((entry, order) => {
      const names = [entry.name, ...(entry.previousNames ?? [])].map(normalizePlacementName)
      const row = rows.find(row => row.catalogKey === entry.key)
        ?? rows.find(row => !row.catalogKey && row.storageId && entry.previousStorageId === row.storageId)
        ?? rows.find(row => !row.catalogKey && names.includes(normalizePlacementName(row.name)))
      if (row) matches.add(row._id)
      return { entry, order, row }
    })
    const retained = rows.filter(row => !matches.has(row._id))
    const added = plan.filter(({ row }) => !row).length
    const updated = plan.filter(({ row, entry }) => row && row.catalogKey !== entry.key).length
    if (dryRun || added + updated === 0) return { added, updated, retained: retained.length }

    for (const { entry, order, row } of plan) {
      if (!row) {
        await ctx.db.insert('placements', {
          name: entry.name,
          catalogKey: entry.key,
          order: initialImport ? order : nextOrder++,
        })
      } else if (row.catalogKey !== entry.key) {
        const isLegacyArtwork = row.storageId !== undefined && row.storageId === entry.previousStorageId
        await ctx.db.patch('placements', row._id, {
          catalogKey: entry.key,
          ...(initialImport ? { name: entry.name, order } : {}),
          ...(isLegacyArtwork ? { storageId: undefined } : {}),
        })
      }
    }

    if (initialImport) {
      for (const [index, row] of retained.entries()) {
        await ctx.db.patch('placements', row._id, { order: plan.length + index })
      }
    }
    return { added, updated, retained: retained.length }
  },
})
