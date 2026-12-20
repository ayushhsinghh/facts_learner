import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { atlasProfiles } from './api.js'
import { factUrl } from './navigation.js'
import { mapPath, mapPoint } from './country.js'
import './atlas.css'

export function useRegistry() {
  const [registry, setRegistry] = useState({})
  useEffect(() => {
    const controller = new AbortController()
    fetch('/maps/country-data.json', { signal:controller.signal })
      .then(response => response.json()).then(setRegistry).catch(() => {})
    return () => controller.abort()
  }, [])
  return registry
}

export function World({ registry, active, onPick, highlights = [], quiz = false, origin }) {
  const [features, setFeatures] = useState([])
  useEffect(() => {
    const controller = new AbortController()
    fetch('/maps/countries.geojson', { signal: controller.signal })
      .then(response => response.json()).then(data => setFeatures(data.features)).catch(() => {})
    return () => controller.abort()
  }, [])
  const shapes = useMemo(() => features.map(feature => ({
    code: feature.properties.code, path: mapPath(feature.geometry),
  })), [features])
  const point = code => mapPoint(...registry[code].coordinates.slice().reverse())
  if (!features.length) return <p className="physics-note">Map unavailable or loading. Use the country names below.</p>
  return <svg className="atlas-world" viewBox="0 0 360 180" role="img" aria-label={quiz ? 'Select a location on the world map' : 'World map. Choose a country here or by name below.'}>
    {shapes.map(({code, path}, index) => <path key={index} d={path}
      className={code === active ? 'selected' : highlights.includes(code) ? 'highlight' : ''}
      onClick={registry[code] && onPick ? () => onPick(code) : undefined}>
      {!quiz && <title>{registry[code]?.name}</title>}
    </path>)}
    {origin && registry[origin] && highlights.filter(code => registry[code]).map(code => {
      const [x,y] = point(origin), [a,b] = point(code)
      const end = a + Math.round((x - a) / 360) * 360
      return [-360,0,360].map(offset => <line key={code+offset} x1={x+offset} y1={y} x2={end+offset} y2={b}/>)
    })}
    {(quiz ? highlights : [active]).filter(code => registry[code]).map((code, index) => {
      const [x,y] = point(code)
      return <g key={code} onClick={() => onPick?.(code)} transform={`translate(${x} ${y})`}>
        <circle r={quiz ? 4 : 1.8}/>{quiz && <text textAnchor="middle" y="1.5">{index+1}</text>}
      </g>
    })}
  </svg>
}

export default function Atlas({ generate }) {
  const registry = useRegistry()
  const [params, setParams] = useSearchParams()
  const [profiles, setProfiles] = useState({})
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [region, setRegion] = useState('')
  const [progress, setProgress] = useState(() => {
    try {
      const visits = JSON.parse(localStorage.getItem('countryVisits'))
      return Array.isArray(visits) ? visits.filter(id => typeof id === 'string') : null
    } catch { return null }
  })
  const code = (params.get('country') || '').toUpperCase()
  const current = registry[code]
  const available = profiles[code]
  const codes = Object.keys(registry).sort((a,b) => registry[a].name.localeCompare(registry[b].name))
  const matching = codes.filter(id => {
    const country = registry[id]
    return (!region || country.region === region) && [id, country.iso3, country.name, country.official_name, ...country.local_names]
      .some(name => name.toLowerCase().includes(search.trim().toLowerCase()))
  })
  const choose = id => setParams({country:id}, {replace:true})
  useEffect(() => {
    const controller = new AbortController()
    atlasProfiles(controller.signal).then(setProfiles).catch(() => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [])
  function surprise() {
    const pool = matching.filter(id => !profiles[id])
    const options = pool.length ? pool : matching
    choose(options[Math.floor(Math.random()*options.length)])
  }
  function toggleProgress() {
    try {
      if (progress) localStorage.removeItem('countryVisits')
      else localStorage.setItem('countryVisits', '[]')
      setProgress(progress ? null : [])
    } catch { setError(true) }
  }
  const neighbours = current && codes.filter(id => current.neighbours.includes(registry[id].iso3))
  return <main className="atlas">
    <Link to="/">← The Curiosity Archive</Link>
    <h1>Explore the world</h1>
    <div className="atlas-tools">
      <input type="search" aria-label="Search countries" placeholder="Search countries and territories" value={search}
        onChange={event => setSearch(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && matching.length) choose(matching[0]) }}/>
      <select aria-label="Region" value={region} onChange={event => setRegion(event.target.value)}>
        <option value="">All regions</option>
        {[...new Set(codes.map(id => registry[id].region))].sort().map(name => <option key={name}>{name}</option>)}
      </select>
      <button disabled={!matching.length} onClick={surprise}>Surprise me</button>
    </div>
    {error && <p role="status">Some saved data is unavailable. You can still browse the map.</p>}
    <div className="atlas-spread">
      <World registry={registry} active={code} onPick={choose} highlights={matching.length < codes.length ? matching : Object.keys(profiles)}/>
      <aside aria-live="polite">
        {current ? <>
          <small>{current.subregion || current.region}</small>
          <h2>{current.name}</h2>
          <p>{current.capitals.join(' · ')}</p>
          {available && <Link className="atlas-open" to={factUrl({...available,category:'country'})} state={{from:'/atlas/'}}>Open profile →</Link>}
          {!available?.version && <button onClick={() => generate({id:'country', name:current.name, country_code:code})}>
            {available ? 'Generate expanded guide' : 'Create country guide'}</button>}
          {neighbours.length > 0 && <><h3>Land neighbours</h3>{neighbours.map(id => <button className="atlas-text" key={id} onClick={() => choose(id)}>{registry[id].name}</button>)}</>}
        </> : <>
          <h2>Where would you like to go?</h2>
          <p>Choose a place on the map or in the index. Highlighted countries have archived profiles when no filters are active.</p>
        </>}
      </aside>
    </div>
    <details className="atlas-progress"><summary>{progress ? `${progress.length} of ${codes.length} explored on this device` : 'Optional exploration history'}</summary>
      <button onClick={toggleProgress}>{progress ? 'Clear history and turn off' : 'Remember visits on this device'}</button>
      {progress?.slice(0,10).map(id => registry[id] && <button key={id} onClick={() => choose(id)}>{registry[id].name}</button>)}
    </details>
    <h2>{matching.length} countries and territories</h2>
    <div className="atlas-index">{matching.map(id => <button key={id} aria-pressed={code===id}
      onClick={() => { choose(id); document.querySelector('.atlas-spread').scrollIntoView() }}>
      {registry[id].name} {profiles[id] && <span aria-label="Archived">↗</span>}
    </button>)}</div>
  </main>
}
