export type PlacementGroup = 'finance' | 'trading' | 'technology'

type PlacementCatalogEntry = {
  key: string
  name: string
  previousStorageId?: string
  previousNames?: readonly string[]
  group: PlacementGroup
}

// Default display order. The admin can reorder it after import.
export const placementCatalog: readonly PlacementCatalogEntry[] = [
  { key: 'citadel', group: 'trading', name: 'Citadel', previousStorageId: 'kg21vg0wj3zja0dyrk916jn57x8afpp1' },
  { key: 'two-sigma', group: 'trading', name: 'Two Sigma' },
  { key: 'susquehanna', group: 'trading', name: 'Susquehanna International Group', previousNames: ['Susquehanna', 'SIG', 'Susquehanna International Group, LLP'] },
  { key: 'imc', group: 'trading', name: 'IMC', previousStorageId: 'kg2912bg0hgvhxp8kw6rdvjy558af8g6', previousNames: ['IMC Trading'] },

  { key: 'point72', group: 'trading', name: 'Point72', previousStorageId: 'kg298d3rj5r9nr34pf4am7c3xs8aetah' },
  { key: 'balyasny', group: 'trading', name: 'Balyasny Asset Management', previousStorageId: 'kg21yezy406bqrvvxmwjyx06wd8afsjc', previousNames: ['Balyasny'] },
  { key: 'verition', group: 'trading', name: 'Verition Fund Management', previousStorageId: 'kg2041qnc7e6gbbhffqytqn6wh8ae5pw', previousNames: ['Verition'] },
  { key: 'garda', group: 'trading', name: 'Garda Capital Partners', previousNames: ['Garda'] },

  { key: 'google', group: 'technology', name: 'Google', previousStorageId: 'kg29f751tr61m6p2vyab7ftvjs8ae6b6' },
  { key: 'nvidia', group: 'technology', name: 'NVIDIA' },
  { key: 'stripe', group: 'technology', name: 'Stripe', previousStorageId: 'kg2f2s0evk48aak1qeap9x5hqd8afgkz' },
  { key: 'databricks', group: 'technology', name: 'Databricks' },
  { key: 'meta', group: 'technology', name: 'Meta', previousStorageId: 'kg2eqgz9v7v2w223rpngzt9d8s8aemej' },

  { key: 'microsoft', group: 'technology', name: 'Microsoft', previousStorageId: 'kg23hhces79rvrnfwxxq0wc0pn8aen7y' },
  { key: 'palantir', group: 'technology', name: 'Palantir', previousStorageId: 'kg20as37js42w8yx7g2mcn55en8aet5a' },
  { key: 'apple', group: 'technology', name: 'Apple' },
  { key: 'netflix', group: 'technology', name: 'Netflix', previousStorageId: 'kg21nj9gykn73py1q4d8b9m9ks8afeqg' },
  { key: 'scale-ai', group: 'technology', name: 'Scale AI' },
  { key: 'tesla', group: 'technology', name: 'Tesla' },

  { key: 'uber', group: 'technology', name: 'Uber' },
  { key: 'coinbase', group: 'technology', name: 'Coinbase', previousStorageId: 'kg2f3003cw2hqhntn856f2621h8af0zq' },
  { key: 'ibm-research', group: 'technology', name: 'IBM Research', previousStorageId: 'kg2bfq8aw60vxqkhxgk74qs29n8afxgt', previousNames: ['IBM Research AI'] },
  { key: 'aws', group: 'technology', name: 'AWS', previousStorageId: 'kg28ba28qkvr8vwj08mzby375h8afvy4' },
  { key: 'bloomberg', group: 'technology', name: 'Bloomberg', previousStorageId: 'kg2bsd5b9fgxw5tywvvdd7qvpn8aecah' },
  { key: 'capital-one', group: 'technology', name: 'Capital One', previousStorageId: 'kg2a4tyx9dtecj04grt4r8sdch8aeb06' },

  { key: 'goldman-sachs', group: 'finance', name: 'Goldman Sachs', previousStorageId: 'kg2fhaf2kd1xeg0ry8182r9y4h8aeqyb' },
  { key: 'morgan-stanley', group: 'finance', name: 'Morgan Stanley' },
  { key: 'jp-morgan', group: 'finance', name: 'J.P. Morgan', previousStorageId: 'kg21k86gt0cvvq52m5m08ztq5s8aenah', previousNames: ['JPMorgan and Chase', 'JPMorgan Chase'] },
  { key: 'evercore', group: 'finance', name: 'Evercore', previousStorageId: 'kg28sqtdv087vf8hk31rjc34a18aejjq' },
  { key: 'blackrock', group: 'finance', name: 'BlackRock', previousStorageId: 'kg208epvgefregzyjz8qqssz9n8afw2e' },

  { key: 'pimco', group: 'finance', name: 'PIMCO' },
  { key: 'houlihan-lokey', group: 'finance', name: 'Houlihan Lokey' },
  { key: 'ubs', group: 'finance', name: 'UBS' },
  { key: 'fidelity', group: 'finance', name: 'Fidelity Investments' },
  { key: 't-rowe-price', group: 'finance', name: 'T. Rowe Price' },
  { key: 'blue-owl', group: 'finance', name: 'Blue Owl', previousStorageId: 'kg2akk3mawccrefj4katw8t4wh8afp6w' },

  { key: 'vanguard', group: 'finance', name: 'Vanguard', previousStorageId: 'kg26ssce5jh6cgh9zqz5hwa5yd8af49s' },
  { key: 'bnp-paribas', group: 'finance', name: 'BNP Paribas' },
  { key: 'federal-reserve', group: 'finance', name: 'Federal Reserve', previousStorageId: 'kg29qm8zxsj52ce232s8jztxf58aer2f', previousNames: ['US Federal Reserve'] },
  { key: 'varde', group: 'finance', name: 'Värde Partners', previousStorageId: 'kg257ek973v8nvtcc9w26e26sd8aehk2', previousNames: ['Varde'] },
  { key: 'nomura', group: 'finance', name: 'Nomura', previousStorageId: 'kg20j0c3evnvhb29kwt14qnkd98af4hf' },
  { key: 'rbc', group: 'finance', name: 'RBC Capital Markets', previousNames: ['RBC'] },

  { key: 'one-im', group: 'finance', name: 'One Investment Management' },
  { key: 'william-blair', group: 'finance', name: 'William Blair', previousStorageId: 'kg23rdfp0bsm8bz3f94ywxzhtx8aee8c' },
  { key: 'wells-fargo', group: 'finance', name: 'Wells Fargo' },
  { key: 'piper-sandler', group: 'finance', name: 'Piper Sandler', previousStorageId: 'kg21vntmxxczmkbx13mjgtv43h8afvw2' },
  { key: 'stifel', group: 'finance', name: 'Stifel', previousStorageId: 'kg2cxkrx5ejcycerhp6pvnt8818afqj4' },
  { key: 'raymond-james', group: 'finance', name: 'Raymond James', previousStorageId: 'kg2bt31nbe6m2b20wgz6hkba4d8ae3hz' },
]

