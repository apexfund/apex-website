import { placementCatalog } from '../../convex/placementCatalog'

export type Placement = {
  _id: string
  name: string
  url: string | null
  asset?: string
  catalogKey?: string
  storageId?: string
}

export const defaultPlacements: Placement[] = placementCatalog.map(({ key, name }) => ({
  _id: key,
  name,
  url: null,
  asset: key,
}))


const legacyStorageIds = new Set(
  placementCatalog.flatMap(({ previousStorageId }) => previousStorageId ? [previousStorageId] : [])
)

function normalizeName(name: string) {
  return name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** Use the curated roster while Convex still serves the legacy catalog. */
export function resolvePublicPlacements(placements: Placement[] | undefined): Placement[] {
  if (!placements) return defaultPlacements
  if (placements.some(({ catalogKey }) => catalogKey)) return placements
  if (!placements.some(({ storageId }) => storageId && legacyStorageIds.has(storageId))) return placements

  const matched = new Set<string>()
  const curated: Placement[] = []

  for (const [index, entry] of placementCatalog.entries()) {
    const names = [entry.name, ...(entry.previousNames ?? [])].map(normalizeName)
    const hasCatalogName = ({ name }: Placement) => names.includes(normalizeName(name))
    const original = entry.previousStorageId
      ? placements.find(({ storageId }) => storageId === entry.previousStorageId)
      : undefined
    const placement = original ?? placements.find(row =>
      !matched.has(row._id) && !legacyStorageIds.has(row.storageId ?? '') && hasCatalogName(row)
    )

    if (placement) {
      matched.add(placement._id)
      curated.push({
        ...placement,
        name: hasCatalogName(placement) ? entry.name : placement.name,
        catalogKey: entry.key,
        asset: original ? entry.key : placement.asset,
      })
    } else if (!entry.previousStorageId) {
      curated.push(defaultPlacements[index])
    }
  }

  return [...curated, ...placements.filter(({ _id }) => !matched.has(_id))]
}
