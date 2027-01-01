import { query, mutation, internalQuery, internalMutation, type MutationCtx } from './_generated/server'
import { internal } from './_generated/api'
import { ConvexError, v } from 'convex/values'
import { requireAdminSession } from './adminAuth'
import { fileUrl } from './storageUrl'
import type { Doc, Id } from './_generated/dataModel'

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
  revision: v.optional(v.number()),
}

const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

async function requireAvailableSlug(ctx: MutationCtx, slug: string, articleId?: Id<'articles'>) {
  if (!validSlug.test(slug)) throw new ConvexError('Use a URL slug with lowercase letters, numbers, and single hyphens.')
  const matches = ctx.db.query('articles').withIndex('by_slug', q => q.eq('slug', slug))
  for await (const article of matches) {
    if (article._id !== articleId) throw new ConvexError('That article URL is already in use.')
  }
  const alias = await ctx.db.query('articleAliases').withIndex('by_slug', q => q.eq('slug', slug)).unique()
  if (alias && alias.articleId !== articleId) throw new ConvexError('That article URL is already in use.')
  return alias
}

const imageGracePeriod = 7 * 24 * 60 * 60 * 1000
const maxImageBytes = 1.5 * 1024 * 1024

function findArticleImage(ctx: MutationCtx, storageId: Id<'_storage'>) {
  return ctx.db.query('articleImages').withIndex('by_storageId', q => q.eq('storageId', storageId)).unique()
}

async function scheduleImageCleanup(ctx: MutationCtx, storageId: Id<'_storage'>) {
  const image = await findArticleImage(ctx, storageId)
  const cleanupAfter = Date.now() + imageGracePeriod
  if (image) await ctx.db.patch('articleImages', image._id, { cleanupAfter })
  else await ctx.db.insert('articleImages', { storageId, cleanupAfter })
  await ctx.scheduler.runAfter(imageGracePeriod, internal.articles.cleanupImage, { storageId })
}

async function scheduleDetachedImages(ctx: MutationCtx, article: Doc<'articles'>, nextContent: string) {
  const detached = new Set(article.images?.filter(id => !nextContent.includes(id)))
  // Copied image URLs can be present in Markdown without an entry in the article's upload list.
  for (const [, rawId] of article.content.matchAll(/\/(?:files|api\/storage)\/([\w-]+)/g)) {
    const id = ctx.db.system.normalizeId('_storage', rawId)
    if (id && !nextContent.includes(id) && !detached.has(id) && await findArticleImage(ctx, id)) detached.add(id)
  }
  for (const id of detached) await scheduleImageCleanup(ctx, id)
}

async function retainedImages(ctx: MutationCtx, content: string, images?: Id<'_storage'>[], previous?: Doc<'articles'>) {
  const retained = images?.filter(id => content.includes(id))
  for (const id of retained ?? []) {
    if (!previous?.content.includes(id) && !await ctx.db.system.get('_storage', id)) {
      throw new ConvexError('An uploaded image is no longer available. Remove its link and upload it again.')
    }
  }
  return retained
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
    const article = await ctx.db
      .query('articles')
      .withIndex('by_slug', q => q.eq('slug', slug))
      .first()
    if (article) return article
    const alias = await ctx.db.query('articleAliases').withIndex('by_slug', q => q.eq('slug', slug)).unique()
    return alias ? await ctx.db.get('articles', alias.articleId) : null
  },
})

// Keep the existing upload endpoints available during the admin frontend rollout.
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
    const metadata = await ctx.db.system.get('_storage', storageId)
    if (!metadata?.contentType?.startsWith('image/')) return null
    if (!await findArticleImage(ctx, storageId)) await scheduleImageCleanup(ctx, storageId)
    return fileUrl(storageId)
  },
})

export const uploadImage = mutation({
  args: { sessionToken: v.string(), bytes: v.bytes(), contentType: v.string() },
  returns: v.object({ storageId: v.id('_storage'), url: v.string() }),
  handler: async (ctx, { sessionToken, bytes, contentType }) => {
    await requireAdminSession(ctx, sessionToken)
    if (!contentType.startsWith('image/') || !bytes.byteLength || bytes.byteLength > maxImageBytes) {
      throw new ConvexError('Choose an image under 1.5 MB after resizing.')
    }
    const storageId = await ctx.storage.store(new Blob([bytes], { type: contentType }))
    await scheduleImageCleanup(ctx, storageId)
    return { storageId, url: fileUrl(storageId) }
  },
})

export const cleanupImage = internalMutation({
  args: { storageId: v.id('_storage') },
  returns: v.null(),
  handler: async (ctx, { storageId }) => {
    const image = await findArticleImage(ctx, storageId)
    if (!image || image.cleanupAfter > Date.now()) return null
    for await (const article of ctx.db.query('articles')) {
      if (article.content.includes(storageId)) return null
    }
    for (const table of ['teamMembers', 'placements', 'sponsors'] as const) {
      for await (const row of ctx.db.query(table)) {
        if (row.storageId === storageId) return null
      }
    }
    if (await ctx.db.system.get('_storage', storageId)) await ctx.storage.delete(storageId)
    await ctx.db.delete('articleImages', image._id)
    return null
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
    const images = await retainedImages(ctx, fields.content, fields.images)
    return await ctx.db.insert('articles', { ...fields, images, revision: 0 })
  },
})

export const update = mutation({
  args: {
    sessionToken: v.string(),
    id: v.id('articles'),
    expectedRevision: v.number(),
    title: v.string(),
    date: v.string(),
    category: v.optional(v.union(v.string(), v.null())),
    description: v.optional(v.union(v.string(), v.null())),
    content: v.string(),
    slug: v.string(),
    images: v.optional(v.array(v.id('_storage'))),
  },
  returns: v.null(),
  handler: async (ctx, { sessionToken, id, expectedRevision, category, description, ...fields }) => {
    await requireAdminSession(ctx, sessionToken)
    const article = await ctx.db.get('articles', id)
    if (!article) throw new ConvexError('This report no longer exists.')
    const revision = article.revision ?? 0
    if (revision !== expectedRevision) {
      throw new ConvexError('This report changed while you were editing. Copy your changes before reopening it.')
    }
    if (fields.slug !== article.slug) {
      const alias = await requireAvailableSlug(ctx, fields.slug, id)
      if (alias) await ctx.db.delete('articleAliases', alias._id)
      if (article.slug) {
        const other = await ctx.db.query('articles').withIndex('by_slug', q => q.eq('slug', article.slug)).take(2)
        if (other.length === 1) await ctx.db.insert('articleAliases', { slug: article.slug, articleId: id })
      }
    }

    const images = await retainedImages(ctx, fields.content, fields.images ?? article.images, article)
    await scheduleDetachedImages(ctx, article, fields.content)
    await ctx.db.patch('articles', id, {
      ...fields,
      images,
      revision: revision + 1,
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
    const doc = await ctx.db.get('articles', id)
    if (!doc) return null
    await scheduleDetachedImages(ctx, doc, '')
    for await (const alias of ctx.db.query('articleAliases').withIndex('by_articleId', q => q.eq('articleId', id))) {
      await ctx.db.delete('articleAliases', alias._id)
    }
    await ctx.db.delete('articles', id)
    return null
  },
})