// Keep the artwork and legacy identifiers for placements outside the public selection.
export const unselectedPlacements: readonly PlacementCatalogEntry[] = [
  { key: 'mathworks', group: 'technology', name: 'MathWorks' },
  { key: 'draftkings', group: 'technology', name: 'DraftKings', previousStorageId: 'kg25hawnd2mc67480z8jjdtb618aepab' },
  { key: 'bmo-capital-markets', group: 'finance', name: 'BMO Capital Markets', previousStorageId: 'kg232dn73x1e4z96ywnvjdbcdd8agwxe' },
  { key: 'm-science', group: 'finance', name: 'M Science', previousStorageId: 'kg2bjgqv3fvjty518f3cxrf0tn8aemn0' },
  { key: 'mt-bank', group: 'finance', name: 'M&T Bank', previousStorageId: 'kg24pkep12gxnzjf4km64re61n8aextq' },
]

const allPlacements = [...placementCatalog, ...unselectedPlacements]
const placementsByKey = new Map(allPlacements.map(placement => [placement.key, placement]))

export function normalizePlacementName(name: string) {
  return name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function getCatalogPlacement({ catalogKey, storageId, name }: {
  catalogKey?: string
  storageId?: string
  name: string
}) {
  if (catalogKey) return placementsByKey.get(catalogKey)
  const normalizedName = normalizePlacementName(name)
  return (storageId ? placementCatalog.find(entry => entry.previousStorageId === storageId) : undefined)
    ?? placementCatalog.find(entry => [entry.name, ...(entry.previousNames ?? [])]
      .some(candidate => normalizePlacementName(candidate) === normalizedName))
}

export function getPlacementGroup(key?: string, storageId?: string): PlacementGroup | undefined {
  if (key) return placementsByKey.get(key)?.group
  if (storageId) return placementCatalog.find(entry => entry.previousStorageId === storageId)?.group
}

export function getPlacementArtwork(key: string | undefined) {
  const placement = key ? placementsByKey.get(key) : undefined
  if (!placement) return null

  return { url: `/placements/${placement.key}.webp` }
}
