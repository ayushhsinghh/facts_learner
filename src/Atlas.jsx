import { useEffect, useMemo, useState } from 'react'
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

export function World({ registry, active, highlights = [], origin }) {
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
  return <svg className="atlas-world" viewBox="0 0 360 180" role="img" aria-label="Export destinations on the world map">
    {shapes.map(({code, path}, index) => <path key={index} d={path}
      className={code === active ? 'selected' : highlights.includes(code) ? 'highlight' : ''}>
      <title>{registry[code]?.name}</title>
    </path>)}
    {origin && registry[origin] && highlights.filter(code => registry[code]).map(code => {
      const [x,y] = point(origin), [a,b] = point(code)
      const end = a + Math.round((x - a) / 360) * 360
      return [-360,0,360].map(offset => <line key={code+offset} x1={x+offset} y1={y} x2={end+offset} y2={b}/>)
    })}
    {registry[active] && <circle cx={point(active)[0]} cy={point(active)[1]} r="1.8"/>}
  </svg>
}
