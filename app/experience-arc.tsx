'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const ARC_HEIGHT = 0.42 // the circle's radius, as a share of the panel's height
const DOT_ROOM = 9 // px, so a dot at the very edge isn't cut in half
const ARC_MAX_WIDTH = 0.26 // squashes it sideways on narrow screens, as a share of the panel's width

const experiences = [
  {
    title: 'Software Developer Intern',
    company: 'Alliance Software Inc.',
    dates: 'September 2025 — January 2026',
    points: [
      'Built an AI-powered analytics dashboard for Alliance POS merchants using TypeScript (React) and Java (Spring Boot).',
      'Researched and proposed agentic AI solutions to automate workflows across the Alliance ecosystem.',
      'Built an AI helpdesk agent in Microsoft Copilot Studio for automated support and ticket logging.',
    ],
  },
  {
    title: 'Software Developer Intern',
    company: 'Sugbodoc Technologies Inc.',
    dates: 'February 2026 — July 2026',
    points: [
      'Built a homecare booking app with React Native and PHP (CodeIgniter 3), designed in Figma and deployed on AWS EC2.',
      'Onboarded new and existing clients with system setup, training, and platform adoption support.',
    ],
  },
  {
    title: 'Application Test Specialist',
    company: 'Aboitiz Power Corporation (Project-Based)',
    dates: 'November 2026 — Present',
    points: [
      'Execute manual functional test cases for enterprise business applications, validating system behaviour against documented requirements.',
      'Prepare test cases and test data alongside cases provided by the project team, covering standard, edge and negative scenarios.',
      'Document test results and defects with reproduction steps, and support user acceptance testing directly with business users.',
    ],
  },
]

/** Job titles hugging a large invisible circle around the wireframe sphere. Clicking one unfolds its details. */
export default function ExperienceArc({ heading }: { heading: ReactNode }) {
  const [open, setOpen] = useState<number | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Slides every row sideways onto the circle, following along while details unfold or the panel scrolls
  useEffect(() => {
    const scroller = scrollRef.current!
    const rows = [...scroller.querySelectorAll<HTMLElement>('[data-arc]')]
    const place = () => {
      const radiusY = scroller.clientHeight * ARC_HEIGHT
      const radiusX = Math.min(radiusY, scroller.clientWidth * ARC_MAX_WIDTH)
      const inset = scroller.offsetLeft // the sphere's centre is this far left of the content
      scroller.style.setProperty('--arc', `${Math.max(radiusX - inset, 0)}px`)
      for (const row of rows) {
        const middle = row.offsetTop + Number(row.dataset.arc) - scroller.scrollTop
        const y = (middle - scroller.clientHeight / 2) / radiusY
        const x = radiusX * Math.sqrt(Math.max(1 - y * y, 0)) - inset
        row.style.transform = `translateX(${Math.max(x, DOT_ROOM)}px)`
      }
    }
    const observer = new ResizeObserver(place)
    observer.observe(scroller)
    rows.forEach((row) => observer.observe(row))
    scroller.addEventListener('scroll', place, { passive: true })
    return () => {
      observer.disconnect()
      scroller.removeEventListener('scroll', place)
    }
  }, [])

  // On small screens the details can unfold past the bottom edge
  const reveal = (index: number) => {
    const scroller = scrollRef.current
    const row = scroller?.querySelectorAll<HTMLElement>('.arc-item')[index]
    if (!scroller || !row) return
    const hidden = row.offsetTop + row.offsetHeight + 24 - (scroller.scrollTop + scroller.clientHeight)
    if (hidden > 0) scroller.scrollTo({ top: Math.min(scroller.scrollTop + hidden, row.offsetTop - 16), behavior: 'smooth' })
  }

  return (
    <div className="space-scroll" ref={scrollRef}>
      <section className="arc-view" aria-labelledby="experiences-title">
        <div className="arc-heading projects-heading" data-arc="40">{heading}</div>
        <ul className={open === null ? 'arc-list' : 'arc-list has-open'}>
          {experiences.map((job, i) => (
            <li key={job.company} className={open === i ? 'arc-item is-open' : 'arc-item'} data-arc="18">
              <h2>
                <button type="button" aria-expanded={open === i} aria-controls={`job-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                  {job.title}
                  <small>{job.company}<span>{job.dates}</span></small>
                </button>
              </h2>
              <div id={`job-${i}`}>
                <AnimatePresence initial={false}>
                  {open === i && (
                    <motion.div
                      className="arc-details"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.65, 0, 0.35, 1] }}
                      onAnimationComplete={(state) => { if (typeof state === 'object' && 'opacity' in state && state.opacity === 1) reveal(i) }}
                    >
                      <ul>{job.points.map((point) => <li key={point}>{point}</li>)}</ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
