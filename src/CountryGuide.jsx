import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useRegistry } from './Atlas.jsx'
import { Climate, Comparison, Economy } from './CountryData.jsx'
import { FieldGallery } from './CountryActivities.jsx'
import { CountrySubjectImage } from './CountryMedia.jsx'
import { countryContext, displayCountryStat } from './country.js'

const photoKinds = { food: 'food', tourism: 'tourism', culture: 'traditions' }

function Sequence({items}) {
  return <ol className="atlas-flow">{items.map((value,n)=><li key={n} data-narration-content>{value}</li>)}</ol>
}

function Chapter({id, title, Heading, narration, children}) {
  const ref=useRef(null)
  return <section className="physics-section" ref={ref} id={'country-'+id}>
    <Heading narration={narration} narrationId={'country-'+id} targetRef={ref}>{title}</Heading>
    <div className="physics-section-body">{children}</div>
  </section>
}

export default function CountryGuide({fact, Heading, narration, onOpenImage, slots, flag, map, details}) {
  const p=fact.country_profile, i=p.identity
  const {data={}, points=[]}=p.guide
  const cities=points.filter(point=>point.climate?.months?.length===12 &&
    point.climate.months.every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(Number.isFinite)))
  const context=countryContext(p)
  const registry=useRegistry()
  function availableChapters(labels) {
    return labels.map(([key, title]) => [key, title, context.filter(item => item.topic === key)])
      .filter(([, , items]) => items.length > 0)
  }
  const local = availableChapters([
    ['tourism', 'Local experiences'], ['food', 'Food and drink'],
    ['culture', 'Living traditions'], ['practical', 'Visitor tips'],
  ])
  const affairs = availableChapters([
    ['government', 'Government'], ['relations', 'International ties'], ['challenges', 'Challenges'],
  ])
  const props={Heading,narration}
  const population=p.essentials.population
  useEffect(()=>{
    try {
      const visits=JSON.parse(localStorage.getItem('countryVisits'))
      if(Array.isArray(visits)) localStorage.setItem('countryVisits',JSON.stringify([i.iso2,...visits.filter(code=>code!==i.iso2)]))
    } catch { /* Optional device history can be unavailable. */ }
  },[i.iso2])
  const compare = Boolean(registry[i.iso2==='IN'?'JP':'IN'])
  const chapters = [
    ['essentials','Passport'], ['location','Map'],
    ...(cities.length ? [['climate','Climate']] : []),
    ['places','Places'], ...local, ['life','Daily life'], ['history','History'],
    ...affairs, ['world','Economy'], ['people','People'], ['surprises','Things to know'],
    ...(compare ? [['compare','Compare']] : []), ['check','Takeaways'],
  ]
  function renderContext(chapters) {
    return chapters.map(([key,title,items])=><Chapter {...props} key={key} id={key} title={title}>
      {items.map((item,index)=><div className="country-story country-illustrated-story" key={index}>
        <div>
          {item.title!==title && <h3 data-narration-content>{item.title}</h3>}
          <p data-narration-content>{item.explanation}</p>
        </div>
        {photoKinds[key] && <CountrySubjectImage fact={fact} kind={photoKinds[key]} index={item.index ?? index}
          subject={item.title} onOpenImage={onOpenImage}/>}
      </div>)}
    </Chapter>)
  }

  return <div className="physics-lesson country-profile atlas-reader">
    <nav className="lesson-links" aria-label="Country chapters">
      <Link to={'/atlas/?country='+i.iso2}>← Atlas</Link>
      {chapters.map(([id,title])=>
        <a key={id} href={'#country-'+id}>{title}</a>)}
    </nav>
    <div id="overview">
      <Chapter {...props} id="opening" title={'Meet '+i.name}>
        <p data-narration-content>{fact.summary || p.introduction.central_idea}</p>
        <p className="physics-goal" data-narration-content>{p.introduction.surprising_fact}</p>
        {slots.overview}
      </Chapter>
    </div>
    <Chapter {...props} id="essentials" title="Country passport">
      <dl className="country-essentials">{[
        ['Capital',i.capitals.join(', ')],['Currency',i.currencies.map(c=>c.name+' ('+c.code+')').join(', ')],
        ['Local names',i.local_names.join(' · ')],['Population',displayCountryStat(population)],
        ['Area',Number.isFinite(i.area_km2)?i.area_km2.toLocaleString()+' km²':null],['Listed languages',i.official_languages.join(', ')],
      ].map(([name,value])=><div key={name}><dt>{name}</dt><dd data-narration-content>{value||'Unavailable'}</dd></div>)}</dl>
      <p className="physics-note">Listed languages can have different legal roles.</p>
      {flag}
      <p data-narration-content>{p.essentials.time_zones.explanation}</p>
      {p.essentials.spoken_languages.map(language=><details key={language.name}><summary>{language.name} · {language.role.replaceAll('_',' ')}</summary>
        <p data-narration-content>{language.explanation}</p></details>)}
    </Chapter>
    <Chapter {...props} id="location" title="Find it in the world">
      {map}
      <p data-narration-content>{p.geography.location_explanation}</p>
      {slots.geography}
    </Chapter>
    {cities.length>0 && <Chapter {...props} id="climate" title="Climate by month">
      <Climate cities={cities}/>
    </Chapter>}
    <Chapter {...props} id="places" title="Landmarks and local places">
      {p.notable_places.map((place,n)=><div key={place.name} className="country-story country-illustrated-story">
        <div>
          <h3 data-narration-content>{place.name}</h3>
          <p className="physics-note" data-narration-content>{place.location}</p>
          <p data-narration-content>{place.explanation}</p>
          {place.example && <p data-narration-content>{place.example}</p>}
          <p data-narration-content>{place.why_it_matters}</p>
          {details(place)}
        </div>
        <CountrySubjectImage fact={fact} kind="places" index={n} subject={place.name} onOpenImage={onOpenImage}/>
      </div>)}
      {slots.places}
    </Chapter>
    {renderContext(local)}
    <Chapter {...props} id="life" title="Everyday life">{slots.life}</Chapter>
    <Chapter {...props} id="history" title="Turning points">{slots.history}</Chapter>
    {renderContext(affairs)}
    <Chapter {...props} id="world" title="How the economy works">
      {slots.world}
      <Economy data={data} registry={registry} identity={i}/>
    </Chapter>
    <Chapter {...props} id="people" title="People and contributions">
      {slots.people}
    </Chapter>
    <Chapter {...props} id="surprises" title="Things to know">
      {slots.surprises}{slots.misunderstandings}
    </Chapter>
    {compare && <Chapter {...props} id="compare" title="Compare countries">
      <Comparison registry={registry} identity={i} data={data}/>
    </Chapter>}
    <Chapter {...props} id="check" title="Key takeaways">
      <Sequence items={p.takeaways}/>
      <Link to={'/atlas/?country='+i.iso2}>Explore the atlas →</Link>
    </Chapter>
    <FieldGallery fact={fact}/>
  </div>
}
