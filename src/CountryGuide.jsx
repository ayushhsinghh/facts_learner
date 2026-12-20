import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRegistry } from './Atlas.jsx'
import { Climate, Comparison, Economy, Journey } from './CountryData.jsx'
import { CountryChecks, FieldGallery, NextLessons } from './CountryActivities.jsx'
import { CountrySubjectImage } from './CountryMedia.jsx'
import { archiveUrl } from './navigation.js'
import { safeSourceUrl } from './evidence.js'
import { displayCountryStat } from './country.js'

function Lines({ value }) {
  return Object.entries(value).map(([key, description])=>typeof description === 'string' &&
    <div className="atlas-line" key={key}>
      <h4 data-narration-content>{key.replaceAll('_',' ')}</h4><p data-narration-content>{description}</p>
    </div>)
}

function Sequence({items}) {
  return <ol className="atlas-flow">{items.map((value,n)=><li key={n} data-narration-content>{value}</li>)}</ol>
}

function Timeline({profile}) {
  const [step,setStep] = useState(0)
  const events = profile.history_milestones
  return <>
    <div className="atlas-buttons">{events.map((e,n)=><button key={n} aria-pressed={n===step} onClick={()=>setStep(n)}>{e.date_label}</button>)}</div>
    <div aria-live="polite"><h3 data-narration-content>{events[step].event}</h3><p data-narration-content>{events[step].significance}</p></div>
    <Link to={archiveUrl('history',events[step].event)}>Find history lessons →</Link>
  </>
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

export default function CountryGuide({fact, Heading, narration, generate, onOpenImage, slots, flag, map, details}) {
  const p=fact.country_profile, i=p.identity
  const {land,society,learning,data}=p.guide
  const [depth,setDepth]=useState('Understand')
  const [guess,setGuess]=useState('')
  const [selected,setSelected]=useState(null)
  const registry=useRegistry()
  const deep=depth==='Explore Deeply'
  const quick=depth==='Quick Passport'
  const citations = {
    location:land.locations, essentials:[land.identity,...land.flag_parts,p.essentials.population],
    land:land.connections, climate:[land.environment,...land.seasons], history:p.history_milestones,
    government:[society.government], life:society.daily_life, culture:society.culture,
    food:society.food, world:[society.economy], places:p.notable_places, people:p.notable_people,
    compare:[society.india], challenges:society.challenges,
  }
  const props={Heading,narration,citations,sources:fact.sources || []}
  const population=p.essentials.population
  useEffect(()=>{
    try {
      const visits=JSON.parse(localStorage.getItem('countryVisits'))
      if(Array.isArray(visits)) localStorage.setItem('countryVisits',JSON.stringify([i.iso2,...visits.filter(code=>code!==i.iso2)]))
    } catch { /* Optional device history can be unavailable. */ }
  },[i.iso2])
  function locate(place){
    setSelected({...place,layer:p.notable_places.some(item=>item.name===place.name)?'places':'cities'})
    document.getElementById('journey')?.scrollIntoView()
  }
  const chapters = [
    ['location','Map'],['essentials','Identity'],['land','Geography'],['climate','Climate'],
    ['history','History'],['government','Government'],['life','Daily life'],['culture','Culture'],
    ['food','Food'],['world','Economy'],['places','Places'],['people','People'],
    ['compare','Compare'],['challenges','Challenges'],['check','Review'],
  ]
  return <div className="physics-lesson country-profile atlas-reader">
    <div className="lesson-depth" role="group" aria-label="Reading depth">
      {['Quick Passport','Understand','Explore Deeply'].map(name=><button key={name}
        aria-pressed={depth===name} onClick={()=>{narration.stop?.();setDepth(name)}}>{name}</button>)}
    </div>
    <nav className="lesson-links" aria-label="Country chapters">
      <Link to={'/atlas/?country='+i.iso2}>← Atlas</Link>
      {chapters.filter(([id])=>!quick||['location','essentials','compare'].includes(id)).map(([id,title])=>
        <a key={id} href={'#country-'+id}>{title}</a>)}
    </nav>
    <div id="overview">
      <Chapter {...props} id="opening" title={learning.question}>
        <p className="physics-goal" data-narration-content>{p.introduction.surprising_fact}</p>
        {!quick && <>
          <p data-narration-content>{fact.summary}</p>
          <ul>{p.introduction.learning_goals.map(goal=><li key={goal} data-narration-content>{goal}</li>)}</ul>
          <div className="lesson-prediction"><label><span data-narration-content>{learning.prediction}</span>
            <textarea rows="2" value={guess} onChange={e=>setGuess(e.target.value)} placeholder="Your prediction (optional)"/>
          </label><a href="#country-check">Jump to the answer</a></div>
          {slots.overview}
        </>}
        {quick && <><p data-narration-content>{p.introduction.central_idea}</p><Sequence items={learning.passport}/></>}
      </Chapter>
    </div>
    <Chapter {...props} id="location" title="Find it in the world">
      {map}<p data-narration-content>{p.geography.location_explanation}</p>
      {!quick && <Journey profile={p} registry={registry} selected={selected} onSelect={setSelected}/>}
    </Chapter>
    <Chapter {...props} id="essentials" title="Country passport">
      <dl className="country-essentials">{[
        ['Capital',i.capitals.join(', ')],['Currency',i.currencies.map(c=>c.name+' ('+c.code+')').join(', ')],
        ['Local names',i.local_names.join(' · ')],['Population',displayCountryStat(population)],
        ['Area',Number.isFinite(i.area_km2)?i.area_km2.toLocaleString()+' km²':null],['Listed languages',i.official_languages.join(', ')],
      ].map(([name,value])=><div key={name}><dt>{name}</dt><dd data-narration-content>{value||'Unavailable'}</dd></div>)}</dl>
      <p className="physics-note">Registry snapshot · {p.data_context?.snapshot_date}. {population.scope}. Listed languages can have different legal roles.</p>
      {flag}
      {!quick && <>
        {land.flag_parts.map(part=><details key={part.element}><summary>{part.element}</summary><p data-narration-content>{part.meaning}</p></details>)}
        <p data-narration-content>{p.essentials.time_zones.explanation}</p>
        {p.essentials.spoken_languages.map(language=><details key={language.name}><summary>{language.name} · {language.role.replaceAll('_',' ')}</summary>
          <p data-narration-content>{language.explanation}</p></details>)}
        {deep && <Lines value={land.identity}/>}
      </>}
    </Chapter>
    {!quick && <>
      <Chapter {...props} id="land" title="How the landscape shapes life">
        {land.connections.map(item=><div key={item.feature}><h3 data-narration-content>{item.feature}</h3>
          <p data-narration-content>{item.effect} {item.human_factor}</p></div>)}
        {deep && slots.geography}
      </Chapter>
      <Chapter {...props} id="climate" title="A year in the landscape">
        <Climate guide={p.guide}/>{deep && <Lines value={land.environment}/>}
      </Chapter>
      <Chapter {...props} id="history" title="Turning points"><Timeline profile={p}/>{deep && slots.history}</Chapter>
      <Chapter {...props} id="government" title="Who makes decisions?">
        <p data-narration-content>{society.government.system}</p><Sequence items={society.law_steps}/>
        {deep && <Lines value={{...society.government,system:null}}/>}
      </Chapter>
      <Chapter {...props} id="life" title="A day in two settings">
        {society.daily_life.map((part,n)=><details key={n} open={n===0||deep}><summary>{part.time}</summary>
          <Lines value={{city:part.city,rural:part.rural}}/></details>)}
        {deep && slots.life}
      </Chapter>
      <Chapter {...props} id="culture" title="Living traditions">
        {society.culture.map(row=><div key={row.practice}><h3 data-narration-content>{row.practice}</h3>
          <p data-narration-content>{row.meaning}</p>{deep && <Lines value={{origins:row.origins,regional_variation:row.regional_variation,today:row.today}}/>}</div>)}
      </Chapter>
      <Chapter {...props} id="food" title="At the table">
        {society.food.map((dish,index)=><div className="country-story country-illustrated-story" key={dish.name}>
          <div><h3 data-narration-content>{dish.name}</h3><p data-narration-content>{dish.region} · {dish.ingredients}</p>
            {deep && <p data-narration-content>{dish.technique} {dish.influences}</p>}
            <Link to={archiveUrl('food',dish.name)}>Explore {dish.name} →</Link></div>
          <CountrySubjectImage fact={fact} kind="food" index={index} subject={dish.name} onOpenImage={onOpenImage}/>
        </div>)}
      </Chapter>
      <Chapter {...props} id="world" title="How the economy works">
        <p data-narration-content>{society.economy.income}</p><Sequence items={society.industry_steps}/>
        {deep && <><Lines value={{...society.economy,income:null}}/><Economy data={data} registry={registry} identity={i}/>{slots.world}</>}
      </Chapter>
      <Chapter {...props} id="places" title="A journey through the country">
        {p.notable_places.map((place,n)=><div key={place.name} className="country-story">
          <button onClick={()=>locate({name:place.name,meaning:place.explanation})}>{place.name} · Locate ↗</button>
          <p data-narration-content>{place.why_it_matters}</p>
          {deep && <><p data-narration-content>{place.location} · {place.explanation}</p>
            <CountrySubjectImage fact={fact} kind="places" index={n} subject={place.photo_subject||place.name} onOpenImage={onOpenImage}/>
            {details(place)}</>}
        </div>)}
        {deep && slots.places}
        <FieldGallery fact={fact} locate={locate} onOpenImage={onOpenImage}/>
      </Chapter>
      <Chapter {...props} id="people" title="People and contributions">
        {deep ? slots.people : p.notable_people.map(person=><p data-narration-content key={person.name}><strong>{person.name}</strong> · {person.contribution}</p>)}
      </Chapter>
    </>}
    <Chapter {...props} id="compare" title="Compare countries">
      <Comparison registry={registry} identity={i} data={data}/>
      {deep && <><h3>{i.iso2==='IN'?'India across regions and borders':'Connections with India'}</h3><Lines value={society.india}/></>}
    </Chapter>
    {!quick && <>
      <Chapter {...props} id="challenges" title="Beyond first impressions">
        {society.challenges.map(row=><div key={row.issue}><h3 data-narration-content>{row.issue}</h3>
          <p data-narration-content>{row.causes} {row.impact}</p>{deep && <p data-narration-content>{row.responses} {row.limits}</p>}</div>)}
        {slots.misunderstandings}{deep && slots.surprises}
      </Chapter>
      <Chapter {...props} id="check" title={learning.question}>
        {guess.trim() && <blockquote><strong>Your prediction</strong><p>{guess}</p></blockquote>}
        <p className="physics-goal" data-narration-content>{learning.answer}</p>
        <CountryChecks profile={p} registry={registry}/>
        <Sequence items={p.takeaways}/>
        {deep && <Sequence items={p.curiosity_questions}/>}
      </Chapter>
    </>}
    <Chapter {...props} id="next" title="Follow a connection">
      <NextLessons fact={fact} generate={generate}/>
      {p.guide.references.length>0 && <details><summary>Background reading</summary>
        {p.guide.references.map(url=><p key={url}><a href={url}>{decodeURIComponent(url.split('/').pop()).replaceAll('_',' ')}</a></p>)}</details>}
    </Chapter>
  </div>
}
