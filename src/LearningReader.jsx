import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { archiveUrl } from './navigation.js'
import ArticleImages from './ArticleImages.jsx'
import './learning.css'

const depths = ['Quick Fact', 'Understand', 'Explore Deeply']
const chapterLinks = {
  physics: [['physics-explanation', 'Why it happens'], ['physics-example', 'Worked example'], ['physics-limits', 'Limits']],
  economics: [['economics-mechanism', 'Follow the change'], ['economics-example', 'Worked example'], ['economics-limits', 'Limits']],
  history: [['history-causes', 'Causes'], ['history-chronology', 'Chronology'], ['history-evidence', 'Evidence'], ['history-consequences', 'Consequences']],
  digital_myths: [['myth-truth', 'Claim and finding']],
}
const kinds = ['recall', 'understanding', 'application']
const text = value => typeof value === 'string' && value.trim().length > 0

export function learningFor(fact) {
  const block = fact.learning
  if (!block || !['physics', 'economics', 'history', 'digital_myths'].includes(fact.category)) return null
  const lesson = fact.category === 'digital_myths' ? block : fact[fact.category + '_lesson']
  const checks = lesson?.knowledge_checks
  const complete = item => [item?.question, item?.answer, item?.explanation].every(text)
  if (!complete(block.prediction) || !['objective', 'main_idea', 'foundation', 'mechanism', 'example', 'misconception'].every(key => text(block[key]))) return null
  if (!Array.isArray(checks) || checks.length !== 3 || !checks.every((item, index) =>
    complete(item) && item.kind === kinds[index] && Array.isArray(item.distractors)
    && item.distractors.length === 2 && item.distractors.every(text)
    && new Set([item.answer, ...item.distractors]).size === 3)) return null
  if (!Array.isArray(block.connections) || !block.connections.length || !block.connections.every(link => [link?.category, link?.topic, link?.reason].every(text))) return null
  const takeaways = lesson.takeaways || fact.learning_takeaways
  return { ...block, checks, takeaways: Array.isArray(takeaways) ? takeaways.filter(text) : [] }
}

export function Check({ item, number, total = 3, review = '#lesson-idea' }) {
  const name = useId()
  const [choice, setChoice] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [options] = useState(() => {
    const answers = [...item.distractors]
    answers.splice(Math.floor(Math.random() * 3), 0, item.answer)
    return answers
  })
  return <fieldset className="lesson-check">
    <legend><span>{number} / {total} · {item.kind}</span><strong data-narration-content>{item.question}</strong></legend>
    {options.map(option => <label key={option}>
      <input type="radio" name={name} checked={choice === option} disabled={revealed}
        onChange={() => setChoice(option)} />
      <span data-narration-content>{option}</span>
    </label>)}
    <div className="lesson-actions">
      {revealed ? <button type="button" onClick={() => { setChoice(''); setRevealed(false) }}>Try again</button>
        : <>
          <button type="button" disabled={!choice} onClick={() => setRevealed(true)}>Check answer</button>
          <button type="button" onClick={() => { setChoice(''); setRevealed(true) }}>Reveal answer</button>
        </>}
    </div>
    <div role="status">
      {revealed && <div className="lesson-feedback">
        <strong data-narration-content>{choice === item.answer ? 'Correct' : choice ? 'Not quite' : 'Answer'} — {item.answer}</strong>
        <p data-narration-content>{item.explanation}</p>
        {item.misconception && choice !== item.answer && <p data-narration-content>{item.misconception}</p>}
        <a href={review}>Review the idea</a>
      </div>}
    </div>
  </fieldset>
}

function Section({ id, title, Heading, narration, children }) {
  const ref = useRef(null)
  return <section id={id} ref={ref} className="lesson-section">
    <Heading narrationId={id} narration={narration} targetRef={ref}>{title}</Heading>
    {children}
  </section>
}

export default function LearningReader({ fact, learning, narration, Heading, onOpenImage, onChangeDepth, verdict, evidence, children }) {
  const [depth, setDepth] = useState('Understand')
  const [guess, setGuess] = useState('')
  if (!learning) return children
  const { prediction, checks, takeaways, connections } = learning
  const quick = depth === 'Quick Fact'
  const deep = depth === 'Explore Deeply'
  const props = { Heading, narration }
  return <>
    <div className="physics-lesson learning-reader">
      <div className="lesson-depth" role="group" aria-label="Reading depth">
        {depths.map(label => <button type="button" key={label} aria-pressed={depth === label}
          onClick={() => { onChangeDepth(); setDepth(label) }}>{label}</button>)}
      </div>
      <nav className="lesson-links" aria-label="On this page">
        <a href="#lesson-idea">Main idea</a>
        {!quick && evidence && <a href="#lesson-evidence">Evidence</a>}
        {deep && chapterLinks[fact.category].map(([id, label]) => <a href={'#' + id} key={id}>{label}</a>)}
        {!quick && <a href="#lesson-check">Check understanding</a>}
        <a href="#lesson-next">Next topics</a>
      </nav>
      <Section {...props} id="lesson-start" title={learning.objective}>
        {!quick && <div className="lesson-prediction">
          <label>
            <span data-narration-content>{prediction.question}</span>
            <textarea rows={2} value={guess} onChange={event => setGuess(event.target.value)} placeholder="Your prediction (optional)" />
          </label>
          <details>
            <summary>Reveal prediction answer</summary>
            <p data-narration-content>{prediction.answer}</p>
            <p data-narration-content>{prediction.explanation}</p>
          </details>
        </div>}
      </Section>
      {!quick && evidence && <Section {...props} id="lesson-evidence" title="Weigh the evidence">
        <div className="mb-evidence-grid">{evidence}</div>
      </Section>}
      <Section {...props} id="lesson-idea" title={verdict ? 'What the evidence suggests' : 'The main idea'}>
        {verdict}
        <p className="lesson-main" data-narration-content>{learning.main_idea}</p>
        {!deep && <ArticleImages fact={fact} slot="overview" onOpenImage={onOpenImage} />}
        {!quick && !deep && <>
          <h3>What you need to know</h3><p data-narration-content>{learning.foundation}</p>
          <h3>How it works</h3><p data-narration-content>{learning.mechanism}</p>
          <h3>See it in context</h3><p data-narration-content>{learning.example}</p>
          <h3>A common misunderstanding</h3><p data-narration-content>{learning.misconception}</p>
        </>}
      </Section>
    </div>
    {deep && children}
    <div className="physics-lesson learning-reader">
      <div hidden={quick}>
        <Section {...props} id="lesson-check" title="Check your understanding">
          {checks.map((item, index) => <Check key={item.kind} item={item} number={index + 1} />)}
        </Section>
        {takeaways.length > 0 && <Section {...props} id="lesson-recap" title="Keep these ideas">
          <ul>{takeaways.map((point, index) => <li key={index} data-narration-content>{point}</li>)}</ul>
        </Section>}
      </div>
      <Section {...props} id="lesson-next" title="Where to go next">
        {connections.map(({ category, topic, reason }, index) => <div key={index}>
          <Link to={archiveUrl(category, topic)}>{topic} ↗</Link>
          <p data-narration-content>{reason}</p>
        </div>)}
      </Section>
    </div>
  </>
}
