import { OFFICIAL_EDITION_URL } from './constitution.js'

export function safeSourceUrl(value) {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  if (!/^https?:\/\//i.test(text) || /[\s\u0000-\u001f\u007f]/.test(text)) return ''
  try {
    const url = new URL(text)
    return url.hostname && !url.username && !url.password ? url.href : ''
  } catch { return '' }
}

export function sourceRecords(fact) {
  const records = []
  const ids = new Set()
  for (const source of Array.isArray(fact.sources) ? fact.sources : []) {
    if (!source || typeof source !== 'object' || typeof source.id !== 'string'
      || !source.id.trim() || ids.has(source.id) || typeof source.title !== 'string' || !source.title.trim()) continue
    ids.add(source.id)
    records.push({ ...source, url: safeSourceUrl(source.url) })
  }
  if (fact.article_type === 'constitution_lesson' && fact.constitution_lesson
    && !records.some(source => source.url === OFFICIAL_EDITION_URL)) {
    let id = 'official-constitutional-edition'
    while (ids.has(id)) id += '-edition'
    records.push({ id, title: 'Official Constitution of India — 2024 edition', url: OFFICIAL_EDITION_URL })
  }
  if (fact.article_type === 'country_profile') {
    const guide = fact.country_profile?.guide
    const references = [
      ['Country identity data — mledoze/countries (ODbL 1.0)', 'https://github.com/mledoze/countries'],
      ['Natural Earth locator map data', 'https://www.naturalearthdata.com/'],
      ['Flagpedia country flag assets', 'https://flagpedia.net/download/api'],
    ]
    if (guide) {
      references.push(['World Bank indicators', 'https://data.worldbank.org/'],
        ['Open-Meteo geocoding and time zones', 'https://open-meteo.com/en/docs/geocoding-api'])
      if (guide.points?.some(point => point.climate)) {
        references.push(['NASA POWER climate averages', 'https://power.larc.nasa.gov/'])
      }
      const trade = guide.data?.trade
      if (trade?.exports?.length || trade?.partners?.length) {
        references.push(['UN Comtrade export data', 'https://comtradeplus.un.org/'])
      }
      for (const link of Array.isArray(guide.references) ? guide.references : []) {
        const url = safeSourceUrl(link)
        if (url) references.push([url, url])
      }
    }
    for (const [title,url] of references) {
      if (records.some(source=>source.url===url)) continue
      let id=`country-data-${records.length}`
      while(ids.has(id))id+='-source'
      ids.add(id);records.push({id,title,url})
    }
  }
  return records
}

export function citedSources(sourceIds, sources) {
  const ids = new Set(Array.isArray(sourceIds) ? sourceIds : [])
  return sources.filter((source) => ids.has(source.id))
}

export function legacyReferences(fact) {
  const references = [
    ...(Array.isArray(fact.sources_or_references) ? fact.sources_or_references : []),
    ...(Array.isArray(fact.debunk_evidence) ? fact.debunk_evidence.map(item => item?.source) : []),
  ]
  return [...new Set(references.filter(source => typeof source === 'string' && source.trim()))]
}

export function legacyReferenceParts(text) {
  // Existing articles retain their original text; link only explicit URLs.
  return text.split(/(https?:\/\/[^\s<>"']+)/g).filter(Boolean).map((part) => {
    const match = part.match(/^(https?:\/\/.*?)([.,;!?)\]]*)$/)
    const url = match ? safeSourceUrl(match[1]) : ''
    return { text: part, url, label: url ? match[1] : part, suffix: url ? match[2] : '' }
  })
}
