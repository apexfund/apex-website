import { getCatalogPlacement, normalizePlacementName, placementCatalog, unselectedPlacements } from '../../convex/placementCatalog'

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

const unselectedKeys = new Set(unselectedPlacements.map(({ key }) => key))
const unselectedStorageIds = new Set(unselectedPlacements.map(({ previousStorageId }) => previousStorageId))
const unselectedNames = new Set(unselectedPlacements.map(({ name }) => normalizePlacementName(name)))

/** Show the selected roster while keeping the excluded employers in the admin records. */
export function resolvePublicPlacements(placements: Placement[] | undefined, removedKeys: string[] = []): Placement[] {
  const removed = new Set(removedKeys)
  if (!placements) return defaultPlacements.filter(({ _id }) => !removed.has(_id))
  const visiblePlacements = placements.filter(placement => {
    const { catalogKey, asset, storageId, name } = placement
    const removedKey = getCatalogPlacement(placement)?.key
    return (!removedKey || !removed.has(removedKey)) &&
      !unselectedKeys.has(catalogKey ?? asset ?? '') &&
      (!storageId || !unselectedStorageIds.has(storageId)) &&
      !unselectedNames.has(normalizePlacementName(name))
  })

  if (visiblePlacements.some(({ catalogKey }) => catalogKey)) return visiblePlacements
  if (!visiblePlacements.some(({ storageId }) => storageId && legacyStorageIds.has(storageId))) return visiblePlacements

  const matched = new Set<string>()
  const curated: Placement[] = []

  for (const [index, entry] of placementCatalog.entries()) {
    if (removed.has(entry.key)) continue
    const names = [entry.name, ...(entry.previousNames ?? [])].map(normalizePlacementName)
    const hasCatalogName = ({ name }: Placement) => names.includes(normalizePlacementName(name))
    const original = entry.previousStorageId
      ? visiblePlacements.find(({ storageId }) => storageId === entry.previousStorageId)
      : undefined
    const placement = original ?? visiblePlacements.find(row =>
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

  return [...curated, ...visiblePlacements.filter(({ _id }) => !matched.has(_id))]
}
