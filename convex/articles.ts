import { query, mutation, internalQuery, type MutationCtx } from './_generated/server'
import { v } from 'convex/values'
import { requireAdminSession } from './adminAuth'
import { fileUrl } from './storageUrl'
import type { Id } from './_generated/dataModel'

const articleCardFields = {
  _id: v.id('articles'),
  _creationTime: v.number(),
  title: v.string(),
  date: v.string(),
  category: v.optional(v.string()),
  description: v.optional(v.string()),
  slug: v.string(),
}

const articleFields = {
  ...articleCardFields,
  content: v.string(),
  images: v.optional(v.array(v.id('_storage'))),
}

const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

async function requireAvailableSlug(ctx: MutationCtx, slug: string, articleId?: Id<'articles'>) {
  if (!validSlug.test(slug)) throw new Error('Use a URL slug with lowercase letters, numbers, and single hyphens.')
  const matches = ctx.db.query('articles').withIndex('by_slug', q => q.eq('slug', slug))
  for await (const article of matches) {
    if (article._id !== articleId) throw new Error('That article URL is already in use.')
  }
}

export const list = query({
  args: {},
  returns: v.array(v.object(articleCardFields)),
  handler: async (ctx) => {
    const articles = await ctx.db.query('articles').collect()
    return articles
      .map(({ _id, _creationTime, title, date, category, description, slug }) =>
        ({ _id, _creationTime, title, date, category, description, slug }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  },
})

export const getForEdit = query({
  args: { sessionToken: v.string(), id: v.id('articles') },
  returns: v.union(v.object(articleFields), v.null()),
  handler: async (ctx, { sessionToken, id }) => {
    await requireAdminSession(ctx, sessionToken)
    return await ctx.db.get('articles', id)
  },
})

export const auditSlugs = internalQuery({
  args: {},
  returns: v.array(v.object({ slug: v.string(), ids: v.array(v.id('articles')) })),
  handler: async (ctx) => {
    const articlesBySlug = new Map<string, Id<'articles'>[]>()
    for await (const { _id, slug } of ctx.db.query('articles')) {
      const ids = articlesBySlug.get(slug) ?? []
      ids.push(_id)
      articlesBySlug.set(slug, ids)
    }
    return [...articlesBySlug]
      .filter(([slug, ids]) => !validSlug.test(slug) || ids.length > 1)
      .map(([slug, ids]) => ({ slug, ids }))
  },
})

export const getBySlug = query({
  args: { slug: v.string() },
  returns: v.union(v.object(articleFields), v.null()),
  handler: async (ctx, { slug }) => {
    return await ctx.db
      .query('articles')
      .withIndex('by_slug', q => q.eq('slug', slug))
      .first()
  },
})

/**
 * Return a short-lived URL that the admin client POSTs an article image to,
 * then resolve the stored file to a public URL for embedding in markdown.
 */
export const generateUploadUrl = mutation({
  args: { sessionToken: v.string() },
  returns: v.string(),
  handler: async (ctx, { sessionToken }) => {
    await requireAdminSession(ctx, sessionToken)
    return await ctx.storage.generateUploadUrl()
  },
})

export const getImageUrl = mutation({
  args: { sessionToken: v.string(), storageId: v.id('_storage') },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, { sessionToken, storageId }) => {
    await requireAdminSession(ctx, sessionToken)
    return fileUrl(storageId)
  },
})

export const create = mutation({
  args: {
    sessionToken: v.string(),
    title: v.string(),
    date: v.string(),
    category: v.optional(v.string()),
    description: v.optional(v.string()),
    content: v.string(),
    slug: v.string(),
    images: v.optional(v.array(v.id('_storage'))),
  },
  returns: v.id('articles'),
  handler: async (ctx, { sessionToken, ...fields }) => {
    await requireAdminSession(ctx, sessionToken)
    await requireAvailableSlug(ctx, fields.slug)
    return await ctx.db.insert('articles', fields)
  },
})

export const update = mutation({
  args: {
    sessionToken: v.string(),
    id: v.id('articles'),
    title: v.string(),
    date: v.string(),
    category: v.optional(v.union(v.string(), v.null())),
    description: v.optional(v.union(v.string(), v.null())),
    content: v.string(),
    slug: v.string(),
    images: v.optional(v.array(v.id('_storage'))),
  },
  returns: v.null(),
  handler: async (ctx, { sessionToken, id, category, description, ...fields }) => {
    await requireAdminSession(ctx, sessionToken)
    await requireAvailableSlug(ctx, fields.slug, id)
    await ctx.db.patch('articles', id, {
      ...fields,
      ...(category !== undefined ? { category: category ?? undefined } : {}),
      ...(description !== undefined ? { description: description ?? undefined } : {}),
    })
    return null
  },
})

export const remove = mutation({
  args: {
    sessionToken: v.string(),
    id: v.id('articles'),
  },
  returns: v.null(),
  handler: async (ctx, { sessionToken, id }) => {
    await requireAdminSession(ctx, sessionToken)
    const doc = await ctx.db.get(id)
    if (doc?.images) {
      for (const storageId of doc.images) {
        await ctx.storage.delete(storageId)
      }
    }
    await ctx.db.delete(id)
    return null
  },
})
