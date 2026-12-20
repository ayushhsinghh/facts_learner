import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { World } from './Atlas.jsx'
import { Check } from './LearningReader.jsx'
import { countryGallery, countryScenes } from './country.js'
import { archiveUrl } from './navigation.js'
import PhotoCredit from './PhotoCredit.jsx'

function choices(registry, identity, flags) {
  const entries = Object.keys(registry).filter(code => {
    const [lat, lon] = registry[code].coordinates
    const [y, x] = identity.coordinates
    return code !== identity.iso2 && (flags || Math.hypot(lat-y,lon-x)>38)
  })
  // Rotate distractors per country and keep each quiz stable while reading.
  const seed = identity.iso2.charCodeAt(0)*31 + identity.iso2.charCodeAt(1) + Number(flags)
  entries.sort()
  entries.push(...entries.splice(0,seed % (entries.length || 1)))
  const rivals = entries.slice(0,1)
  const second = entries.find(code => {
    const [a,b] = registry[code].coordinates, [x,y] = registry[rivals[0]].coordinates
    return Math.hypot(a-x,b-y)>35
  })
  if(second) rivals.push(second)
  rivals.splice(identity.name.length%(rivals.length+1),0,identity.iso2)
  return rivals
}

function Challenge({ identity, registry, flags=false }) {
  const [answer,setAnswer] = useState('')
  const options = choices(registry,identity,flags)
  if(options.length<2) return null
  const index = options.indexOf(identity.iso2)+1
  const prompt = flags ? 'Which flag belongs to ' : 'Which marker locates '
  return <section className="atlas-challenge">
    <h3 data-narration-content>{flags?'2':'1'} / 6 · {prompt}{identity.name}?</h3>
    {!flags && <World registry={registry} highlights={options} quiz onPick={code=>{if(options.includes(code))setAnswer(code)}}/>}
    <div className="atlas-buttons">{options.map((code,n)=><button key={code} aria-pressed={answer===code} onClick={()=>setAnswer(code)}>
      {flags && <img src={'https://flagcdn.com/w160/'+code.toLowerCase()+'.png'} alt={'Flag option '+(n+1)}/>}
      {flags?'Flag':'Marker'} {n+1}
    </button>)}</div>
    {answer && <p role="status">{answer===identity.iso2?'Correct.':'That is '+registry[answer].name+'.'} {identity.name} is option {index}. <a href={flags?'#country-essentials':'#country-location'}>Review {flags?'the flag':'the map'}</a></p>}
  </section>
}

export function CountryChecks({profile, registry}) {
  return <>
    <Challenge identity={profile.identity} registry={registry}/>
    <Challenge identity={profile.identity} registry={registry} flags/>
    {profile.guide.learning.checks.map((item,n)=>
      <Check key={item.kind} item={item} total={6} number={n+3} review={'#country-'+item.review}/>)}
  </>
}

const categories = {
  food:/food|dish|market|cuisine|restaurant/i, cities:/city|cities|street|urban|skyline/i,
  architecture:/building|architecture|temple|church|mosque|castle/i, agriculture:/farm|rice|crop|agr[i]|field/i,
  wildlife:/wildlife|bird|animal/i, transport:/train|rail|road|car |transport|boat/i,
  festivals:/festival|parade|celebration/i, history:/histor|ancient|ruin|monument/i,
  landscapes:/mountain|coast|landscape|forest|lake|river|sea |beach/i,
}
function group(photo) {
  if (typeof photo.credit.visual_subject === 'string') return photo.credit.visual_subject
  const tags = [photo.credit.subject_kind,photo.credit.scene_query,photo.caption,photo.credit.title].join(' ')
  return Object.keys(categories).find(name=>categories[name].test(tags)) || 'everyday life'
}

export function FieldGallery({fact,locate,onOpenImage}) {
  const [filter,setFilter] = useState('All')
  const [position,setPosition] = useState(0)
  const dialog = useRef(null)
  const pool = [...countryScenes(fact),...countryGallery(fact).filter(image=>image.credit.subject_kind)]
  const photos = [...new Map(pool.map(image=>[image.url,image])).values()]
  if(!photos.length) return <p role="status">No photographs available yet.</p>
  const filtered = photos.filter(photo=>filter==='All'||group(photo)===filter)
  const current = position % Math.max(1,filtered.length)
  const image = filtered[current]
  const place = image && fact.country_profile.guide.points.find(p=>p.name===image.credit.entry_title)
  return <>
    <div className="atlas-buttons">{['All',...new Set(photos.map(group))].map(name=>
      <button key={name} aria-pressed={filter===name} onClick={()=>{setPosition(0);setFilter(name)}}>{name}</button>)}</div>
    {image && <>
      <button className="atlas-photo" onClick={()=>dialog.current.showModal()}><img src={image.url} alt={image.alt}/><span>Open gallery ↗</span></button>
      <dialog className="atlas-dialog" ref={dialog} aria-label="Country photographs">
        <button onClick={()=>dialog.current.close()}>Close</button>
        <img src={image.url} alt={image.alt}/>
        <p>{image.caption}</p><PhotoCredit credit={image.credit}/>
        {image.credit.observation && <p>{image.credit.observation}</p>}
        <Controls count={filtered.length} current={current} select={setPosition}/>
      </dialog>
      <Controls count={filtered.length} current={current} select={setPosition}/>
      <p>{image.caption}</p><PhotoCredit credit={image.credit}/>
      {image.credit.observation && <p data-narration-content>{image.credit.observation}</p>}
      {place && <button onClick={()=>locate({name:place.name,meaning:image.caption})}>Locate on map</button>}
      <button onClick={()=>onOpenImage(image)}>Inspect image</button>
    </>}
  </>
}

function Controls({count,current,select}) {
  return <div className="atlas-buttons">
    <button disabled={count<2} onClick={()=>select((current+count-1)%count)}>← Previous</button>
    <span aria-live="polite">{current+1} / {count}</span>
    <button disabled={count<2} onClick={()=>select((current+1)%count)}>Next →</button>
  </div>
}

export function NextLessons({fact,generate}) {
  return fact.country_profile.guide.learning.links.map((link,index)=><div key={index} className="atlas-next">
    <Link to={archiveUrl(link.category,link.topic)}>{link.topic} ↗</Link>
    <p data-narration-content>{link.objective}</p>
    {fact.content_hash && <button onClick={()=>generate({id:link.category,name:link.topic,related_from:fact.content_hash,link_index:index})}>
      Generate {link.category.replaceAll('_',' ')} lesson</button>}
  </div>)
}
