import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Link, Route, Routes, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { fetchCategories, fetchFact, fetchHistory, getFactStatus, startFact, waitForFact, shouldPollImages, enrichCountryPhotos } from './api.js'
import { archiveUrl, factUrl, matchesFact } from './navigation.js'
import { EvidenceReferences, referenceCount, ImageStatus } from './Evidence.jsx'
import { usePageScroll } from './usePageScroll.js'
import SearchRitual from './SearchRitual.jsx'
import { WellnessContent } from './WellnessView.jsx'
import { WELLNESS_CATEGORIES, asList } from './wellness.js'
import Atlas from './Atlas.jsx'
import LearningReader, { learningFor } from './LearningReader.jsx'
import PhysicsLesson from './PhysicsLesson.jsx'
import { hasPhysicsLesson } from './physics.js'
import BiologyLesson from './BiologyLesson.jsx'
import { hasBiologyLesson } from './biology.js'
import PsychologyLesson from './PsychologyLesson.jsx'
import { hasPsychologyLesson } from './psychology.js'
import IndiaLesson from './IndiaLesson.jsx'
import DrinksLesson from './DrinksLesson.jsx'
import { hasDrinksLesson } from './drinks.js'
import FoodLesson from './FoodLesson.jsx'
import { hasFoodLesson } from './food.js'
import FashionLesson from './FashionLesson.jsx'
import { hasFashionLesson } from './fashion.js'
import GeographyLesson from './GeographyLesson.jsx'
import { hasGeographyLesson } from './geography.js'
import IndianPoliticsLesson from './IndianPoliticsLesson.jsx'
import { hasIndianPoliticsLesson } from './indianPolitics.js'
import HistoryLesson from './HistoryLesson.jsx'
import { hasHistoryLesson } from './history.js'
import CultureLesson from './CultureLesson.jsx'
import { hasCultureLesson } from './culture.js'
import NatureLesson from './NatureLesson.jsx'
import { hasNatureLesson } from './nature.js'
import AgricultureLesson from './AgricultureLesson.jsx'
import { hasAgricultureLesson } from './agriculture.js'
import EconomicsLesson from './EconomicsLesson.jsx'
import { hasEconomicsLesson } from './economics.js'
import TechnologyLesson from './TechnologyLesson.jsx'
import { hasTechnologyLesson } from './technology.js'
import { hasIndiaLesson } from './india.js'
import CountryProfile, { CountryFlag } from './CountryProfile.jsx'
import { hasCountryProfile } from './country.js'
import PhotoCredit from './PhotoCredit.jsx'
import { useCountryVisual, CountryCardVisual } from './CountryMedia.jsx'
import IndianLawLesson from './IndianLawLesson.jsx'
import { hasIndianLawLesson } from './indianLaws.js'
import ConstitutionLesson from './ConstitutionLesson.jsx'
import { hasConstitutionLesson } from './constitution.js'
import ArticleImages from './ArticleImages.jsx'
import ImageLightbox from './ImageLightbox.jsx'
import { overviewImage } from './articleImages.js'

const SPECIALIZED_MYTH_CATEGORIES = {
  digital_myths: 'Digital Myths',
  money_myths: 'Money Myths',
  environment_myths: 'Environment Myths',
  science_myths: 'Science Myths',
}
const MYTH_CATEGORY_IDS = ['mythbusters', 'nutrition_myths', ...Object.keys(SPECIALIZED_MYTH_CATEGORIES)]

const FALLBACK_CATEGORIES = [
  ...Object.entries(SPECIALIZED_MYTH_CATEGORIES).map(([id, name]) => ({ id, name })),
  ...Object.entries(WELLNESS_CATEGORIES).map(([id, category]) => ({ id, name: category.name })),
  { id: 'food', name: 'Food' },
  { id: 'drinks', name: 'Drinks' },
  { id: 'space', name: 'Space' },
  { id: 'biology', name: 'Biology' },
  { id: 'physics', name: 'Physics' },
  { id: 'mythbusters', name: 'Mythbusters' },
  { id: 'history', name: 'History' },
  { id: 'technology', name: 'Technology' },
  { id: 'science', name: 'Science' },
  { id: 'india', name: 'India' },
  { id: 'country', name: 'Country' },
  { id: 'indian_politics', name: 'Indian Politics' },
  { id: 'indian_constitution', name: 'Indian Constitution' },
  { id: 'indian_laws', name: 'Indian Laws' },
  { id: 'nature', name: 'Nature' },
  { id: 'medicine', name: 'Medicine' },
  { id: 'economics', name: 'Economics' },
  { id: 'geography', name: 'Geography' },
  { id: 'culture', name: 'Culture' },
  { id: 'mathematics', name: 'Mathematics' },
  { id: 'psychology', name: 'Psychology' },
  { id: 'fashion', name: 'Fashion' },
  { id: 'art', name: 'Art' },
  { id: 'architecture', name: 'Architecture' },
  { id: 'music', name: 'Music' },
  { id: 'sports', name: 'Sports' },
  { id: 'defense', name: 'Defense' },
  { id: 'languages', name: 'Languages' },
  { id: 'mythology', name: 'Mythology' },
  { id: 'agriculture', name: 'Agriculture' },
  { id: 'transport', name: 'Transport' },
  { id: 'cinema', name: 'Cinema' },
  { id: 'philosophy', name: 'Philosophy' },
]

const CATEGORY_GROUPS = [
  { label: 'Science & discovery', ids: ['space', 'science', 'physics', 'biology', 'technology', 'medicine', 'nature', 'mathematics', 'psychology', 'mythbusters'] },
  { label: 'Places & society', ids: ['india', 'country', 'geography', 'economics', 'agriculture', 'transport', 'defense', 'sports'] },
  { label: 'India & public life', ids: ['indian_politics', 'indian_constitution', 'indian_laws'] },
  { label: 'Culture & ideas', ids: ['history', 'culture', 'languages', 'mythology', 'philosophy'] },
  { label: 'Arts & everyday life', ids: ['food', 'drinks', 'fashion', 'art', 'architecture', 'music', 'cinema'] },
  { label: 'Specialized myths', ids: Object.keys(SPECIALIZED_MYTH_CATEGORIES) },
  { label: 'Fitness & Indian food', ids: [...Object.keys(WELLNESS_CATEGORIES).filter((id) => id !== 'fitness'), 'fitness'] },
]

function groupCategories(categories) {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const groups = CATEGORY_GROUPS.map((group) => ({
    label: group.label,
    items: group.ids.map((id) => byId.get(id)).filter(Boolean),
  })).filter((group) => group.items.length)
  const groupedIds = new Set(CATEGORY_GROUPS.flatMap((group) => group.ids))
  const more = categories.filter((category) => !groupedIds.has(category.id))
  if (more.length) {
    const index = groups.findIndex((group) => ['Specialized myths', 'Fitness & Indian food'].includes(group.label))
    groups.splice(index === -1 ? groups.length : index, 0, { label: 'More subjects', items: more })
  }
  return groups
}

function AmbientField() {
  return (
    <div className="ambient-field" aria-hidden="true">
      <span className="arc arc-one" />
      <span className="arc arc-two" />
      <span className="arc arc-three" />
      <span className="star-map"><i /><i /><i /><i /><i /><i /><i /></span>
    </div>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12a8 8 0 1 0 2.35-5.65L4 8.7M4 4v4.7h4.7M12 7.5V12l3 2" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  )
}

function SpeakerIcon({ active = false }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 10v4h3l4 3V7l-4 3H5Z" />
      {active ? <path d="M16 9v6M19 10.5v3" /> : <path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7 7 0 0 1 0 10" />}
    </svg>
  )
}

const MARKDOWN_ELEMENTS = [
  'p', 'strong', 'em', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
  'a', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
]

function normalizeMarkdown(value) {
  if (typeof value !== 'string') return ''
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/\\r\\n|\\n|\\r/g, '\n')
    .replace(/\\t/g, '\t')
    .trim()
}

