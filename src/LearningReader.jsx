import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { archiveUrl } from './navigation.js'
import './learning.css'

const chapterLinks = {
  physics: [['physics-explanation', 'Why it happens'], ['physics-example', 'Worked example'], ['physics-limits', 'Limits']],
  economics: [['economics-mechanism', 'Follow the change'], ['economics-example', 'Worked example'], ['economics-limits', 'Limits']],
  history: [['history-causes', 'Causes'], ['history-chronology', 'Chronology'], ['history-evidence', 'Evidence'], ['history-consequences', 'Consequences']],
  digital_myths: [['myth-truth', 'Claim and finding']],
}
const text = value => typeof value === 'string' && value.trim().length > 0

export function learningFor(fact) {
  const block = fact.learning
  if (!block || !['physics', 'economics', 'history', 'digital_myths'].includes(fact.category)) return null
  const lesson = fact.category === 'digital_myths' ? block : fact[fact.category + '_lesson']
  if (!lesson || !text(block.objective) || !text(block.main_idea)) return null
  if (!Array.isArray(block.connections) || !block.connections.length || !block.connections.every(link => [link?.category, link?.topic, link?.reason].every(text))) return null
  const takeaways = lesson.takeaways || fact.learning_takeaways
  return { ...block, takeaways: Array.isArray(takeaways) ? takeaways.filter(text) : [] }
}

function Section({ id, title, Heading, narration, children }) {
  const ref = useRef(null)
  return <section id={id} ref={ref} className="lesson-section">
    <Heading narrationId={id} narration={narration} targetRef={ref}>{title}</Heading>
    {children}
  </section>
}

export default function LearningReader({ fact, learning, narration, Heading, verdict, evidence, children }) {
  if (!learning) return children
  const { takeaways, connections } = learning
  const props = { Heading, narration }
  return <>
    <div className="physics-lesson learning-reader">
      <nav className="lesson-links" aria-label="On this page">
        <a href="#lesson-idea">Main idea</a>
        {evidence && <a href="#lesson-evidence">Evidence</a>}
        {chapterLinks[fact.category].map(([id, label]) => <a href={'#' + id} key={id}>{label}</a>)}
        {takeaways.length > 0 && <a href="#lesson-recap">Takeaways</a>}
        <a href="#lesson-next">Next topics</a>
      </nav>
      {evidence && <Section {...props} id="lesson-evidence" title="Weigh the evidence">
        <div className="mb-evidence-grid">{evidence}</div>
      </Section>}
      <Section {...props} id="lesson-idea" title={learning.objective}>
        {verdict}
        <p className="lesson-main" data-narration-content>{learning.main_idea}</p>
      </Section>
    </div>
    {children}
    <div className="physics-lesson learning-reader">
      {takeaways.length > 0 && <Section {...props} id="lesson-recap" title="Keep these ideas">
        <ul>{takeaways.map((point, index) => <li key={index} data-narration-content>{point}</li>)}</ul>
      </Section>}
      <Section {...props} id="lesson-next" title="Where to go next">
        {connections.map(({ category, topic, reason }, index) => <div key={index}>
          <Link to={archiveUrl(category, topic)}>{topic} ↗</Link>
          <p data-narration-content>{reason}</p>
        </div>)}
      </Section>
    </div>
  </>
}
