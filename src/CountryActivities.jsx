import { useRef, useState } from 'react'
import { countryGallery, countryScenes, countryText } from './country.js'
import PhotoCredit from './PhotoCredit.jsx'

const categories = {
  food:/food|dish|market|cuisine|restaurant/i, cities:/city|cities|street|urban|skyline/i,
  architecture:/building|architecture|temple|church|mosque|castle/i, agriculture:/farm|rice|crop|agr[i]|field/i,
  wildlife:/wildlife|bird|animal/i, transport:/train|rail|road|car |transport|boat/i,
  festivals:/festival|parade|celebration/i, history:/histor|ancient|ruin|monument/i,
  landscapes:/mountain|coast|landscape|forest|lake|river|sea |beach/i,
}
function group(photo) {
  const labels = {people:'people', places:'places', food:'food', tourism:'experiences',
    traditions:'traditions', culture:'everyday life', cities:'cities', products:'industry'}
  if (labels[photo.credit.subject_kind]) return labels[photo.credit.subject_kind]
  if (typeof photo.credit.visual_subject === 'string') return photo.credit.visual_subject
  const tags = [photo.credit.subject_kind,photo.credit.scene_query,photo.caption,photo.credit.title].join(' ')
  return Object.keys(categories).find(name=>categories[name].test(tags)) || 'everyday life'
}

export function FieldGallery({fact}) {
  const [filter,setFilter] = useState('All')
  const [position,setPosition] = useState(0)
  const dialog = useRef(null)
  const [failed,setFailed] = useState([])
  const pool = [...countryScenes(fact),...countryGallery(fact).filter(image=>image.credit.subject_kind)]
  const photos = [...new Map(pool.map(image=>[image.url,image])).values()].filter(photo=>!failed.includes(photo.url))
  if(!photos.length) return null
  const filtered = photos.filter(photo=>filter==='All'||group(photo)===filter)
  const current = position % Math.max(1,filtered.length)
  const image = filtered[current]
  const observation = countryText(image?.credit.observation)
  function skipBroken() {
    dialog.current?.close()
    setFailed(values=>[...values,image.url])
    setFilter('All')
    setPosition(0)
  }
  return <section className="physics-section" id="country-photographs" aria-roledescription="carousel" aria-label="Country photographs">
    <h2>{fact.country_profile.identity.name} in pictures</h2>
    <div className="atlas-buttons">{['All',...new Set(photos.map(group))].map(name=>
      <button key={name} aria-pressed={filter===name} onClick={()=>{setPosition(0);setFilter(name)}}>{name}</button>)}</div>
    {image && <>
      <button className="atlas-photo" onClick={()=>dialog.current.showModal()}><img src={image.url} alt={image.alt} onError={skipBroken}/><span>Open gallery ↗</span></button>
      <dialog className="atlas-dialog" ref={dialog} aria-label="Country photographs">
        <button onClick={()=>dialog.current.close()}>Close</button>
        <img src={image.url} alt={image.alt} onError={skipBroken}/>
        <p>{image.caption}</p><PhotoCredit credit={image.credit}/>
        {observation && <p>{observation}</p>}
        <Controls count={filtered.length} current={current} select={setPosition}/>
      </dialog>
      <Controls count={filtered.length} current={current} select={setPosition}/>
      <p>{image.caption}</p><PhotoCredit credit={image.credit}/>
      {observation && <p data-narration-content>{observation}</p>}
    </>}
  </section>
}

function Controls({count,current,select}) {
  return <div className="atlas-buttons">
    <button disabled={count<2} onClick={()=>select((current+count-1)%count)}>← Previous</button>
    <span aria-live="polite">{current+1} / {count}</span>
    <button disabled={count<2} onClick={()=>select((current+1)%count)}>Next →</button>
  </div>
}
