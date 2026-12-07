import { useEffect, useId, useState } from 'react'
import type { CSSProperties } from 'react'
import './App.css'
import profilePic from './assets/images/profile-pic.png'
import Intro from './components/Intro'
import Education from './components/Education'
import Experience from './components/Experience'
import Projects from './components/Projects'
import Artifacts from './components/Artifacts'
import SocialsBar from './components/SocialsBar'
import SandboxTeaser from './components/SandboxTeaser'
import Sandbox, { SandboxStudy } from './pages/Sandbox'
import { studies } from './sandbox/studies'
import RevolutCard from './pages/RevolutCard'
import RevolutEnv from './pages/RevolutEnv'

// Load reveal (see .intro-rise in index.css): the dotted ring draws itself,
// the avatar settles into it, the header rises a word at a time, then the
// intro, then each section in turn.
const REVEAL_RING = 100
const REVEAL_AVATAR = 450
const REVEAL_NAME = 600
const REVEAL_WORD_STEP = 40
const REVEAL_INTRO = 800
const REVEAL_SECTIONS = 950
const REVEAL_SECTION_STEP = 120
const SECTIONS = [Experience, Projects, Artifacts, SandboxTeaser, Education]
const revealDelay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

/** Set once the reveal has started: it greets a page load, not every return home. */
let hasRevealed = false

/** Splits text into words that each rise in turn, starting at `from` ms. */
function RevealWords({ text, from }: { text: string; from: number }) {
  return text.split(' ').map((word, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span className="intro-rise inline-block" style={revealDelay(from + i * REVEAL_WORD_STEP)}>
        {word}
      </span>
    </span>
  ))
}

// Dotted ring 4px outside the 56px avatar, dotted like the article's back link.
const RING_RADIUS = 32
const RING_BOX = RING_RADIUS * 2 + 2
// ~4px between dots, stretched so a whole number fits the circumference —
// otherwise two dots bunch up where the path closes.
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS
const RING_DOT_GAP = RING_CIRCUMFERENCE / Math.round(RING_CIRCUMFERENCE / 4)

// Office hours, Paris time: weekdays from 6:00 until 19:00.
const OFFICE_OPENS = 6
const OFFICE_CLOSES = 19
const parisClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Paris',
  weekday: 'short',
  hour: 'numeric',
  hourCycle: 'h23',
})

function isInOffice(date: Date) {
  const parts = parisClock.formatToParts(date)
  const weekday = parts.find((p) => p.type === 'weekday')?.value
  const hour = Number(parts.find((p) => p.type === 'hour')?.value)
  return weekday !== 'Sat' && weekday !== 'Sun' && hour >= OFFICE_OPENS && hour < OFFICE_CLOSES
}

/** Rechecked every minute, so an open tab turns over on the hour. */
function useInOffice() {
  const [inOffice, setInOffice] = useState(() => isInOffice(new Date()))
  useEffect(() => {
    const timer = window.setInterval(() => setInOffice(isInOffice(new Date())), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return inOffice
}

function usePath() {
  const [path, setPath] = useState(window.location.pathname)
  useEffect(() => {
    const handler = () => setPath(window.location.pathname)
    window.addEventListener('popstate', handler)
    return () => window.removeEventListener('popstate', handler)
  }, [])
  return path
}

function ProfileCard() {
  const ringMask = useId()
  const inOffice = useInOffice()
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0">
        <span className="sr-only">{inOffice ? 'Available now' : 'Out of office'}</span>
        <svg
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          width={RING_BOX}
          height={RING_BOX}
          viewBox={`0 0 ${RING_BOX} ${RING_BOX}`}
        >
          {/* A solid stroke drawn clockwise from 12 o'clock uncovers the dots. */}
          <mask id={ringMask}>
            <circle
              cx={RING_BOX / 2}
              cy={RING_BOX / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="white"
              strokeWidth="4"
              pathLength={1}
              transform={`rotate(-90 ${RING_BOX / 2} ${RING_BOX / 2})`}
              className="intro-ring"
              style={revealDelay(REVEAL_RING)}
            />
          </mask>
          <circle
            mask={`url(#${ringMask})`}
            cx={RING_BOX / 2}
            cy={RING_BOX / 2}
            r={RING_RADIUS}
            fill="none"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeDasharray={`0 ${RING_DOT_GAP}`}
            className={inOffice ? 'stroke-available' : 'stroke-away'}
          />
        </svg>
        <img
          src={profilePic}
          alt="Julius Peschard"
          draggable={false}
          className="intro-settle block w-14 h-14 rounded-full object-cover"
          style={revealDelay(REVEAL_AVATAR)}
        />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-base font-semibold text-primary tracking-[-0.01em] whitespace-nowrap">
          <RevealWords text="Julius Peschard" from={REVEAL_NAME} />
        </span>
        <span className="text-sm font-medium text-primary opacity-40 tracking-[-0.01em] whitespace-nowrap">
          <RevealWords text="Design Engineer" from={REVEAL_NAME + 2 * REVEAL_WORD_STEP} />
        </span>
      </div>
    </div>
  )
}

function MainPortfolio() {
  // Only the first mount in a page load reveals. The reveal also waits for the
  // first painted frame: started any earlier, its clock runs while the page is
  // still loading and it's over unseen.
  const [reveal, setReveal] = useState<'waiting' | 'playing' | undefined>(() =>
    hasRevealed ? undefined : 'waiting',
  )
  useEffect(() => {
    if (reveal !== 'waiting') return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        hasRevealed = true
        setReveal('playing')
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [reveal])

  return (
    <div
      data-reveal={reveal}
      className="relative w-full min-h-screen bg-surface dark:bg-base"
    >
      <main className="pt-16 pb-32">
        <div className="w-full flex justify-center px-4 sm:px-0">
          <div className="w-full max-w-[520px]">
            <ProfileCard />
          </div>
        </div>
        <div className="intro-rise mt-6" style={revealDelay(REVEAL_INTRO)}>
          <Intro />
        </div>
        {SECTIONS.map((Section, i) => (
          <div
            key={i}
            className="intro-rise"
            style={revealDelay(REVEAL_SECTIONS + i * REVEAL_SECTION_STEP)}
          >
            <Section />
          </div>
        ))}
      </main>

      {/* Fixed, so it stays outside the animated content: a transform or filter
          on an ancestor would anchor it to that ancestor instead of the viewport. */}
      <SocialsBar />
    </div>
  )
}

export default function App() {
  const path = usePath()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  if (path === '/sandbox') return <Sandbox />
  const study = studies.find((s) => path === `/sandbox/${s.id}`)
  if (study) return <SandboxStudy study={study} />
  if (path === '/artifacts/chrome-is-a-room') return <RevolutCard />
  if (path === '/env') return <RevolutEnv />
  return <MainPortfolio />
}
