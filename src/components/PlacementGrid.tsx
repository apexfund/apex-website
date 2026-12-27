import { useState } from 'react'
import { getPlacementArtwork, getPlacementGroup, type PlacementGroup } from '../../convex/placementCatalog'
import type { Placement } from '../utils/placements'
import '../styles/placements.css'

const emptyLabel = 'Placements will appear here soon.'

const groupLabels = {
  finance: 'Traditional Finance',
  trading: 'Quant Finance',
  technology: 'Technology',
  additional: 'Additional Placements',
} as const

const groupOrder = ['finance', 'trading', 'technology', 'additional'] as const
type GroupKey = PlacementGroup | 'additional'

function PlacementMark({ name, src, showCaption }: {
  name: string
  src: string | null
  showCaption: boolean
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) return <span className="placement-grid__name">{name}</span>

  const logo = (
    <img
      className="placement-grid__logo"
      src={src}
      alt={name}
      title={name}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )

  if (!showCaption) return logo

  return (
    <span className="placement-grid__captioned-seal">
      {logo}
      <span aria-hidden="true">{name}</span>
    </span>
  )
}

export default function PlacementGrid({ placements, labelledBy }: {
  placements: readonly Placement[]
  labelledBy?: string
}) {
  if (!placements.length) return <p className="placement-grid__empty">{emptyLabel}</p>

  return (
    <ul className="placement-grid" role="list"
      aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : 'Placement employers'}>
      {placements.map(({ _id, name, url, asset, catalogKey }) => {
        const artwork = getPlacementArtwork(asset)
        const src = artwork ? artwork.url : url
        const employer = catalogKey ?? asset
        return (
          <li key={_id} className="placement-grid__cell" data-employer={employer}>
            <PlacementMark key={src} name={name} src={src} showCaption={employer === 'federal-reserve'} />
          </li>
        )
      })}
    </ul>
  )
}

export function GroupedPlacementGrid({ placements }: { placements: readonly Placement[] }) {
  const groups: Record<GroupKey, Placement[]> = {
    finance: [],
    trading: [],
    technology: [],
    additional: [],
  }

  for (const placement of placements) {
    const group = getPlacementGroup(placement.catalogKey ?? placement.asset, placement.storageId)
    groups[group ?? 'additional'].push(placement)
  }

  return (
    <div className="placement-panel">
      {!placements.length && <p className="placement-grid__empty">{emptyLabel}</p>}
      {groupOrder.filter(group => groups[group].length > 0).map(group => {
        const headingId = `placements-${group}`
        return (
          <section key={group} className={`placement-group placement-group--${group}`} aria-labelledby={headingId}>
            <h3 id={headingId} className="placement-group__heading">{groupLabels[group]}</h3>
            <PlacementGrid placements={groups[group]} labelledBy={headingId} />
          </section>
        )
      })}
    </div>
  )
}