function getSentenceRanges(text) {
  if (!text) return []
  // Avoids splitting on single letter abbreviations (e.g. V.N.) and common titles
  const expression = /(?:[^.!?]|(?<=\b(?:[a-zA-Z]|Mr|Mrs|Ms|Dr|Vs|Prof|Sr|Jr))[.!?]|[.!?](?!\s|$))+[.!?]*(?:[”"'])?/gi
  return [...text.matchAll(expression)].map((match) => {
    const leadingSpace = match[0].search(/\S/)
    const value = match[0].trim()
    const start = match.index + Math.max(0, leadingSpace)
    return { text: value, start, end: start + value.length }
  }).filter((sentence) => sentence.text)
}

function MarkdownHeading({ children }) {
  return <h4 className="markdown-heading">{children}</h4>
}

function MarkdownLink({ href = '', children, ...props }) {
  const external = /^https?:\/\//i.test(href)
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      {...props}
    >
      {children}
    </a>
  )
}

const MARKDOWN_COMPONENTS = {
  h1: MarkdownHeading,
  h2: MarkdownHeading,
  h3: MarkdownHeading,
  h4: MarkdownHeading,
  h5: MarkdownHeading,
  h6: MarkdownHeading,
  a: MarkdownLink,
}

function highlightSentence(root, sentence) {
  if (!root || !sentence || !window.CSS?.highlights || typeof window.Highlight !== 'function') return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let node = walker.nextNode()
  let offset = 0
  let startNode = null
  let startOffset = 0
  let endNode = null
  let endOffset = 0

  while (node) {
    const nextOffset = offset + node.textContent.length
    if (!startNode && sentence.start >= offset && sentence.start <= nextOffset) {
      startNode = node
      startOffset = Math.min(node.textContent.length, sentence.start - offset)
    }
    if (sentence.end >= offset && sentence.end <= nextOffset) {
      endNode = node
      endOffset = Math.min(node.textContent.length, sentence.end - offset)
      break
    }
    offset = nextOffset
    node = walker.nextNode()
  }

  if (!startNode || !endNode) return
  range.setStart(startNode, startOffset)
  range.setEnd(endNode, endOffset)
  window.CSS.highlights.set('spoken-text', new window.Highlight(range))
}

function clearNarrationHighlight() {
  window.CSS?.highlights?.delete('spoken-text')
  document.querySelectorAll('.is-spoken-content').forEach((element) => element.classList.remove('is-spoken-content'))
}

function collectNarrationSentences(source) {
  if (!source) return []
  const elements = source.matches?.('[data-narration-content]')
    ? [source]
    : [...source.querySelectorAll('[data-narration-content]')]

  return elements.flatMap((element) => {
    // Lesson answers and optional detail stay opt-in during section playback.
    if (element.closest('.physics-lesson') && element.closest('details:not([open])')) return []
    // Keep the DOM text unchanged so sentence offsets line up with the text
    // nodes used by highlightSentence, including Markdown whitespace.
    const text = element.textContent
    return getSentenceRanges(text).map((sentence) => ({ ...sentence, element }))
  })
}

function NarratedParagraph({ paragraphId, narration, children, ...props }) {
  const paragraphRef = useRef(null)
  const active = narration?.paragraphId === paragraphId
  const reading = active && ['loading', 'playing'].includes(narration.status)
  const hasRangeHighlight = typeof window !== 'undefined'
    && Boolean(window.CSS?.highlights)
    && typeof window.Highlight === 'function'

  return (
    <p ref={paragraphRef} data-narration-content className={`narrated-paragraph${active ? ' is-active' : ''}${hasRangeHighlight ? ' has-range-highlight' : ''}`} {...props}>
      {children}
      {narration && (
        <NarrationButton narrationId={paragraphId} narration={narration} getContent={() => paragraphRef.current} label="paragraph" />
      )}
    </p>
  )
}

function NarratedListItem({ itemId, narration, children, ...props }) {
  const itemRef = useRef(null)
  const active = narration?.paragraphId === itemId
  const hasRangeHighlight = typeof window !== 'undefined'
    && Boolean(window.CSS?.highlights)
    && typeof window.Highlight === 'function'

  return (
    <li ref={itemRef} data-narration-content className={`narrated-list-item ${active ? 'is-active' : ''}${hasRangeHighlight ? ' has-range-highlight' : ''}`.trim()} {...props}>
      {children}
      <NarrationButton narrationId={itemId} narration={narration} getContent={() => itemRef.current} label="list item" />
    </li>
  )
}

function NarrationButton({ narrationId, narration, getContent, label = 'section', className = '', prepare }) {
  const reading = narration?.paragraphId === narrationId && ['loading', 'playing'].includes(narration.status)
  return (
    <button
      type="button"
      className={`paragraph-listen ${className}`.trim()}
      onClick={(event) => {
        event.stopPropagation()
        prepare?.()
        narration.toggle(narrationId, getContent())
      }}
      aria-label={reading ? `Stop reading this ${label}` : `Listen to this ${label}`}
      aria-pressed={reading}
      title={reading ? 'Stop reading' : `Listen to this ${label}`}
    >
      <SpeakerIcon active={reading} />
    </button>
  )
}

function NarratedHeading({ as: Heading = 'h2', narrationId, narration, targetRef, children, className = '' }) {
  return (
    <Heading className={`narrated-heading ${className}`.trim()}>
      <span>{children}</span>
      <NarrationButton
        narrationId={narrationId}
        narration={narration}
        getContent={() => targetRef.current}
      />
    </Heading>
  )
}

const MarkdownContext = createContext(null)
const ListContext = createContext(false)

function MarkdownParagraph({ node, children: paragraphChildren, ...props }) {
  const { narration, standalone, contentId } = useContext(MarkdownContext)
  const inList = useContext(ListContext)

  if (!standalone || !narration || inList) return <p data-narration-content {...props}>{paragraphChildren}</p>
  return (
    <NarratedParagraph
      paragraphId={`${contentId}-${node?.position?.start?.offset || 0}`}
      narration={narration}
      {...props}
    >
      {paragraphChildren}
    </NarratedParagraph>
  )
}

function MarkdownListItem({ node, children: itemChildren, ...props }) {
  const { narration, standalone, contentId } = useContext(MarkdownContext)
  if (!standalone || !narration) return <li data-narration-content {...props}>{itemChildren}</li>
  return (
    <ListContext.Provider value={true}>
      <NarratedListItem itemId={`${contentId}-item-${node?.position?.start?.offset || 0}`} narration={narration} {...props}>
        {itemChildren}
      </NarratedListItem>
    </ListContext.Provider>
  )
}

const STABLE_MARKDOWN_COMPONENTS = {
  ...MARKDOWN_COMPONENTS,
  p: MarkdownParagraph,
  li: MarkdownListItem,
}

function MarkdownContent({ children, narration, standalone = false }) {
  const contentId = useId()

  return (
    <MarkdownContext.Provider value={{ narration, standalone, contentId }}>
      <ReactMarkdown
        allowedElements={MARKDOWN_ELEMENTS}
        unwrapDisallowed
        components={STABLE_MARKDOWN_COMPONENTS}
      >
        {normalizeMarkdown(children)}
      </ReactMarkdown>
    </MarkdownContext.Provider>
  )
}

function SearchForm({ categories, selectedId, setSelectedId, onSubmit, loading }) {
  return (
    <form className="search-form" onSubmit={onSubmit}>
      <button type="submit" disabled={loading || categories.length === 0}>
        <span>Tell me a fact</span>
        <ArrowIcon />
      </button>
      <div className="search-control">
        <label className="sr-only" htmlFor="category">Choose a category</label>
        <CategorySelect
          categories={categories}
          selectedId={selectedId}
          onChange={setSelectedId}
          disabled={loading}
        />
      </div>
    </form>
  )
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="m14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  )
}

function ApiKeyModal({ isOpen, onClose, onSubmit }) {
  const [key, setKey] = useState('')
  const [showKey, setShowKey] = useState(false)

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (key.trim()) {
      onSubmit(key.trim())
      setKey('')
      setShowKey(false)
    }
  }

  return (
    <div className="api-modal-overlay">
      <div className="api-modal-card">
        <button type="button" className="api-modal-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        <header className="api-modal-header">
          <LockIcon />
          <h2>API Key Required</h2>
          <p>Please enter your access key to begin searching the archives.</p>
        </header>
        <form onSubmit={handleSubmit} className="api-modal-form">
          <div className="api-key-input-wrapper">
            <input
              type={showKey ? 'text' : 'password'}
              placeholder="Enter API Key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              required
              autoFocus
            />
            <button
              type="button"
              className="api-key-toggle"
              onClick={() => setShowKey(!showKey)}
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
            >
              {showKey ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          <button type="submit" disabled={!key.trim()}>
            <span>Continue</span>
            <ArrowIcon />
          </button>
        </form>
      </div>
    </div>
  )
}

const historyDate = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function formatCategory(value) {
  if (!value) return 'Fact'
  return value
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function CategorySelect({ categories, selectedId, onChange, disabled }) {
  const [isOpen, setIsOpen] = useState(false)
  const wrapperRef = useRef(null)
  const categoryGroups = groupCategories(categories)
  const selectedName = selectedId
    ? categories.find(c => c.id === selectedId)?.name || 'Fact'
    : 'Any category'

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => { document.removeEventListener('mousedown', handleClickOutside) }
  }, [isOpen])

  return (
    <div className="category-select-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="category-select-trigger"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
      >
        <span>{selectedName}</span>
        <ChevronIcon className={`category-select-chevron ${isOpen ? 'is-open' : ''}`} />
      </button>

      {isOpen && (
        <div className="category-dropdown">
          <div className="category-dropdown-body">
            <button
              type="button"
              className={`category-item category-item-any ${selectedId === '' ? 'is-selected' : ''}`}
              onClick={() => { onChange(''); setIsOpen(false) }}
            >
              Any category
            </button>
            <div className="category-grid-layout">
              {categoryGroups.map((group) => (
                <div key={group.label} className="category-group">
                  <h4>{group.label}</h4>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`category-item ${selectedId === item.id ? 'is-selected' : ''}`}
                          onClick={() => { onChange(item.id); setIsOpen(false) }}
                        >
                          {item.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

function DiscoveriesPage({ categories, cache, rememberFact }) {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const category = params.get('category') || ''
  const searchQuery = (params.get('q') || '').slice(0, 100)
  const cacheKey = archiveUrl(category, searchQuery.trim())
  const [data, setData] = useState(null)
  const { facts, state, error, hasMore } = data?.key === cacheKey
    ? data : { facts: [], state: 'loading', error: '', hasMore: false }
  const requestRef = useRef(null)
  const pageRef = usePageScroll(state !== 'loading')

  useEffect(() => {
    const cached = cache.get(cacheKey)
    if (cached) {
      setData({ ...cached, key: cacheKey, state: 'ready', error: '' })
    }
    const timer = cached ? null : setTimeout(() => loadHistory(), searchQuery.trim() ? 220 : 0)
    return () => {
      clearTimeout(timer)
      requestRef.current?.abort()
    }
  }, [cacheKey, cache])

  async function loadHistory(append = false) {
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    const existing = append ? cache.get(cacheKey)?.facts || [] : []
    setData({ key: cacheKey, facts: existing, state: append ? 'loading-more' : 'loading', error: '', hasMore: append })
    try {
      const result = await fetchHistory({ limit: 20, skip: existing.length, category, query: searchQuery.trim(), signal: controller.signal })
      if (controller.signal.aborted) return
      const updated = { facts: [...existing, ...result.facts], hasMore: result.facts.length === 20 }
      if (cache.size >= 20 && !cache.has(cacheKey)) cache.delete(cache.keys().next().value)
      cache.set(cacheKey, updated)
      setData({ ...updated, key: cacheKey, state: 'ready', error: '' })
    } catch (error) {
      if (controller.signal.aborted) return
      setData({ key: cacheKey, facts: existing, state: existing.length ? 'ready' : 'error', error: error.message, hasMore: append })
    }
  }

  function onCategoryChange(value) {
    setParams(new URLSearchParams(archiveUrl(value, searchQuery).split('?')[1] || ''), { state: { from: location.state?.from || '/' } })
  }

  function setSearchQuery(value) {
    setParams(new URLSearchParams(archiveUrl(category, value).split('?')[1] || ''), { replace: true, state: location.state })
  }

  return (
    <main className="history-overlay is-open discoveries-page" ref={pageRef}>
      <div className="history-panel">
        <header className="history-header">
          <div>
            <h1 id="history-title">Previously discovered</h1>
            <p>Facts already waiting in the index.</p>
          </div>
        </header>

        <div className="history-filter">
          <div className="history-filter-search">
            <label htmlFor="history-search" className="sr-only">Search facts</label>
            <input
              id="history-search"
              type="text"
              placeholder="Search all discoveries…"
              maxLength={100}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="search-icon"><SearchIcon /></span>
          </div>
          <div className="history-filter-control">
            <label htmlFor="history-category" className="sr-only">Filter by category</label>
            <CategorySelect
              categories={categories}
              selectedId={category}
              onChange={onCategoryChange}
              disabled={state === 'loading' || state === 'loading-more'}
            />
          </div>
        </div>

        <div className="history-content">
          {state === 'loading' && (
            <div className="history-loading" role="status">
              <span aria-hidden="true" />
              <p>Opening the previous pages…</p>
            </div>
          )}

          {state === 'error' && (
            <div className="history-message" role="alert">
              <p>{error || 'The previous facts could not be opened.'}</p>
              <button type="button" onClick={() => loadHistory()}>Try again</button>
            </div>
          )}

          {state === 'ready' && facts.length === 0 && searchQuery.trim() && (
            <div className="history-message">
              <p>No facts match your search.</p>
              <button type="button" onClick={() => setSearchQuery('')}>Clear search</button>
            </div>
          )}

          {state === 'ready' && facts.length === 0 && !searchQuery.trim() && (
            <div className="history-message">
              <p>{category ? `No ${formatCategory(category)} facts have been discovered yet.` : 'No facts have been discovered yet.'}</p>
              {category
                ? <button type="button" onClick={() => onCategoryChange('')}>Show all categories</button>
                : <Link to="/">Start the first search</Link>}
            </div>
          )}

          {facts.length > 0 && (
            <div className="history-grid">
              {facts.map((item, index) => {
                const generatedAt = item.generated_at ? new Date(item.generated_at) : null
                const readableDate = generatedAt && !Number.isNaN(generatedAt.valueOf())
                  ? historyDate.format(generatedAt)
                  : 'Earlier discovery'
                return (
                  <article key={`${item.generated_at || index}-${item.topic || 'fact'}`} className={`history-card${item.article_type === 'country_profile' ? ' country-card' : ''}`}>
                    {item.article_type === 'country_profile' ? <CountryCardVisual fact={item} /> : overviewImage(item) && (
                      <div className="history-card-bg" style={{ backgroundImage: `url(${overviewImage(item)})` }} />
                    )}
                    <Link className="history-card-link" to={factUrl(item)} state={{ from: `${location.pathname}${location.search}` }} onClick={() => rememberFact(item)}>
                      <span className="history-item-meta">
                        <span>{formatCategory(item.category)}</span>
                        <time dateTime={item.generated_at || undefined}>{readableDate}</time>
                      </span>
                      <strong>{item.category === 'country'
                        ? item.country_profile?.identity?.name || item.topic?.split(/[:：]/)[0]?.trim() || 'Country'
                        : item.topic || 'Untitled discovery'}</strong>
                      {item.headline_fact && <p>{item.headline_fact}</p>}
                    </Link>
                  </article>
                )
              })}
            </div>
          )}

          {facts.length > 0 && (hasMore || error) && (
            <div className="history-load-more-container">
              {hasMore && (
                <button
                  type="button"
                  className={`history-load-more-plus ${state === 'loading-more' ? 'is-loading' : ''}`}
                  onClick={() => loadHistory(true)}
                  disabled={state === 'loading-more'}
                  aria-label="Load more discoveries"
                >
                  <PlusIcon />
                </button>
              )}
              {error && state === 'ready' && <span role="alert" className="error-message">{error}</span>}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

function Meta({ fact }) {
  const generatedAt = fact.generated_at ? new Date(fact.generated_at) : null
  const readableDate = generatedAt && !Number.isNaN(generatedAt.valueOf())
    ? historyDate.format(generatedAt)
    : null
  const country = hasCountryProfile(fact)
  const values = (country || hasIndiaLesson(fact) || hasFoodLesson(fact) || hasFashionLesson(fact) || hasGeographyLesson(fact) || hasTechnologyLesson(fact) || hasEconomicsLesson(fact) || hasAgricultureLesson(fact) || hasNatureLesson(fact) || hasDrinksLesson(fact) || hasCultureLesson(fact) || hasHistoryLesson(fact) || hasIndianPoliticsLesson(fact) ? [
    ['Reading', fact.read_time_seconds ? `${Math.max(1, Math.round(fact.read_time_seconds / 60))} min` : null],
    ['Level', fact.difficulty_level],
    hasNatureLesson(fact)?['Domain',fact.nature_lesson.identity.domain]:hasAgricultureLesson(fact)?['Domain',fact.agriculture_lesson.identity.domain]:hasEconomicsLesson(fact)?['Branch',fact.economics_lesson.identity.branch]:hasTechnologyLesson(fact)?['Domain',fact.technology_lesson.identity.domain]:['Region', country ? fact.country_profile?.identity?.region : fact.region],
  ] : [
    ['Year', fact.key_year],
    ['Reading', fact.read_time_seconds ? `${Math.max(1, Math.round(fact.read_time_seconds / 60))} min` : null],
    ['Level', fact.difficulty_level],
    ['Curiosity', fact.fun_rating ? `${fact.fun_rating}/10` : null],
    ['Region', fact.article_type === 'country_profile' ? fact.country_profile?.identity?.region : fact.region],
    ['Freshness', fact.content_freshness ? fact.content_freshness.charAt(0).toUpperCase() + fact.content_freshness.slice(1) : null],
    ['Discovered', readableDate],
  ]).filter(([, value]) => value)

  if (!values.length) return null
  return (
    <dl className="fact-meta">
      {values.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  )
}

function ChevronIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function ReadingBlock({ title, text, children, narration }) {
  const blockRef = useRef(null)
  const blockId = useId()
  if (!text && !children) return null
  return (
    <div className="reading-block" ref={blockRef}>
      {title && (
        <NarratedHeading as="h3" narrationId={`block-${blockId}`} narration={narration} targetRef={blockRef}>
          {title}
        </NarratedHeading>
      )}
      {text && <MarkdownContent narration={narration} standalone={!title}>{text}</MarkdownContent>}
      {children}
    </div>
  )
}

function Disclosure({ title, description, children, narration, open = false }) {
  const detailsRef = useRef(null)
  const contentRef = useRef(null)
  const disclosureId = useId()
  return (
    <div className="disclosure-shell">
      <details className="disclosure" open={open} ref={detailsRef}>
        <summary>
          <span>
            <strong>{title}</strong>
            <small>{description}</small>
          </span>
          <span className="disclosure-mark"><ChevronIcon /></span>
        </summary>
        <div className="disclosure-content" ref={contentRef}>{children}</div>
      </details>
      <NarrationButton
        narrationId={`disclosure-${disclosureId}`}
        narration={narration}
        getContent={() => contentRef.current}
        prepare={() => { detailsRef.current.open = true }}
        className="disclosure-listen"
      />
    </div>
  )
}

function FactView({ fact, onReset, onBack, generate }) {
  const articleRef = useRef(null)
  const heroRef = useRef(null)
  const overviewRef = useRef(null)
  const practiceRef = useRef(null)
  const didYouKnowRef = useRef(null)
  const exploreRef = useRef(null)
  const timelineRef = useRef(null)
  const takeawaysRef = useRef(null)
  const tagsRef = useRef(null)
  const relatedRef = useRef(null)
  const shareRef = useRef(null)
  const sourcesRef = useRef(null)
  const stopVoiceRef = useRef(null)
  const speechRunRef = useRef(0)
  const [readingProgress, setReadingProgress] = useState(0)
  const [copyStatus, setCopyStatus] = useState('idle')
  const [narrationState, setNarrationState] = useState({
    paragraphId: null,
    status: 'idle',
    sentenceIndex: -1,
    sentences: [],
    error: '',
  })
  const [enlargedImage, setEnlargedImage] = useState(null)
  const breakdown = fact.in_depth_breakdown || {}
  const isIndianDiet = fact.category === 'indian_diet'
  const isTraining = ['fitness', 'home_workouts'].includes(fact.category)
  const isPhysicsLesson = hasPhysicsLesson(fact)
  const isBiologyLesson = hasBiologyLesson(fact)
  const isPsychologyLesson = hasPsychologyLesson(fact)
  const isConstitutionLesson = hasConstitutionLesson(fact)
  const isIndianLawLesson = hasIndianLawLesson(fact)
  const isIndiaLesson = hasIndiaLesson(fact)
  const isFoodLesson = hasFoodLesson(fact)
  const isFashionLesson = hasFashionLesson(fact)
  const isGeographyLesson = hasGeographyLesson(fact)
  const isDrinksLesson = hasDrinksLesson(fact)
  const isIndianPoliticsLesson = hasIndianPoliticsLesson(fact)
  const isHistoryLesson = hasHistoryLesson(fact)
  const isCultureLesson = hasCultureLesson(fact)
  const isNatureLesson = hasNatureLesson(fact)
  const isAgricultureLesson = hasAgricultureLesson(fact)
  const isEconomicsLesson = hasEconomicsLesson(fact)
  const isTechnologyLesson = hasTechnologyLesson(fact)
  const isCountryProfile = hasCountryProfile(fact)
  const learning = isPhysicsLesson || isEconomicsLesson || isHistoryLesson ? learningFor(fact) : null
  const countryVisual = useCountryVisual(fact)
  const explanationFirst = isIndianDiet || isTraining
  const storyText = fact.detailed_explanation
  const mechanicsText = fact.core_mechanics || fact.how_it_works
  const technicalText = breakdown.scientific_or_technical_detail
  const hasContext = Boolean(storyText || fact.history || fact.why_it_matters)
  const hasMechanics = Boolean(
    mechanicsText || technicalText || breakdown.key_mechanisms_or_types?.length
    || breakdown.step_by_step_process?.length || breakdown.detailed_processes?.length,
  )
  const hasWorld = Boolean(
    breakdown.real_world_application || fact.impact_on_india
    || fact.cultural_significance || fact.global_comparison,
  )
  const hasSurprises = Boolean(
    breakdown.fascinating_trivia?.length || fact.common_misconceptions?.length
  )
  const hasExplore = hasContext || hasMechanics || hasWorld || hasSurprises
  const hasTaxonomy = fact.tags?.length > 0 || fact.related_categories?.length > 0

  function stopNarration() {
    speechRunRef.current += 1
    window.responsiveVoice?.cancel()
    clearNarrationHighlight()
    setNarrationState({ paragraphId: null, status: 'idle', sentenceIndex: -1, sentences: [], error: '' })
  }

  function toggleNarration(paragraphId, contentRoot) {
    if (narrationState.paragraphId === paragraphId && ['loading', 'playing'].includes(narrationState.status)) {
      stopNarration()
      return
    }

    if (!window.responsiveVoice) {
      setNarrationState({
        paragraphId,
        status: 'error',
        sentenceIndex: -1,
        sentences: [],
        error: 'The voice reader did not load. Refresh the page and try again.',
      })
      return
    }

    const sentences = collectNarrationSentences(contentRoot)
    if (!sentences.length) return

    speechRunRef.current += 1
    const run = speechRunRef.current
    window.responsiveVoice.cancel()
    setNarrationState({ paragraphId, status: 'loading', sentenceIndex: -1, sentences, error: '' })

    const speakSentence = (index) => {
      if (run !== speechRunRef.current) return
      if (index >= sentences.length) {
        clearNarrationHighlight()
        setNarrationState({ paragraphId: null, status: 'idle', sentenceIndex: -1, sentences: [], error: '' })
        return
      }

      // Server-backed voices do not reliably emit start or boundary events.
      // Highlight before playback so sentence tracking works independently of
      // those optional callbacks.
      // Open optional wellness details only when narration reaches their content.
      let parentDisclosure = sentences[index].element.closest('details')
      while (parentDisclosure && contentRoot.contains(parentDisclosure)) {
        parentDisclosure.open = true
        parentDisclosure = parentDisclosure.parentElement?.closest('details')
      }
      clearNarrationHighlight()
      if (!window.CSS?.highlights || typeof window.Highlight !== 'function') {
        sentences[index].element.classList.add('is-spoken-content')
      }
      highlightSentence(sentences[index].element, sentences[index])
      setNarrationState({ paragraphId, status: 'playing', sentenceIndex: index, sentences, error: '' })

      window.responsiveVoice.speak(sentences[index].text, 'Hindi Male', {
        onstart: () => {
          if (run !== speechRunRef.current) return
          setNarrationState({ paragraphId, status: 'playing', sentenceIndex: index, sentences, error: '' })
        },
        onboundary: (eventOrCharIndex, name) => {
          if (run !== speechRunRef.current) return

          const charIndex = typeof eventOrCharIndex === 'object' ? eventOrCharIndex.charIndex : eventOrCharIndex
          const eventName = typeof eventOrCharIndex === 'object' ? eventOrCharIndex.name : name

          if (!eventName || eventName === 'word') {
            const remaining = sentences[index].text.substring(charIndex)
            const match = remaining.match(/^[^\s]+/)
            const length = match ? match[0].length : 1
            const wordStart = sentences[index].start + charIndex
            const wordEnd = wordStart + length
            highlightSentence(sentences[index].element, { start: wordStart, end: wordEnd })
          }
        },
        onend: () => speakSentence(index + 1),
        onerror: () => {
          if (run !== speechRunRef.current) return
          clearNarrationHighlight()
          setNarrationState({
            paragraphId,
            status: 'error',
            sentenceIndex: -1,
            sentences,
            error: 'This paragraph could not be played. Check your connection and try again.',
          })
        },
      })
    }

    speakSentence(0)
  }

  const narration = {
    ...narrationState,
    toggle: toggleNarration,
    stop: stopNarration,
  }

  function leaveFact() {
    stopVoiceRef.current?.()
    onReset()
  }

  async function copyShareText() {
    try {
      await navigator.clipboard.writeText(normalizeMarkdown(fact.share_text))
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
    window.setTimeout(() => setCopyStatus('idle'), 2200)
  }

  useEffect(() => {
    let frame
    const updateProgress = () => {
      const article = articleRef.current
      if (!article) return
      const start = article.offsetTop
      const distance = Math.max(1, article.scrollHeight - window.innerHeight)
      const next = Math.min(1, Math.max(0, (window.scrollY - start) / distance))
      setReadingProgress(next)
    }
    const onScroll = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(updateProgress)
    }
    updateProgress()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    stopVoiceRef.current = stopNarration
    const cancelOnPageExit = () => {
      speechRunRef.current += 1
      window.responsiveVoice?.cancel()
    }
    window.addEventListener('pagehide', cancelOnPageExit)
    return () => {
      speechRunRef.current += 1
      window.responsiveVoice?.cancel()
      clearNarrationHighlight()
      window.removeEventListener('pagehide', cancelOnPageExit)
      stopVoiceRef.current = null
    }
  }, [fact])

  const practiceSection = (fact.training_guide || fact.nutrition_guide) && (
    <section className="wellness-content" id="practice" ref={practiceRef}>
      <NarratedHeading narrationId="practice" narration={narration} targetRef={practiceRef}>
        {fact.nutrition_guide ? 'Put it on your plate' : 'Your practice guide'}
      </NarratedHeading>
      <WellnessContent fact={fact} />
    </section>
  )

  return (
    <article className={`fact-view${explanationFirst ? ' wellness-reader' : ''}${isIndianDiet ? ' indian-diet-view' : ''}${isPhysicsLesson ? ' physics-reader' : ''}${isBiologyLesson ? ' biology-reader' : ''}${isPsychologyLesson ? ' psychology-reader' : ''}${isConstitutionLesson ? ' constitution-reader' : ''}${isIndianLawLesson ? ' indian-law-reader' : ''}${isCountryProfile ? ' country-reader' : ''}${isIndiaLesson ? ' india-reader' : ''}${isFoodLesson ? ' food-reader' : ''}${isFashionLesson ? ' fashion-reader' : ''}${isGeographyLesson ? ' geography-reader' : ''}${isTechnologyLesson ? ' technology-reader' : ''}${isEconomicsLesson ? ' economics-reader' : ''}${isAgricultureLesson ? ' agriculture-reader' : ''}${isNatureLesson ? ' nature-reader' : ''}${isDrinksLesson ? ' drinks-reader' : ''}${isCultureLesson ? ' culture-reader' : ''}${isHistoryLesson ? ' history-reader' : ''}${isIndianPoliticsLesson ? ' indian-politics-reader' : ''}`} ref={articleRef}>
      <span className="reading-progress" aria-hidden="true">
        <i style={{ transform: `scaleX(${readingProgress})` }} />
      </span>
      <nav className="fact-nav" aria-label="Fact controls">
        <Link to="/" className="fact-wordmark" onClick={() => stopVoiceRef.current?.()}><span aria-hidden="true" />The Curiosity Archive</Link>
        <span className="fact-category">
          {fact.emoji_icon && <span className="fact-emoji" aria-hidden="true">{fact.emoji_icon}</span>}
          {formatCategory(fact.category)}
        </span>
        <div className="fact-nav-actions">
          <button type="button" onClick={onBack}>Back</button>
          <button type="button" onClick={leaveFact}>Search another topic</button>
        </div>
      </nav>

      <header
        className="fact-hero"
        id="fact-top"
        ref={heroRef}
      >
        {isCountryProfile ? <img className="fact-hero-bg country-visual-background" src={countryVisual.asset?.url} alt="" onError={countryVisual.onError} /> : fact.images?.cover && (
          <div
            className="fact-hero-bg"
            style={{ backgroundImage: `url(${fact.images.cover})` }}
          />
        )}
        <div className="fact-hero-content">
          {isCountryProfile && <CountryFlag identity={fact.country_profile.identity} />}
          <NarratedHeading as="h1" narrationId="headline" narration={narration} targetRef={heroRef}>{isCountryProfile ? fact.country_profile.identity.name : isIndianPoliticsLesson ? fact.indian_politics_lesson.identity.name : isHistoryLesson ? fact.history_lesson.identity.name : isCultureLesson ? fact.culture_lesson.identity.name : isDrinksLesson ? fact.drinks_lesson.identity.name : isNatureLesson ? fact.nature_lesson.identity.name : isAgricultureLesson ? fact.agriculture_lesson.identity.name : isEconomicsLesson ? fact.economics_lesson.identity.name : isTechnologyLesson ? fact.technology_lesson.identity.name : isGeographyLesson ? fact.geography_lesson.identity.name : isFashionLesson ? fact.fashion_lesson.identity.name : isFoodLesson ? fact.food_lesson.identity.name : fact.topic}</NarratedHeading>
          <p data-narration-content>{learning && isPhysicsLesson ? fact.physics_lesson.question : isIndianPoliticsLesson ? fact.indian_politics_lesson.hook : isHistoryLesson ? fact.history_lesson.hook : isCultureLesson ? fact.culture_lesson.hook : isDrinksLesson ? fact.drinks_lesson.hook : isNatureLesson ? fact.nature_lesson.hook : isAgricultureLesson ? fact.agriculture_lesson.hook : isEconomicsLesson ? fact.economics_lesson.hook : isTechnologyLesson ? fact.technology_lesson.hook : isGeographyLesson ? fact.geography_lesson.hook : isFashionLesson ? fact.fashion_lesson.hook : isFoodLesson ? fact.food_lesson.hook : fact.headline_fact}</p>
          <Meta fact={fact} />
          {isCountryProfile && <PhotoCredit credit={countryVisual.asset?.credit} />}
          {(isIndiaLesson || isFoodLesson || isFashionLesson || isGeographyLesson || isTechnologyLesson || isEconomicsLesson || isAgricultureLesson || isNatureLesson || isDrinksLesson || isCultureLesson || isHistoryLesson || isIndianPoliticsLesson) && <PhotoCredit credit={fact.image_credits?.cover} />}
        </div>
      </header>

      {!learning && !fact.country_profile?.guide && <nav className="reading-nav" aria-label="On this page">
        <div className="reading-nav-glass">
          {isDrinksLesson&&<a href="#drinks-opening">Opening</a>}
          <a href="#overview">{isCountryProfile?'Start here':isDrinksLesson?'Meet the drink':'Overview'}</a>
          {isIndianPoliticsLesson ? <>
            <a href="#politics-context">Context</a><a href="#politics-actors">Who does what</a><a href="#politics-process">The process</a><a href="#politics-rules">Rules & practice</a><a href="#politics-example">Example</a><a href="#politics-accountability">Accountability</a><a href="#politics-citizen">Citizens</a>
          </> : isHistoryLesson ? <>
            <a href="#history-setting">Setting</a><a href="#history-causes">Causes</a><a href="#history-chronology">Chronology</a>
            <a href="#history-people">People & choices</a><a href="#history-evidence">Evidence</a><a href="#history-india">India</a>
            <a href="#history-mechanism">How it worked</a><a href="#history-consequences">Consequences</a><a href="#history-legacy">Legacy</a>
          </> : isCultureLesson ? <>
            <a href="#culture-origins">Place & history</a><a href="#culture-daily-life">Daily life</a>
            <a href="#culture-worldview">Values</a><a href="#culture-markers">Traditions</a>
            <a href="#culture-india">India connections</a><a href="#culture-explanation">Why it evolved</a>
            <a href="#culture-spread">Around the world</a><a href="#remember">Takeaways</a>
          </> : isDrinksLesson ? <>
            <a href="#drinks-origin">Story</a><a href="#drinks-method">Making</a>
            {fact.drinks_lesson.science.length>0&&<a href="#drinks-science">Science</a>}
            <a href="#drinks-recipe">Make it</a><a href="#drinks-variations">Explore</a><a href="#drinks-check">Takeaways</a>
          </> : isNatureLesson ? <>
            {fact.nature_lesson.recognition_features.length>0&&<a href="#nature-recognition">Look closely</a>}
            <a href="#nature-explanation">Explanation</a>
            {fact.nature_lesson.natural_connections.length>0&&<a href="#nature-connections">Connections</a>}
            <a href="#nature-example">Real example</a>
            {fact.nature_lesson.notice_it_yourself&&<a href="#nature-observation">Notice it yourself</a>}
            <a href="#nature-check">Remember</a>
          </> : isAgricultureLesson ? <>
            <a href="#agriculture-context">Field context</a>
            <a href="#agriculture-process">How it works</a>
            <a href="#agriculture-case">Indian example</a>
            <a href="#agriculture-tradeoffs">Trade-offs</a>
            <a href="#agriculture-limits">Limits</a>
            <a href="#agriculture-check">Remember</a>
          </> : isEconomicsLesson ? <>
            <a href="#economics-mechanism">Follow the change</a>
            <a href="#economics-example">Example</a>
            {fact.economics_lesson.distributional_effects.length > 0 && <a href="#economics-effects">People & effects</a>}
            {fact.economics_lesson.real_world_case && <a href="#economics-case">Real example</a>}
            <a href="#economics-limits">Limits</a>
            <a href="#economics-check">Remember</a>
          </> : isTechnologyLesson ? <>
            <a href="#technology-system">System</a>
            <a href="#technology-walkthrough">How it works</a>
            <a href="#technology-example">Example</a>
            <a href="#technology-tradeoffs">Trade-offs</a>
            <a href="#technology-check">Remember</a>
          </> : isGeographyLesson ? <>
            <a href="#geography-location">Location</a>
            <a href="#geography-process">Explanation</a>
            <a href="#geography-example">Real example</a>
            {fact.geography_lesson.human_connections.length>0&&<a href="#geography-people">People & place</a>}
            <a href="#geography-check">Remember</a>
          </> : isFashionLesson ? <>
            <a href="#fashion-recognition">Look closely</a>
            <a href="#fashion-context">Story</a>
            <a href="#fashion-making">Making</a>
            {fact.fashion_lesson.wearing_properties.length>0&&<a href="#fashion-feel">Feel</a>}
            {fact.fashion_lesson.practical_guide&&<a href="#fashion-practical">Everyday use</a>}
            {fact.fashion_lesson.care.length>0&&<a href="#fashion-care">Care</a>}
          </> : isFoodLesson ? <>
            <a href="#food-taste">Taste</a>
            <a href="#food-science">How it works</a>
            <a href="#food-recipe">Recipe</a>
            <a href="#food-meal">Meal & nutrition</a>
            <a href="#food-variations">Variations</a>
          </> : isIndiaLesson ? <>
            <a href="#india-background">Context</a>
            <a href="#india-explanation">Explore the idea</a>
            <a href="#india-case-study">A closer look</a>
            <a href="#india-check">Remember</a>
          </> : isCountryProfile ? <>
            <a href="#country-essentials">Essentials & map</a>
            <a href="#country-life">Life & stories</a>
            <a href="#country-check">Remember</a>
          </> : isIndianLawLesson ? <>
            <a href="#law-rule">The rule</a>
            <a href="#law-applies">When it applies</a>
            <a href="#law-explanation">Explanation</a>
            <a href="#law-example">Example</a>
            <a href="#law-check">Check understanding</a>
          </> : isConstitutionLesson ? <>
            <a href="#constitution-idea">Plain meaning</a>
            <a href="#constitution-basis">The provision</a>
            <a href="#constitution-example">Example</a>
            <a href="#constitution-limits">Limits</a>
            <a href="#constitution-check">Check understanding</a>
          </> : isPsychologyLesson ? <>
            <a href="#psychology-idea">The idea</a>
            <a href="#psychology-explanation">Explanation</a>
            <a href="#psychology-evidence">Evidence</a>
            <a href="#psychology-limits">Limits</a>
            <a href="#psychology-check">Check understanding</a>
          </> : isBiologyLesson ? <>
            <a href="#biology-idea">The idea</a>
            <a href="#biology-players">Key players</a>
            <a href="#biology-explanation">How it works</a>
            <a href="#biology-change">Change a condition</a>
            <a href="#biology-check">Check understanding</a>
          </> : isPhysicsLesson ? <>
            <a href="#physics-idea">The idea</a>
            <a href="#physics-explanation">Why it happens</a>
            <a href="#physics-example">Example</a>
            <a href="#physics-check">Check understanding</a>
            <a href="#remember">Remember</a>
          </> : <>
          {!explanationFirst && (fact.training_guide || fact.nutrition_guide) && <a href="#practice">{fact.nutrition_guide ? 'Food & portions' : 'Practice guide'}</a>}
          {hasExplore && <a href="#explore">{explanationFirst ? 'Facts & context' : 'Explore deeper'}</a>}
          {isIndianDiet && fact.nutrition_guide && <a href="#practice">Meal ideas & tips</a>}
          {isTraining && fact.training_guide && <a href="#practice">Practice guide</a>}
          {isIndianDiet && asList(fact.nutrition_guide?.food_items).length > 0 && <a href="#nutrition-labels">Nutrition labels</a>}
          {fact.timeline?.length > 0 && <a href="#timeline">Timeline</a>}
          {fact.learning_takeaways?.length > 0 && <a href="#remember">Remember</a>}
          </>}
        </div>
      </nav>}

      <div className="fact-body">
        <LearningReader fact={fact} learning={learning} Heading={NarratedHeading} narration={narration}
          onOpenImage={setEnlargedImage} onChangeDepth={stopNarration}>
        {isIndianPoliticsLesson ? <IndianPoliticsLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isHistoryLesson ? <HistoryLesson sharedLearning={Boolean(learning)} fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isCultureLesson ? <CultureLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isDrinksLesson ? <DrinksLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isNatureLesson ? <NatureLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isAgricultureLesson ? <AgricultureLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isEconomicsLesson ? <EconomicsLesson sharedLearning={Boolean(learning)} fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isTechnologyLesson ? <TechnologyLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isGeographyLesson ? <GeographyLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isFashionLesson ? <FashionLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isFoodLesson ? <FoodLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isIndiaLesson ? <IndiaLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isCountryProfile ? <CountryProfile generate={generate} fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isIndianLawLesson ? <IndianLawLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isConstitutionLesson ? <ConstitutionLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isPsychologyLesson ? <PsychologyLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isBiologyLesson ? <BiologyLesson fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : isPhysicsLesson ? <PhysicsLesson sharedLearning={Boolean(learning)} fact={fact} narration={narration} Heading={NarratedHeading} MarkdownContent={MarkdownContent} onOpenImage={setEnlargedImage} /> : <>
        <section className="fact-overview" id="overview" ref={overviewRef}>
          <NarratedHeading narrationId="overview" narration={narration} targetRef={overviewRef}>The short version</NarratedHeading>
          <MarkdownContent narration={narration}>{fact.summary || fact.headline_fact}</MarkdownContent>
          <ArticleImages fact={fact} placement="overview" onOpenImage={setEnlargedImage} />
        </section>

        {!explanationFirst && practiceSection}

        {fact.did_you_know && (
          <aside className="did-you-know" ref={didYouKnowRef}>
            <NarratedHeading narrationId="did-you-know" narration={narration} targetRef={didYouKnowRef}>Did you know?</NarratedHeading>
            <div><MarkdownContent narration={narration}>{fact.did_you_know}</MarkdownContent></div>
          </aside>
        )}

        {(fact.quote || fact.key_figure || fact.key_stat) && (
          <aside className="fact-signal">
            {fact.quote && (
              <blockquote>
                “{typeof fact.quote === 'string' ? fact.quote : fact.quote.text}”

                {fact.quote?.confidence === 'unverified' && (
                  <small style={{ marginLeft: '8px', backgroundColor: 'var(--red-9)', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7em', verticalAlign: 'middle', fontWeight: 600 }}>UNVERIFIED</small>
                )}
              </blockquote>
            )}
            {(fact.key_figure || fact.key_stat) && (
              <dl>
                {fact.key_figure && <div><dt>Key figure</dt><dd>{fact.key_figure}</dd></div>}
                {fact.key_stat && <div><dt>Key statistic</dt><dd>{fact.key_stat}</dd></div>}
              </dl>
            )}
          </aside>
        )}

        {hasExplore && (
          <section className="explore-section" id="explore" ref={exploreRef}>
            <div className="section-intro">
              <NarratedHeading narrationId="explore" narration={narration} targetRef={exploreRef}>{isIndianDiet ? 'Understand this food' : isTraining ? 'Understand the movement' : 'Explore deeper'}</NarratedHeading>
              <p data-narration-content>{isIndianDiet ? 'The explanation, the context, and what it means for your plate.' : isTraining ? 'What it is, how it works, and why it matters—before the practical details.' : 'Open only the parts you want to follow.'}</p>
            </div>
            <div className="disclosure-list">
              {hasContext && (
                <Disclosure title={explanationFirst ? 'The facts and why they matter' : 'The story and its significance'} description={explanationFirst ? 'Key explanations and their everyday relevance' : 'Background, origins, and why this matters'} narration={narration} open={explanationFirst}>
                  <ReadingBlock title="The full story" text={storyText} narration={narration} />
                  <ReadingBlock title="How it began" text={fact.history} narration={narration} />
                  <ReadingBlock title="Why it matters" text={fact.why_it_matters} narration={narration} />
                </Disclosure>
              )}
              {hasMechanics && (
                <Disclosure title="How it works" description="Mechanisms, variants, and step-by-step detail" narration={narration} open={explanationFirst}>
                  <ReadingBlock text={mechanicsText} narration={narration} />
                  <ArticleImages fact={fact} placement="explanation" onOpenImage={setEnlargedImage} />
                  <ReadingBlock title="Technical detail" text={technicalText} narration={narration} />
                  {breakdown.key_mechanisms_or_types?.length > 0 && (
                    <ReadingBlock title="Mechanisms and types" narration={narration}>
                      <ul className="mechanisms-list">{breakdown.key_mechanisms_or_types.map((item) => <li key={item} data-narration-content>{item}</li>)}</ul>
                    </ReadingBlock>
                  )}
                  {breakdown.step_by_step_process?.length > 0 && (
                    <ReadingBlock title="The process" narration={narration}>
                      <ol className="process-list">{breakdown.step_by_step_process.map((item) => <li key={item} data-narration-content>{item}</li>)}</ol>
                    </ReadingBlock>
                  )}
                  {breakdown.detailed_processes?.length > 0 && breakdown.detailed_processes.map((proc, i) => (
                    <ReadingBlock key={`proc-${i}`} title={proc.title} narration={narration}>
                      <p data-narration-content>{proc.description}</p>
                      {proc.steps?.length > 0 && (
                        <ol className="process-list">
                          {proc.steps.map((step, j) => <li key={j} data-narration-content>{step}</li>)}
                        </ol>
                      )}
                    </ReadingBlock>
                  ))}
                </Disclosure>
              )}
              {hasWorld && (
                <Disclosure title="In the world" description="Applications, regions, and cultural context" narration={narration}>
                  <ReadingBlock title="Real-world application" text={breakdown.real_world_application} narration={narration} />
                  <ReadingBlock title="Impact on India" text={fact.impact_on_india} narration={narration} />
                  <ReadingBlock title="Cultural significance" text={fact.cultural_significance} narration={narration} />
                  <ReadingBlock title="Global comparison" text={typeof fact.global_comparison === 'string' ? fact.global_comparison : undefined} narration={narration}>
                    {typeof fact.global_comparison === 'object' && fact.global_comparison !== null && (
                      <>
                        <p data-narration-content>{fact.global_comparison.summary}</p>
                        <ul>
                          {fact.global_comparison.comparisons?.map((c, i) => (
                            <li key={i} data-narration-content><strong>{c.country}:</strong> {c.comparison_point}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </ReadingBlock>
                </Disclosure>
              )}
              {hasSurprises && (
                <Disclosure title="Surprises and misconceptions" description="The details that are easy to miss" narration={narration}>
                  {breakdown.fascinating_trivia?.length > 0 && (
                    <ReadingBlock title="Unexpected details" narration={narration}>
                      <ul>{breakdown.fascinating_trivia.map((item) => <li key={item} data-narration-content>{item}</li>)}</ul>
                    </ReadingBlock>
                  )}
                  {fact.common_misconceptions?.length > 0 && (
                    <ReadingBlock title="Common misconceptions" narration={narration}>
                      <ul className="misconceptions-list">
                        {fact.common_misconceptions.map((item, i) => (
                          <li key={i} data-narration-content className="misconception-card">
                            {typeof item === 'string' ? <p>{item}</p> : (
                              <div className="misconception-grid">
                                <div className="mc-myth">
                                  <span className="mc-label">Myth</span>
                                  <p>{item.myth}</p>
                                </div>
                                <div className="mc-reality">
                                  <span className="mc-label">Reality</span>
                                  <p>{item.reality}</p>
                                </div>
                                {item.evidence && (
                                  <div className="mc-evidence">
                                    <span className="mc-label">Evidence</span>
                                    <p>{item.evidence}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    </ReadingBlock>
                  )}
                </Disclosure>
              )}
            </div>
          </section>
        )}

        {explanationFirst && practiceSection}

        {fact.timeline?.length > 0 && (
          <section className="timeline-section" id="timeline" ref={timelineRef}>
            <div className="section-intro">
              <NarratedHeading narrationId="timeline" narration={narration} targetRef={timelineRef}>Across time</NarratedHeading>
              <p data-narration-content>The moments that shaped this story.</p>
            </div>
            <ol className="timeline-track">{fact.timeline.map((item) => (
              <li key={`${item.year}-${item.event}`}>
                <time data-narration-content>{item.year}</time>
                <div className="timeline-entry">
                  <span className="timeline-node" aria-hidden="true" />
                  <p data-narration-content>{item.event}</p>
                </div>
              </li>
            ))}</ol>
          </section>
        )}

        {fact.learning_takeaways?.length > 0 && (
          <section className="takeaway-section" id="remember" ref={takeawaysRef}>
            <div className="section-intro">
              <NarratedHeading narrationId="takeaways" narration={narration} targetRef={takeawaysRef}>Keep these with you</NarratedHeading>
              <p data-narration-content>The essential ideas, distilled.</p>
            </div>
            <ul>{fact.learning_takeaways.map((item) => <li key={item} data-narration-content>{item}</li>)}</ul>
          </section>
        )}

        </>}

        </LearningReader>
        {hasTaxonomy && (
          <section className="fact-taxonomy" aria-label="Fact classification">
            {fact.tags?.length > 0 && (
              <div ref={tagsRef}>
                <NarratedHeading narrationId="tags" narration={narration} targetRef={tagsRef}>Filed under</NarratedHeading>
                <ul>{fact.tags.map((tag) => <li key={tag} data-narration-content>{tag}</li>)}</ul>
              </div>
            )}
            {fact.related_categories?.length > 0 && (
              <div ref={relatedRef}>
                <NarratedHeading narrationId="related" narration={narration} targetRef={relatedRef}>Related subjects</NarratedHeading>
                <ul>{fact.related_categories.map((category) => <li key={category} data-narration-content>{formatCategory(category)}</li>)}</ul>
              </div>
            )}
          </section>
        )}

        {fact.share_text && (
          <section className="share-section" ref={shareRef}>
            <div>
              <NarratedHeading narrationId="share" narration={narration} targetRef={shareRef}>Pass it on</NarratedHeading>
              <p data-narration-content>{normalizeMarkdown(fact.share_text)}</p>
            </div>
            <button type="button" onClick={copyShareText}>
              <CopyIcon />
              <span>{copyStatus === 'copied' ? 'Copied' : copyStatus === 'error' ? 'Copy failed' : 'Copy fact'}</span>
            </button>
            <span className="sr-only" role="status" aria-live="polite">
              {copyStatus === 'copied' ? 'Fact copied to clipboard.' : copyStatus === 'error' ? 'Could not copy the fact.' : ''}
            </span>
          </section>
        )}

        {referenceCount(fact) > 0 && (
          <div className="source-section-wrap">
            <details className="source-section" ref={sourcesRef}>
              <summary>Sources and references <span>{referenceCount(fact)}</span></summary>
              <EvidenceReferences fact={fact} />
            </details>
            <NarrationButton
              narrationId="sources"
              narration={narration}
              getContent={() => sourcesRef.current}
              prepare={() => { sourcesRef.current.open = true }}
              label="references"
              className="source-listen"
            />
          </div>
        )}

        {!(isPhysicsLesson || isBiologyLesson || isPsychologyLesson || isConstitutionLesson || isIndianLawLesson || isCountryProfile || isIndiaLesson || isFoodLesson || isFashionLesson || isGeographyLesson || isTechnologyLesson || isEconomicsLesson || isAgricultureLesson || isNatureLesson || isDrinksLesson || isCultureLesson || isHistoryLesson || isIndianPoliticsLesson) && <>
          {!hasMechanics && <ArticleImages fact={fact} placement="explanation" onOpenImage={setEnlargedImage} />}
          <ArticleImages fact={fact} placement="example" onOpenImage={setEnlargedImage} />
          <ArticleImages fact={fact} placement="limits" onOpenImage={setEnlargedImage} />
        </>}
        <ImageStatus fact={fact} />
        <footer className="fact-end">
          <span aria-hidden="true" />
          <p>Curiosity is better when it continues.</p>
          <button type="button" onClick={leaveFact}>Discover another fact <ArrowIcon /></button>
        </footer>
        <span className="sr-only" role="status" aria-live="polite">{narrationState.error}</span>
      </div>

      {enlargedImage && <ImageLightbox image={enlargedImage} onClose={() => setEnlargedImage(null)} />}
    </article>
  )
}

function VerdictBadge({ verdict, confidence }) {
  const config = {
    BUSTED: { label: 'Busted', className: 'verdict-busted' },
    PARTIALLY_TRUE: { label: 'Partially True', className: 'verdict-partial' },
    PLAUSIBLE: { label: 'Plausible', className: 'verdict-plausible' },
    TRUE: { label: 'True', className: 'verdict-true' },
  }
  const { label, className } = config[verdict] || config.BUSTED
  return (
    <div className={`verdict-badge ${className}`}>
      <span className="verdict-label">{label}</span>
      {confidence && <span className="verdict-confidence">{confidence} evidence</span>}
    </div>
  )
}

function EvidenceCard({ item, fact }) {
  const title = item.study || item.title || 'Evidence'
  const finding = item.finding || item.evidence || item.summary
  return (
    <div className="evidence-card">
      <div className="evidence-header">
        <strong>{title}</strong>
        {item.year && <span className="evidence-year">{item.year}</span>}
      </div>
      {finding && <p className="evidence-finding" data-narration-content>{finding}</p>}

    </div>
  )
}

function MythBusterView({ fact, onReset, onBack }) {
  const learning = learningFor(fact)
  const articleRef = useRef(null)
  const heroRef = useRef(null)
  const mythTruthRef = useRef(null)
  const contextRef = useRef(null)
  const psychologyRef = useRef(null)
  const evidenceRef = useRef(null)
  const grainRef = useRef(null)
  const originRef = useRef(null)
  const counterRef = useRef(null)
  const explainRef = useRef(null)
  const takeawaysRef = useRef(null)
  const timelineRef = useRef(null)
  const miscRef = useRef(null)
  const tagsRef = useRef(null)
  const relatedRef = useRef(null)
  const sourcesRef = useRef(null)
  const shareRef = useRef(null)
  const stopVoiceRef = useRef(null)
  const speechRunRef = useRef(0)
  const [readingProgress, setReadingProgress] = useState(0)
  const [copyStatus, setCopyStatus] = useState('idle')
  const [enlargedImage, setEnlargedImage] = useState(null)
  const [narrationState, setNarrationState] = useState({
    paragraphId: null, status: 'idle', sentenceIndex: -1, sentences: [], error: '',
  })

  function stopNarration() {
    speechRunRef.current += 1
    window.responsiveVoice?.cancel()
    clearNarrationHighlight()
    setNarrationState({ paragraphId: null, status: 'idle', sentenceIndex: -1, sentences: [], error: '' })
  }

  function toggleNarration(paragraphId, contentRoot) {
    if (narrationState.paragraphId === paragraphId && ['loading', 'playing'].includes(narrationState.status)) {
      stopNarration()
      return
    }
    if (!window.responsiveVoice) {
      setNarrationState({ paragraphId, status: 'error', sentenceIndex: -1, sentences: [], error: 'The voice reader did not load. Refresh the page and try again.' })
      return
    }
    const sentences = collectNarrationSentences(contentRoot)
    if (!sentences.length) return
    speechRunRef.current += 1
    const run = speechRunRef.current
    window.responsiveVoice.cancel()
    setNarrationState({ paragraphId, status: 'loading', sentenceIndex: -1, sentences, error: '' })
    const speakSentence = (index) => {
      if (run !== speechRunRef.current) return
      if (index >= sentences.length) {
        clearNarrationHighlight()
        setNarrationState({ paragraphId: null, status: 'idle', sentenceIndex: -1, sentences: [], error: '' })
        return
      }
      clearNarrationHighlight()
      if (!window.CSS?.highlights || typeof window.Highlight !== 'function') {
        sentences[index].element.classList.add('is-spoken-content')
      }
      highlightSentence(sentences[index].element, sentences[index])
      setNarrationState({ paragraphId, status: 'playing', sentenceIndex: index, sentences, error: '' })
      window.responsiveVoice.speak(sentences[index].text, 'Hindi Male', {
        onstart: () => { if (run === speechRunRef.current) setNarrationState({ paragraphId, status: 'playing', sentenceIndex: index, sentences, error: '' }) },
        onend: () => speakSentence(index + 1),
        onerror: () => {
          if (run !== speechRunRef.current) return
          clearNarrationHighlight()
          setNarrationState({ paragraphId, status: 'error', sentenceIndex: -1, sentences, error: 'This section could not be played.' })
        },
      })
    }
    speakSentence(0)
  }

  const narration = { ...narrationState, toggle: toggleNarration }
  function leaveFact() { stopVoiceRef.current?.(); onReset() }

  async function copyShareText() {
    try { await navigator.clipboard.writeText(normalizeMarkdown(fact.share_text)); setCopyStatus('copied') }
    catch { setCopyStatus('error') }
    window.setTimeout(() => setCopyStatus('idle'), 2200)
  }

  useEffect(() => {
    let frame
    const updateProgress = () => {
      const article = articleRef.current
      if (!article) return
      const distance = Math.max(1, article.scrollHeight - window.innerHeight)
      setReadingProgress(Math.min(1, Math.max(0, (window.scrollY - article.offsetTop) / distance)))
    }
    const onScroll = () => { window.cancelAnimationFrame(frame); frame = window.requestAnimationFrame(updateProgress) }
    updateProgress()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])

  useEffect(() => {
    stopVoiceRef.current = stopNarration
    const cancelOnPageExit = () => { speechRunRef.current += 1; window.responsiveVoice?.cancel() }
    window.addEventListener('pagehide', cancelOnPageExit)
    return () => {
      speechRunRef.current += 1; window.responsiveVoice?.cancel(); clearNarrationHighlight()
      window.removeEventListener('pagehide', cancelOnPageExit); stopVoiceRef.current = null
    }
  }, [fact])

  const hasEvidence = fact.debunk_evidence?.length > 0
  const hasTimeline = fact.timeline?.length > 0
  const hasMisconceptions = fact.common_misconceptions?.length > 0
  const breakdown = fact.in_depth_breakdown || {}
  const firstMisconception = fact.common_misconceptions?.find((item) => item && typeof item === 'object')
  const mythText = fact.myth_statement || firstMisconception?.myth || fact.topic
  const truthText = fact.the_reality || fact.summary || firstMisconception?.reality || fact.headline_fact
  const originText = fact.myth_origin || fact.history
  const mechanicsText = fact.core_mechanics || fact.how_it_works
  const hasBackground = Boolean(originText || fact.why_it_matters)
  const hasMechanics = Boolean(
    mechanicsText || fact.images?.how_it_works || breakdown.scientific_or_technical_detail
    || breakdown.key_mechanisms_or_types?.length || breakdown.step_by_step_process?.length
    || breakdown.detailed_processes?.length,
  )
  const hasWorldContext = Boolean(
    breakdown.real_world_application || fact.impact_on_india || fact.cultural_significance
    || fact.global_comparison,
  )
  const hasExtraContext = Boolean(
    breakdown.fascinating_trivia?.length || hasMisconceptions
    || fact.counter_arguments || fact.how_to_explain,
  )
  const hasExplore = hasBackground || hasMechanics || hasWorldContext || hasExtraContext
  const hasTaxonomy = fact.tags?.length > 0 || fact.related_categories?.length > 0

  return (
    <article className="mythbuster-view" ref={articleRef}>
      <span className="reading-progress mythbuster-progress" aria-hidden="true">
        <i style={{ transform: `scaleX(${readingProgress})` }} />
      </span>
      <nav className="fact-nav mythbuster-nav" aria-label="Myth controls">
        <Link to="/" className="fact-wordmark" onClick={() => stopVoiceRef.current?.()}><span aria-hidden="true" />The Curiosity Archive</Link>
        <span className="fact-category mythbuster-category-badge">
          {fact.emoji_icon && <span className="fact-emoji" aria-hidden="true">{fact.emoji_icon}</span>}
          {SPECIALIZED_MYTH_CATEGORIES[fact.category] || (fact.category === 'nutrition_myths' ? 'Nutrition Myths' : 'Mythbusters')}{fact.myth_sub_category ? ` · ${fact.myth_sub_category}` : ''}
        </span>
        <div className="fact-nav-actions">
          <button type="button" onClick={onBack}>Back</button>
          <button type="button" onClick={leaveFact}>{learning ? 'Explore another claim' : 'Bust another myth'}</button>
        </div>
      </nav>

      <header className="fact-hero mythbuster-hero" id="myth-top" ref={heroRef}>
        {fact.images?.cover && <div className="fact-hero-bg" style={{ backgroundImage: `url(${fact.images.cover})` }} />}
        <div className="fact-hero-content mythbuster-hero-content">
          <p className="myth-statement-label">{learning ? 'Claim under review' : 'Myth under review'}</p>
          <h1 className="mythbuster-title" data-narration-content>{fact.topic}</h1>
          {mythText && mythText !== fact.topic && (
            <p className="myth-statement-text" data-narration-content>“{mythText}”</p>
          )}
          {!learning && fact.verdict && <VerdictBadge verdict={fact.verdict} confidence={fact.verdict_confidence} />}
          {!learning && fact.headline_fact && <p className="mythbuster-headline" data-narration-content>{fact.headline_fact}</p>}
          <Meta fact={fact} />
        </div>
      </header>

      {!learning && <nav className="reading-nav mythbuster-reading-nav" aria-label="On this page">
        <div className="reading-nav-glass">
          <a href="#myth-truth">Myth vs Truth</a>
          {fact.did_you_know && <a href="#myth-context">Context</a>}
          {hasEvidence && <a href="#evidence">Evidence</a>}
          {hasExplore && <a href="#mb-explore">Explore deeper</a>}
          {hasTimeline && <a href="#myth-timeline">Timeline</a>}
        </div>
      </nav>}

      <div className="fact-body mythbuster-body">
        <LearningReader fact={fact} learning={learning} Heading={NarratedHeading} narration={narration}
          onOpenImage={setEnlargedImage} onChangeDepth={stopNarration}
          verdict={learning && <VerdictBadge verdict={fact.verdict} confidence={fact.verdict_confidence} />}
          evidence={hasEvidence && fact.debunk_evidence.map((item, i) => <EvidenceCard key={i} item={item} fact={fact} />)}>
        {/* Myth vs Truth */}
        <section className="mb-myth-truth-section" id="myth-truth" ref={mythTruthRef}>
          <NarratedHeading narrationId="myth-truth" narration={narration} targetRef={mythTruthRef}>{learning ? 'The claim and the evidence' : 'The myth vs the truth'}</NarratedHeading>
          <div className="mb-comparison">
            <div className="mb-side mb-myth-side">
              <span className="mb-side-label mb-side-myth">{learning ? 'The claim' : 'The Myth'}</span>
              <ArticleImages fact={fact} slot="myth_visual" onOpenImage={setEnlargedImage} />
              <MarkdownContent narration={narration}>{mythText}</MarkdownContent>
            </div>
            <div className="mb-side mb-truth-side">
              <span className="mb-side-label mb-side-truth">{learning ? 'What we know' : 'The Truth'}</span>
              <ArticleImages fact={fact} slot="truth_visual" onOpenImage={setEnlargedImage} />
              <MarkdownContent narration={narration}>{truthText}</MarkdownContent>
            </div>
          </div>
          <ArticleImages fact={fact} slot="overview" onOpenImage={setEnlargedImage} />
        </section>

        {fact.did_you_know && (
          <aside className="did-you-know mb-context-note" id="myth-context" ref={contextRef}>
            <NarratedHeading narrationId="mb-context" narration={narration} targetRef={contextRef}>Did you know?</NarratedHeading>
            <div><MarkdownContent narration={narration}>{fact.did_you_know}</MarkdownContent></div>
          </aside>
        )}

        {/* Grain of Truth */}
        {fact.grain_of_truth && (
          <aside className="mb-grain-section" id="grain" ref={grainRef}>
            <NarratedHeading narrationId="grain" narration={narration} targetRef={grainRef}>The grain of truth</NarratedHeading>
            <MarkdownContent narration={narration} standalone>{fact.grain_of_truth}</MarkdownContent>
          </aside>
        )}

        {/* Why You Believed It */}
        {fact.spread_psychology && (
          <section className="mb-psychology-section" id="psychology" ref={psychologyRef}>
            <div className="section-intro">
              <NarratedHeading narrationId="psychology" narration={narration} targetRef={psychologyRef}>{learning ? 'Why the claim spreads' : 'Why you believed it'}</NarratedHeading>
              <p data-narration-content>The cognitive biases at work.</p>
            </div>
            <MarkdownContent narration={narration} standalone>{fact.spread_psychology}</MarkdownContent>
          </section>
        )}

        {/* Evidence */}
        {!learning && hasEvidence && (
          <section className="mb-evidence-section" id="evidence" ref={evidenceRef}>
            <div className="section-intro">
              <NarratedHeading narrationId="evidence" narration={narration} targetRef={evidenceRef}>The evidence</NarratedHeading>
              <p data-narration-content>Peer-reviewed studies and data.</p>
            </div>
            <div className="mb-evidence-grid">
              {fact.debunk_evidence.map((item, i) => <EvidenceCard key={`ev-${i}`} item={item} fact={fact} />)}
            </div>
          </section>
        )}

        {/* Quote & Key Stats */}
        {(fact.quote || fact.key_figure || fact.key_stat) && (
          <aside className="fact-signal mythbuster-signal">
            {fact.quote && (
              <blockquote>
                “{typeof fact.quote === 'string' ? fact.quote : fact.quote.text}”

                {fact.quote?.confidence === 'unverified' && (
                  <small style={{ marginLeft: '8px', backgroundColor: 'var(--red-9, #e03131)', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7em', verticalAlign: 'middle', fontWeight: 600 }}>UNVERIFIED</small>
                )}
              </blockquote>
            )}
            {(fact.key_figure || fact.key_stat) && (
              <dl>
                {fact.key_figure && <div><dt>Key figure</dt><dd>{fact.key_figure}</dd></div>}
                {fact.key_stat && <div><dt>Key statistic</dt><dd>{fact.key_stat}</dd></div>}
              </dl>
            )}
          </aside>
        )}

        {/* Explore deeper */}
        {hasExplore && <section className="explore-section mb-explore" id="mb-explore" ref={originRef}>
          <div className="section-intro">
            <NarratedHeading narrationId="mb-explore" narration={narration} targetRef={originRef}>Explore deeper</NarratedHeading>
            <p data-narration-content>Trace the claim, test the science, and see its real-world effects.</p>
          </div>
          <div className="disclosure-list">
            {hasBackground && (
              <Disclosure title="Where the myth came from" description="History, transmission, and why correction matters" narration={narration}>
                <ReadingBlock title="The origin story" text={originText} narration={narration} />
                <ReadingBlock title="Why it matters" text={fact.why_it_matters} narration={narration} />
              </Disclosure>
            )}
            {hasMechanics && (
              <Disclosure title="What the science shows" description="Mechanisms, biological evidence, and step-by-step processes" narration={narration}>
                <ReadingBlock text={mechanicsText} narration={narration} />
                <ArticleImages fact={fact} slot="how_it_works" onOpenImage={setEnlargedImage} />
                <ReadingBlock title="Technical detail" text={breakdown.scientific_or_technical_detail} narration={narration} />
                {breakdown.key_mechanisms_or_types?.length > 0 && (
                  <ReadingBlock title="Key mechanisms" narration={narration}>
                    <ul className="mechanisms-list">{breakdown.key_mechanisms_or_types.map((item) => <li key={item} data-narration-content>{item}</li>)}</ul>
                  </ReadingBlock>
                )}
                {breakdown.step_by_step_process?.length > 0 && (
                  <ReadingBlock title="The process" narration={narration}>
                    <ol className="process-list">{breakdown.step_by_step_process.map((item) => <li key={item} data-narration-content>{item}</li>)}</ol>
                  </ReadingBlock>
                )}
                {breakdown.detailed_processes?.map((process, index) => (
                  <ReadingBlock key={`${process.title}-${index}`} title={process.title} narration={narration}>
                    {process.description && <p data-narration-content>{process.description}</p>}
                    {process.steps?.length > 0 && (
                      <ol className="process-list">{process.steps.map((step, stepIndex) => <li key={stepIndex} data-narration-content>{step}</li>)}</ol>
                    )}
                  </ReadingBlock>
                ))}
              </Disclosure>
            )}
            {hasWorldContext && (
              <Disclosure title="Why the myth matters in the world" description="Medicine, culture, India, and global context" narration={narration}>
                <ReadingBlock title="Real-world application" text={breakdown.real_world_application} narration={narration} />
                <ReadingBlock title="Impact on India" text={fact.impact_on_india} narration={narration} />
                <ReadingBlock title="Cultural significance" text={fact.cultural_significance} narration={narration} />
                <ReadingBlock title="Global comparison" text={typeof fact.global_comparison === 'string' ? fact.global_comparison : undefined} narration={narration}>
                  {typeof fact.global_comparison === 'object' && fact.global_comparison !== null && (
                    <>
                      {fact.global_comparison.summary && <p data-narration-content>{fact.global_comparison.summary}</p>}
                      {fact.global_comparison.comparisons?.length > 0 && (
                        <ul>{fact.global_comparison.comparisons.map((comparison, index) => (
                          <li key={`${comparison.country}-${index}`} data-narration-content><strong>{comparison.country}:</strong> {comparison.comparison_point}</li>
                        ))}</ul>
                      )}
                    </>
                  )}
                </ReadingBlock>
              </Disclosure>
            )}
            {hasExtraContext && (
              <Disclosure title="Test the surrounding claims" description="Related misconceptions, evidence, and memorable context" narration={narration}>
                <ReadingBlock title="What believers say" text={fact.counter_arguments} narration={narration} />
                <ReadingBlock title="How to explain the truth" text={fact.how_to_explain} narration={narration} />
                {breakdown.fascinating_trivia?.length > 0 && (
                  <ReadingBlock title="Unexpected context" narration={narration}>
                    <ul>{breakdown.fascinating_trivia.map((item) => <li key={item} data-narration-content>{item}</li>)}</ul>
                  </ReadingBlock>
                )}
                {hasMisconceptions && (
                  <ReadingBlock title="Related claims" narration={narration}>
                    <ul className="misconceptions-list">
                      {fact.common_misconceptions.map((item, i) => (
                        <li key={i} data-narration-content className="misconception-card">
                          {typeof item === 'string' ? <p>{item}</p> : (
                            <div className="misconception-grid">
                              <div className="mc-myth"><span className="mc-label">Myth</span><p>{item.myth}</p></div>
                              <div className="mc-reality"><span className="mc-label">Reality</span><p>{item.reality}</p></div>
                              {item.evidence && <div className="mc-evidence"><span className="mc-label">Evidence</span><p>{item.evidence}</p></div>}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </ReadingBlock>
                )}
              </Disclosure>
            )}
          </div>
        </section>}

        {/* Timeline */}
        {hasTimeline && (
          <section className="timeline-section mb-timeline" id="myth-timeline" ref={timelineRef}>
            <div className="section-intro">
              <NarratedHeading narrationId="myth-timeline" narration={narration} targetRef={timelineRef}>How the myth evolved</NarratedHeading>
              <p data-narration-content>Key moments in the life of this misconception.</p>
            </div>
            <ol className="timeline-track">{fact.timeline.map((item) => (
              <li key={`${item.year}-${item.event}`}>
                <time data-narration-content>{item.year}</time>
                <div className="timeline-entry">
                  <span className="timeline-node" aria-hidden="true" />
                  <p data-narration-content>{item.event}</p>
                </div>
              </li>
            ))}</ol>
          </section>
        )}

        </LearningReader>
        {/* Takeaways */}
        {!learning && fact.learning_takeaways?.length > 0 && (
          <section className="takeaway-section mb-takeaways" id="mb-remember" ref={takeawaysRef}>
            <div className="section-intro">
              <NarratedHeading narrationId="mb-takeaways" narration={narration} targetRef={takeawaysRef}>Critical thinking takeaways</NarratedHeading>
              <p data-narration-content>Skills to spot similar myths in the future.</p>
            </div>
            <ul>{fact.learning_takeaways.map((item) => <li key={item} data-narration-content>{item}</li>)}</ul>
          </section>
        )}

        {hasTaxonomy && (
          <section className="fact-taxonomy mb-taxonomy" aria-label="Myth classification" ref={miscRef}>
            {fact.tags?.length > 0 && (
              <div ref={tagsRef}>
                <NarratedHeading narrationId="mb-tags" narration={narration} targetRef={tagsRef}>Filed under</NarratedHeading>
                <ul>{fact.tags.map((tag) => <li key={tag} data-narration-content>{tag}</li>)}</ul>
              </div>
            )}
            {fact.related_categories?.length > 0 && (
              <div ref={relatedRef}>
                <NarratedHeading narrationId="mb-related" narration={narration} targetRef={relatedRef}>Continue exploring</NarratedHeading>
                <ul>{fact.related_categories.map((category) => <li key={category} data-narration-content>{formatCategory(category)}</li>)}</ul>
              </div>
            )}
          </section>
        )}

        {/* Share */}
        {fact.share_text && (
          <section className="share-section mb-share" ref={shareRef}>
            <div>
              <NarratedHeading narrationId="mb-share" narration={narration} targetRef={shareRef}>Share this debunk</NarratedHeading>
              <p data-narration-content>{normalizeMarkdown(fact.share_text)}</p>
            </div>
            <button type="button" onClick={copyShareText}>
              <CopyIcon />
              <span>{copyStatus === 'copied' ? 'Copied' : copyStatus === 'error' ? 'Copy failed' : 'Copy debunk'}</span>
            </button>
            <span className="sr-only" role="status" aria-live="polite">
              {copyStatus === 'copied' ? 'Debunk copied to clipboard.' : copyStatus === 'error' ? 'Could not copy.' : ''}
            </span>
          </section>
        )}

        {/* Sources */}
        {referenceCount(fact) > 0 && (
          <div className="source-section-wrap">
            <details className="source-section" ref={sourcesRef}>
              <summary>Sources and references <span>{referenceCount(fact)}</span></summary>
              <EvidenceReferences fact={fact} />
            </details>
            <NarrationButton narrationId="mb-sources" narration={narration} getContent={() => sourcesRef.current} prepare={() => { sourcesRef.current.open = true }} label="references" className="source-listen" />
          </div>
        )}

        <ImageStatus fact={fact} />
        <footer className="fact-end mythbuster-end">
          <span aria-hidden="true" />
          <p>{learning ? 'What evidence would change your mind?' : 'Every myth busted is a step toward clearer thinking.'}</p>
          <button type="button" onClick={leaveFact}>{learning ? 'Explore another claim' : 'Bust another myth'} <ArrowIcon /></button>
        </footer>
        <span className="sr-only" role="status" aria-live="polite">{narrationState.error}</span>
      </div>

      {enlargedImage && <ImageLightbox image={enlargedImage} onClose={() => setEnlargedImage(null)} />}
    </article>
  )
}

function FactPage({ cache, onBack, onReset, generate }) {
  const navigationType = useNavigationType()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const url = `${location.pathname}${location.search}`
  function cachedFact() {
    const fact = cache.get(url)
    return matchesFact(fact, params) ? fact : null
  }
  const [data, setData] = useState(() => ({ fact: cachedFact(), error: '' }))
  const [retry, setRetry] = useState(0)
  const rootRef = usePageScroll(Boolean(data.fact || data.error))

  useEffect(() => {
    const controller = new AbortController()
    const existing = cachedFact()
    if (existing) {
      setData({ fact: existing, error: '' })
    } else {
      setData({ fact: null, error: '' })
      fetchFact(new URLSearchParams(location.search), controller.signal)
        .then((fact) => {
          if (controller.signal.aborted) return
          cache.set(url, fact)
          setData({ fact, error: '' })
        })
        .catch((error) => { if (error.name !== 'AbortError') setData({ fact: null, error: error.message }) })
    }
    return () => controller.abort()
  }, [url, cache, retry])

  const jobId = params.get('job')
  const pollImagesNeeded = shouldPollImages(data.fact)
  const countryPhotoHash=hasCountryProfile(data.fact)?data.fact.content_hash:null
  useEffect(()=>{
    if(!countryPhotoHash||data.fact?.country_photo_enrichment?.status==='completed'&&data.fact?.country_photo_enrichment?.version===4)return
    if(jobId&&pollImagesNeeded)return
    const controller=new AbortController()
    enrichCountryPhotos(data.fact,controller.signal,media=>{
      if(controller.signal.aborted)return
      setData(current=>{
        if(current.fact?.content_hash!==countryPhotoHash)return current
        const updated={...current.fact,images:{...current.fact.images,...media.images},
          image_credits:{...current.fact.image_credits,...media.image_credits},
          country_photo_galleries:{...current.fact.country_photo_galleries,...media.country_photo_galleries},
          country_photo_enrichment:media.country_photo_enrichment,
          country_media:media.country_media||current.fact.country_media,photo_selection:media.photo_selection||current.fact.photo_selection}
        cache.set(url,updated);return {...current,fact:updated}
      })
    }).catch(()=>{}) // Optional photo enrichment never blocks the article or narration.
    return ()=>controller.abort()
  },[countryPhotoHash,url,cache,pollImagesNeeded])
  useEffect(() => {
    if (!data.fact || !pollImagesNeeded) return undefined
    const controller = new AbortController()
    let timer
    function stopImages() {
      setData((current) => ({ ...current, fact: {
        ...current.fact, image_generation: { ...current.fact?.image_generation,
          status: Object.keys(current.fact?.images || {}).length ? 'partial' : 'failed' },
      } }))
    }
    // This also bounds a stalled fetch, not only the gaps between polls.
    const mediaTimeout=Math.min(1200,Math.max(330,Number(data.fact?.image_generation?.timeout_seconds)||330))
    const deadlineTimer = window.setTimeout(() => { controller.abort(); stopImages() }, mediaTimeout*1000+15000)
    async function pollImages() {
      try {
        const result = jobId?await getFactStatus(jobId, controller.signal)
          :{status:'completed',data:{fact:await fetchFact(new URLSearchParams(location.search),controller.signal)}}
        if (controller.signal.aborted) return
        const updated = result.data?.fact
        if (result.status === 'completed' && matchesFact(updated, new URLSearchParams(location.search))) {
          cache.set(url, updated)
          setData({ fact: updated, error: '' })
          if (!shouldPollImages(updated)) return
        }
        if (result.status === 'failed') { stopImages(); return }
      } catch (error) {
        if (error.name === 'AbortError') return
        if (error.status === 404) { stopImages(); return }
      }
      if (!controller.signal.aborted) timer = window.setTimeout(pollImages, 4000)
    }
    timer = window.setTimeout(pollImages, 2000)
    return () => { controller.abort(); window.clearTimeout(timer); window.clearTimeout(deadlineTimer) }
  }, [url, jobId, pollImagesNeeded, Boolean(data.fact), cache])

  useEffect(() => {
    document.title = `${data.fact?.topic || 'Discovery'} · The Curiosity Archive`
  }, [data.fact?.topic])

  return (
    <div ref={rootRef} className={navigationType === 'PUSH' && location.state?.generated ? 'is-generated-discovery' : undefined}>
      {data.fact ? (
        MYTH_CATEGORY_IDS.includes(data.fact.category)
          ? <MythBusterView fact={data.fact} onBack={onBack} onReset={onReset} />
          : <FactView generate={generate} fact={data.fact} onBack={onBack} onReset={onReset} />
      ) : (
        <main className="route-message">
          <h1>{data.error ? 'Discovery unavailable' : 'Opening your discovery…'}</h1>
          {data.error ? <>
            <p role="alert">{data.error}</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button>
          </> : <p role="status">Finding the archived fact.</p>}
          <Link to="/discoveries/">Browse previous discoveries</Link>
          <Link to="/">Home</Link>
        </main>
      )}
    </div>
  )
}

function HomePage({ children }) {
  const rootRef = usePageScroll()
  return <div ref={rootRef}>{children}</div>
}

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const factCache = useRef(new Map())
  const archiveCache = useRef(new Map())
  const [categories, setCategories] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [categoryState, setCategoryState] = useState('loading')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [activeCategoryName, setActiveCategoryName] = useState('')
  const requestRef = useRef(null)
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false)
  const [pendingCategory, setPendingCategory] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let ignore = false

    fetchCategories(controller.signal)
      .then((items) => {
        if (ignore) return
        setCategories(items.length ? items : FALLBACK_CATEGORIES)
        setCategoryState(items.length ? 'ready' : 'fallback')
      })
      .catch((requestError) => {
        if (ignore || requestError.name === 'AbortError') return
        setCategories(FALLBACK_CATEGORIES)
        setCategoryState('fallback')
      })

    return () => {
      ignore = true
      controller.abort()
    }
  }, [])

  useEffect(() => {
    if (status !== 'processing') return undefined
    const startedAt = Date.now()
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [status])

  useEffect(() => () => {
    requestRef.current?.abort()
  }, [])

  useEffect(() => {
    if (requestRef.current || location.pathname !== '/') {
      requestRef.current?.abort()
      setStatus('idle')
      setIsApiKeyModalOpen(false)
    }
    const path = location.pathname.replace(/\/+$/, '') || '/'
    if (path === '/discoveries') document.title = 'Previous discoveries · The Curiosity Archive'
    else if (path === '/atlas') document.title = 'World atlas · The Curiosity Archive'
    else if (path !== '/fact') document.title = path === '/' ? 'The Curiosity Archive' : 'Page not found · The Curiosity Archive'
  }, [location.pathname])

  useEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previous }
  }, [])

  function goBack(fallback) {
    if (location.state?.from && window.history.state?.idx > 0) navigate(-1)
    else navigate(fallback, { replace: true })
  }

  function rememberFact(fact) { factCache.current.set(factUrl(fact), fact) }

  function handleSearchClick(event) {
    event.preventDefault()
    if (!categories.length || status === 'processing') return

    const category = selectedId
      ? categories.find((item) => item.id === selectedId)
      : categories[Math.floor(Math.random() * categories.length)]
    if (!category) return

    if (selectedId === 'country') {
      navigate('/atlas/')
      return
    }
    requestGeneration(category)
  }

  function requestGeneration(category) {
    setError('')
    setPendingCategory(category)
    setIsApiKeyModalOpen(true)
  }

  async function executeSearch(providedApiKey) {
    setIsApiKeyModalOpen(false)
    const category = pendingCategory
    if (!category) return

    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setStatus('processing')
    setError('')
    setElapsed(0)
    setActiveCategoryName(category.name || formatCategory(category.id))

    try {
      const job = await startFact(category.id, providedApiKey, controller.signal, category)
      if (!job?.job_id) throw new Error('The search began without a traceable job. Please try again.')

      const result = await waitForFact(job, controller.signal)
      if (!result.data?.fact) throw new Error('The search completed, but no readable fact returned.')
      if (controller.signal.aborted) return
      const fact = result.data.fact
      archiveCache.current.clear()
      rememberFact(fact)
      factCache.current.set(factUrl(fact, job.job_id), fact)
      setStatus('idle')
      navigate(factUrl(fact, job.job_id), { state: { from: location.pathname + location.search, generated: true } })
    } catch (requestError) {
      if (requestError.name === 'AbortError') return
      setError(requestError.message || 'The unknown stayed quiet. Please try again.')
      setStatus('error')
    }
  }

  function reset() {
    requestRef.current?.abort()
    setStatus('idle')
    setError('')
    setElapsed(0)
    setActiveCategoryName('')
    navigate('/')
  }

  const home = (
    <HomePage>
      <div className="app-root">
        <main className={`discovery-page is-${status}`}>
          <AmbientField />
          <header className="site-header">
            <Link to="/" aria-label="The Curiosity Archive home"><span />The Curiosity Archive</Link>
            <p>One fact at a time</p>
          </header>

          <div className="center-stage">
            {status === 'processing' ? (
              <SearchRitual categoryName={activeCategoryName || 'the unknown'} elapsed={elapsed} />
            ) : (
              <section className="discovery-intro">
                <h1>What are you curious about?</h1>
                <SearchForm
                  categories={categories}
                  selectedId={selectedId}
                  setSelectedId={setSelectedId}
                  onSubmit={handleSearchClick}
                  loading={categoryState === 'loading'}
                />
                <Link className="history-trigger atlas-link" to="/atlas/">Explore the world atlas <ArrowIcon /></Link>
                <Link className="history-trigger" to="/discoveries/" state={{ from: '/' }}>
                  <HistoryIcon />
                  <span>Browse previous discoveries</span>
                  <ArrowIcon />
                </Link>
                {categoryState === 'fallback' && <p className="quiet-note">The live index is unavailable, so a smaller collection is shown.</p>}
                {error && <div className="error-message" role="alert"><strong>The search went dark.</strong><span>{error}</span></div>}
              </section>
            )}
          </div>

          <footer className="site-footer">
            <span>Generated when you ask</span>
          </footer>
        </main>

      </div>
    </HomePage>
  )

  return (
    <>
        <ApiKeyModal
          isOpen={isApiKeyModalOpen}
          onClose={() => setIsApiKeyModalOpen(false)}
          onSubmit={executeSearch}
        />
    {status === 'processing' && location.pathname !== '/' && <div className="api-modal-overlay" role="status"><SearchRitual categoryName={activeCategoryName} elapsed={elapsed}/></div>}
    {error && location.pathname !== '/' && <div className="atlas-error" role="alert">{error} <button onClick={() => setError('')}>Dismiss</button></div>}
    <Routes>
      <Route path="/atlas" element={<Atlas generate={requestGeneration} />} />
      <Route path="/" element={home} />
      <Route path="/discoveries" element={<DiscoveriesPage categories={categories} cache={archiveCache.current} rememberFact={rememberFact} />} />
      <Route path="/fact" element={<FactPage generate={requestGeneration} key={`${location.pathname}${location.search}`} cache={factCache.current} onBack={() => goBack('/discoveries/')} onReset={reset} />} />
      <Route path="*" element={<main className="route-message"><h1>Page not found</h1><p>This page is not in the archive.</p><Link to="/">Return home</Link></main>} />
    </Routes>
    </>
  )
}
