import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRegistry } from './Atlas.jsx'
import { Climate, Comparison, Economy } from './CountryData.jsx'
import { FieldGallery } from './CountryActivities.jsx'
import { CountrySubjectImage } from './CountryMedia.jsx'
import { safeSourceUrl } from './evidence.js'
import { countryContext, displayCountryStat } from './country.js'

function Sequence({items}) {
  return <ol className="atlas-flow">{items.map((value,n)=><li key={n} data-narration-content>{value}</li>)}</ol>
}

function Chapter({id, title, Heading, narration, children, citations, sources}) {
  const ids = new Set((citations[id] || []).flatMap(row=>row.source_ids || []))
  const references = sources.filter(source=>ids.has(source.id) && safeSourceUrl(source.url))
  const ref=useRef(null)
  return <section className="physics-section" ref={ref} id={'country-'+id}>
    <Heading narration={narration} narrationId={'country-'+id} targetRef={ref}>{title}</Heading>
    <div className="physics-section-body">{children}
      {references.length>0 && <details><summary>Chapter sources</summary>
        {references.map(source=><p key={source.id}><a href={safeSourceUrl(source.url)}>{source.title || source.url}</a></p>)}
      </details>}
    </div>
  </section>
}

export default function CountryGuide({fact, Heading, narration, onOpenImage, slots, flag, map, details}) {
  const p=fact.country_profile, i=p.identity
  const {data={}, points=[]}=p.guide
  const cities=points.filter(point=>point.climate?.months?.length===12 &&
    point.climate.months.every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(Number.isFinite)))
  const context=countryContext(p)
  const [depth,setDepth]=useState('Understand')
  const registry=useRegistry()
  const deep=depth==='Explore Deeply'
  const quick=depth==='Quick Passport'
  const citations = {
    opening:[p.introduction], location:[p.geography],
    essentials:[p.flag,p.essentials.population,p.essentials.time_zones,...p.essentials.spoken_languages],
    history:p.history_milestones, life:p.everyday_life,
    world:[...p.global_contributions,...p.products_and_industries],
    places:p.notable_places, people:p.notable_people, surprises:[...p.common_misunderstandings,...p.surprising_facts],
  }
  const extras = [['government','Government'],['culture','Culture'],['food','Food'],['challenges','Challenges']]
    .filter(([key])=>{
      citations[key]=context.filter(item=>item.topic===key)
      return citations[key].length>0
    })
  const props={Heading,narration,citations,sources:fact.sources || []}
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
    ...(!quick ? [
      ...(cities.length ? [['climate','Climate']] : []),
      ['history','History'], ['life','Daily life'], ...extras, ['world','Economy'],
      ['places','Places'], ['people','People'], ['surprises','Perspectives'],
    ] : []),
    ...(compare ? [['compare','Compare']] : []), ['check','Takeaways'],
  ]
  return <div className="physics-lesson country-profile atlas-reader">
    <div className="lesson-depth" role="group" aria-label="Reading depth">
      {['Quick Passport','Understand','Explore Deeply'].map(name=><button key={name}
        aria-pressed={depth===name} onClick={()=>{narration.stop?.();setDepth(name)}}>{name}</button>)}
    </div>
    <nav className="lesson-links" aria-label="Country chapters">
      <Link to={'/atlas/?country='+i.iso2}>← Atlas</Link>
      {chapters.map(([id,title])=>
        <a key={id} href={'#country-'+id}>{title}</a>)}
    </nav>
    <div id="overview">
      <Chapter {...props} id="opening" title={'Meet '+i.name}>
        <p data-narration-content>{quick ? p.introduction.central_idea : fact.summary}</p>
        {!quick && <p className="physics-goal" data-narration-content>{p.introduction.surprising_fact}</p>}
        {deep && slots.overview}
      </Chapter>
    </div>
    <Chapter {...props} id="essentials" title="Country passport">
      <dl className="country-essentials">{[
        ['Capital',i.capitals.join(', ')],['Currency',i.currencies.map(c=>c.name+' ('+c.code+')').join(', ')],
        ['Local names',i.local_names.join(' · ')],['Population',displayCountryStat(population)],
        ['Area',Number.isFinite(i.area_km2)?i.area_km2.toLocaleString()+' km²':null],['Listed languages',i.official_languages.join(', ')],
      ].map(([name,value])=><div key={name}><dt>{name}</dt><dd data-narration-content>{value||'Unavailable'}</dd></div>)}</dl>
      <p className="physics-note">Registry snapshot · {p.data_context?.snapshot_date}. {population.scope}. Listed languages can have different legal roles.</p>
      {flag}
      {!quick && <>
        <p data-narration-content>{p.essentials.time_zones.explanation}</p>
        {p.essentials.spoken_languages.map(language=><details key={language.name}><summary>{language.name} · {language.role.replaceAll('_',' ')}</summary>
          <p data-narration-content>{language.explanation}</p></details>)}
      </>}
    </Chapter>
    <Chapter {...props} id="location" title="Find it in the world">
      {map}
      <p data-narration-content>{p.geography.location_explanation}</p>
      {deep && slots.geography}
    </Chapter>
    {!quick && <>
      {cities.length>0 && <Chapter {...props} id="climate" title="Climate by month">
        <Climate cities={cities}/>
      </Chapter>}
      <Chapter {...props} id="history" title="Turning points">{slots.history}</Chapter>
      <Chapter {...props} id="life" title="Everyday life">
        {deep ? slots.life : p.everyday_life.map(item=><div key={item.title}>
          <h3 data-narration-content>{item.title}</h3>
          <p data-narration-content>{item.explanation}</p>
        </div>)}
      </Chapter>
      {extras.map(([key,title])=><Chapter {...props} key={key} id={key} title={title}>
        {citations[key].map((item,index)=><div className="country-story country-illustrated-story" key={index}>
          <div>
            {item.title!==title && <h3 data-narration-content>{item.title}</h3>}
            <p data-narration-content>{item.explanation}</p>
          </div>
          {key==='food' && <CountrySubjectImage fact={fact} kind="food" index={item.index ?? index}
            subject={item.title} onOpenImage={onOpenImage}/>}
        </div>)}
      </Chapter>)}
      <Chapter {...props} id="world" title="How the economy works">
        {deep ? slots.world : p.products_and_industries.map(item=><div key={item.title}>
          <h3 data-narration-content>{item.title}</h3><p data-narration-content>{item.explanation}</p>
        </div>)}
        <Economy data={data} registry={registry} identity={i}/>
      </Chapter>
      <Chapter {...props} id="places" title="Places worth understanding">
        {p.notable_places.map((place,n)=><div key={place.name} className="country-story country-illustrated-story">
          <div>
            <h3 data-narration-content>{place.name}</h3>
            <p data-narration-content>{place.explanation}</p>
            {deep && <><p data-narration-content>{place.why_it_matters}</p>{details(place)}</>}
          </div>
          <CountrySubjectImage fact={fact} kind="places" index={n} subject={place.name} onOpenImage={onOpenImage}/>
        </div>)}
        {deep && slots.places}
        <FieldGallery fact={fact}/>
      </Chapter>
      <Chapter {...props} id="people" title="People and contributions">
        {deep ? slots.people : p.notable_people.map(person=><p data-narration-content key={person.name}><strong>{person.name}</strong> · {person.contribution}</p>)}
      </Chapter>
      <Chapter {...props} id="surprises" title="A closer look">
        {slots.misunderstandings}{deep && slots.surprises}
      </Chapter>
    </>}
    {compare && <Chapter {...props} id="compare" title="Compare countries">
      <Comparison registry={registry} identity={i} data={data}/>
    </Chapter>}
    <Chapter {...props} id="check" title="Key takeaways">
      <Sequence items={p.takeaways}/>
      <Link to={'/atlas/?country='+i.iso2}>Explore the atlas →</Link>
    </Chapter>
  </div>
}
