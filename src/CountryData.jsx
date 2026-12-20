import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { comparisonData } from './api.js'
import { World } from './Atlas.jsx'

const format = (n, unit='') => Number.isFinite(n) ? n.toLocaleString(undefined,{maximumFractionDigits:2}) + unit : 'Unavailable'
const months = 'January February March April May June July August September October November December'.split(' ')

function Clock({ zone }) {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])
  try {
    return now.toLocaleTimeString([], {timeZone:zone, hour:'2-digit',minute:'2-digit',timeZoneName:'short'})
  } catch { return 'Unavailable' }
}

export function Comparison({ identity, data, registry }) {
  const [code, setCode] = useState(identity.iso2 === 'IN' ? 'JP' : 'IN')
  const [other, setOther] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    setOther(null)
    comparisonData(code, controller.signal).then(value => {
      if (!controller.signal.aborted) setOther(value)
    }).catch(() => { if (!controller.signal.aborted) setOther({}) })
    return () => controller.abort()
  }, [code])
  const peer = registry[code]
  if (!peer) return null
  const common = [
    ['Capital', i => i.capitals.join(', ')], ['Currency', i => i.currencies.map(c=>c.name).join(', ')],
    ['Region', i => i.subregion || i.region], ['Area', i => format(i.area_km2,' km²')],
    ['Listed languages', i => i.official_languages.join(', ')],
    ['Capital time', (_, d) => d?.capital?.zone && <Clock zone={d.capital.zone}/>],
    ...[['Population','population'],['Urban share','urban'],['GDP growth','growth'],['Services share of GDP','services']].map(([label,key]) =>
      [label, (_,d) => {
        const row = d?.indicators?.[key]?.[0]
        return row && format(row.value,key==='population'?'':'%') + ' ('+row.year+')'
      }]),
  ]
  return <>
    <label>Compare with <select value={code} onChange={e=>setCode(e.target.value)}>
      {Object.keys(registry).filter(id=>id!==identity.iso2).sort((a,b)=>registry[a].name.localeCompare(registry[b].name))
        .map(id=><option key={id} value={id}>{registry[id].name}</option>)}
    </select></label>
    <table className="atlas-table"><thead><tr><th>Measure</th><th>{identity.name}</th><th>{peer.name}</th></tr></thead>
      <tbody>{common.map(([label, render])=><tr key={label}><th scope="row">{label}</th>
        <td>{render(identity,data)||'—'}</td><td>{render(peer,other)||(other?'—':'…')}</td></tr>)}</tbody>
    </table>
    <p className="physics-note">Your time <Clock/> · Country registry and World Bank. Reporting years can differ. A dash means the figure is unavailable.</p>
    <Link to={'/atlas/?country='+code}>Explore {peer.name} →</Link>
  </>
}

export function Climate({ cities }) {
  const [index,setIndex] = useState(0)
  const [month,setMonth] = useState(new Date().getMonth())
  const city = cities[index]
  const [temperature,rain] = city?.climate.months[month] || []
  return <div className="atlas-climate">
    <label>Month <select value={month} onChange={e=>setMonth(+e.target.value)}>
      {months.map((name,n)=><option key={name} value={n}>{name}</option>)}
    </select></label>
      <label>Climate location <select value={index} onChange={e=>setIndex(+e.target.value)}>
        {cities.map((p,n)=><option key={p.id} value={n}>{p.name}</option>)}
      </select></label>
      <p aria-live="polite">{months[month]} near {city.name} · {format(temperature,' °C')} · {format(rain,' mm/day')} precipitation</p>
      <div className="atlas-rain">{city.climate.months.map(([,mm],n)=>
        <button key={n} title={months[n]+' · '+mm+' mm/day'} aria-label={months[n]+' precipitation '+mm+' mm/day'}
          aria-pressed={month===n} onClick={()=>setMonth(n)}>
          <span style={{height:Math.max(1,mm/Math.max(0.01,...city.climate.months.map(item=>item[1]))*95)}}/>{months[n].slice(0,3)}
        </button>)}</div>
      <small>NASA POWER · {city.climate.period}. Monthly averages at this location, in millimetres per day.</small>

  </div>
}

function Bars({items,unit}) {
  const max = Math.max(1,...items.map(row=>Math.abs(row.value)))
  return <dl className="atlas-bars">{items.map(row=><div key={row.label}>
    <dt>{row.label}</dt><dd>{format(row.value,unit)}
      <span style={{width:Math.abs(row.value)/max*100+'%'}}/></dd>
  </div>)}</dl>
}

export function Economy({ data, registry, identity }) {
  const series = data.indicators || {}
  const trade = data.trade
  const sectors = ['agriculture','industry','services'].flatMap(key=>{
    const record = series[key]?.[0]
    return record ? [{label:key+' · '+record.year,value:record.value}] : []
  })
  if (!sectors.length && !series.growth?.length && !trade?.exports?.length && !trade?.partners?.length) return null
  return <>
    {sectors.length>0 && <><h3>Value added as a share of GDP</h3><Bars items={sectors} unit="%"/></>}
    {series.growth && <details className="physics-details"><summary>Annual change in real GDP</summary>
      <Bars items={series.growth.map(item=>({...item,label:item.year}))} unit="%"/></details>}
    {trade?.exports?.length>0 && <><h3>Leading goods exports · {trade.year}</h3><Bars items={trade.exports} unit=" USD"/></>}
    {trade?.partners?.length>0 && <><h3>Export destinations · {trade.year}</h3>
      <World registry={registry} origin={identity.iso2} active={identity.iso2} highlights={trade.partners.map(p=>p.label)}/>
      <Bars items={trade.partners.map(p=>({...p,label:registry[p.label]?.name||p.label}))} unit=" USD"/></>}
    <p className="physics-note">Available series from <a href="https://data.worldbank.org/">World Bank</a> and <a href="https://comtradeplus.un.org/">UN Comtrade</a> · Retrieved {data.retrieved}. Trade lines connect markets, not shipping routes.</p>
  </>
}
