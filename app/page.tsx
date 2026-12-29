'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import StarCursor from './star-cursor'
import Space, { travelTo } from './space'
import ExperienceArc from './experience-arc'
import type { BeltState } from './asteroid-belt'
import PhotoPicker, { type PickerState } from './photo-picker'
import { projects, type Project } from './projects'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import React from 'react'
import dynamic from 'next/dynamic'
// Browser only: its server-rendered HTML doesn't match and breaks hydration
const GitHubCalendar = dynamic(() => import('react-github-calendar').then((mod) => mod.GitHubCalendar), { ssr: false })
type PageView = 'home' | 'about' | 'projects' | 'skills' | 'experiences'
const pageOrder: PageView[] = ['home', 'about', 'projects', 'skills', 'experiences']
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.split('')
const ENTER_DELAY = 700 // ms between the topbar appearing on Home and setting off for About Me
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
// Types the title out when its page becomes active
function useScrambledText(target: string, active: boolean, { wait = 500, attempts = 5, tick = 20 } = {}) {
  const [text, setText] = useState('')
  const textRef = useRef('')

  useEffect(() => {
    if (!active || textRef.current === target) return
    let cancelled = false
    const update = (value: string) => { textRef.current = value; setText(value) }

    const animate = async () => {
      await delay(wait)
      let next = textRef.current
      while (next.length > 0) {
        if (cancelled) return
        next = next.slice(0, -1)
        update(next)
        await delay(15)
      }

      for (const character of target) {
        if (character === ' ') {
          next += ' '
          update(next)
          await delay(tick)
          continue
        }

        for (let attempt = 0; attempt < attempts; attempt += 1) {
          if (cancelled) return
          update(next + alphabet[Math.floor(Math.random() * alphabet.length)])
          await delay(tick)
        }

        if (cancelled) return
        update(next += character)
        await delay(tick)
      }
    }

    animate()
    return () => { cancelled = true }
  }, [target, active, wait, attempts, tick])

  return text
}
type SkillCategory =
  | "languages"
  | "cloud-devops"
  | "ai-low-code"
  | "tools";

type Skill = {
  name: string;
  /** Brand/logo-inspired background color */
  bgColor: string;
  /** Accessible label color for the selected background */
  fontColor: "#FFFFFF" | "#111827";
};

type SkillGroup = {
  category: SkillCategory;
  label: string;
  skills: Skill[];
};

export const technicalSkills: SkillGroup[] = [
  {
    category: "languages",
    label: "Languages & Frameworks",
    skills: [
      { name: "C", bgColor: "#A8B9CC", fontColor: "#111827" },
      { name: "JavaScript", bgColor: "#F7DF1E", fontColor: "#111827" },
      { name: "TypeScript", bgColor: "#3178C6", fontColor: "#FFFFFF" },
      { name: "React", bgColor: "#61DAFB", fontColor: "#111827" },
      { name: "ReactNative", bgColor: "#61DAFB", fontColor: "#111827" },
      { name: "Node.js", bgColor: "#339933", fontColor: "#FFFFFF" },
      { name: "Express.js", bgColor: "#000000", fontColor: "#FFFFFF" },
      { name: "Prisma", bgColor: "#2D3748", fontColor: "#FFFFFF" },
      { name: "Java", bgColor: "#ED8B00", fontColor: "#111827" },
      { name: "Spring Boot", bgColor: "#6DB33F", fontColor: "#FFFFFF" },
      { name: "Python", bgColor: "#3776AB", fontColor: "#FFFFFF" },
      { name: "SQL", bgColor: "#4479A1", fontColor: "#FFFFFF" },
      { name: "MySQL", bgColor: "#4479A1", fontColor: "#FFFFFF" },
      { name: "PHP", bgColor: "#777BB4", fontColor: "#FFFFFF" },
      { name: "CodeIgniter 3", bgColor: "#EF4223", fontColor: "#FFFFFF" },
    ],
  },
  {
    category: "cloud-devops",
    label: "Cloud & DevOps",
    skills: [
      { name: "Docker", bgColor: "#2496ED", fontColor: "#FFFFFF" },
      { name: "AWS", bgColor: "#FF9900", fontColor: "#111827" },
      { name: "Amazon EC2", bgColor: "#FF9900", fontColor: "#111827" },
      { name: "DigitalOcean", bgColor: "#0080FF", fontColor: "#FFFFFF" },

    ],
  },
  {
    category: "ai-low-code",
    label: "AI & Low-Code Platforms",
    skills: [
      {
        name: "Microsoft Copilot Studio",
        bgColor: "#6264A7",
        fontColor: "#FFFFFF",
      },
      {
        name: "AI Agent Building & Workflows",
        bgColor: "#6264A7",
        fontColor: "#FFFFFF",
      },
      { name: "Claude Code", bgColor: "#D97757", fontColor: "#FFFFFF" },
    ],
  },
  {
    category: "tools",
    label: "Tools & Collaboration",
    skills: [
      { name: "Figma", bgColor: "#F24E1E", fontColor: "#FFFFFF" },
      { name: "Git", bgColor: "#F05032", fontColor: "#FFFFFF" },
      { name: "GitHub", bgColor: "#181717", fontColor: "#FFFFFF" },
      { name: "Postman", bgColor: "#FF6C37", fontColor: "#111827" },
      { name: "SourceTree", bgColor: "#0052CC", fontColor: "#FFFFFF" },
      { name: "Azure DevOps", bgColor: "#0078D7", fontColor: "#FFFFFF" },
      { name: "Jira", bgColor: "#0052CC", fontColor: "#FFFFFF" },
      { name: "MySQL Workbench", bgColor: "#4479A1", fontColor: "#FFFFFF" },
      { name: "XAMPP", bgColor: "#FB7A24", fontColor: "#111827" },
    ],
  },
];

/** Just a star until it's clicked; then the page links unfold beside it. */
function TopBar({ active, hidden, onChange }: { active: PageView; hidden: boolean; onChange: (page: PageView) => void }) {
  const [open, setOpen] = useState(false)
  const barRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => { if (!event.composedPath().includes(barRef.current!)) setOpen(false) }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <header ref={barRef} className={`topbar${hidden ? ' is-hidden' : ''}${open ? ' is-open' : ''}`} inert={hidden}>
      <Nav active={active} open={open} onChange={(page) => { setOpen(false); onChange(page) }} />
      <button type="button" className="nav-star" aria-label="Menu" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
      </button>
    </header>
  )
}

function Nav({ active, open, onChange }: { active: PageView; open: boolean; onChange: (page: PageView) => void }) {
  return (
    <nav id="site-nav" className="site-nav" aria-label="Primary navigation" inert={!open}>
      <button className={active === 'home' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('home')}>Home</button>
      <button className={active === 'about' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('about')}>About Me</button>
      <button className={active === 'projects' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('projects')}>Projects</button>
      <button className={active === 'skills' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('skills')}>Skills</button>
      <button className={active === 'experiences' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('experiences')}>Experiences</button>
    </nav>
  )
}

function Frame({ children, active, barHidden, onChange }: { children: React.ReactNode; active: PageView; barHidden: boolean; onChange: (page: PageView) => void }) {
  return (
    <main className="portfolio-shell">
      <div className="portfolio-frame">
        <StarCursor />
        <TopBar active={active} hidden={barHidden} onChange={onChange} />
        {children}
      </div>
    </main>
  )
}

function About({ active, onProjects }: { active: boolean; onProjects: () => void }) {
  const animatedTitle = useScrambledText("Rhenz Largo", active)
  return (
    <section className="home-view" aria-labelledby="home-title">
      <div className="home-copy">
       
        <h1 id="home-title">{animatedTitle} <span></span></h1>
        <p className="intro">I'm a software developer who works closely with clients to turn what they need into products people rely on every day.</p>
        <p className="descriptor"><span>Cebu Based</span></p>

      </div>
    </section>
  )
}

const galleryImageVariants = {
  enter: { y: 48, opacity: 0 },
  center: { y: 0, opacity: 1 },
  exit: { y: -48, opacity: 0 },
}

const QUICK_SCRAMBLE = { wait: 0, attempts: 2, tick: 12 }
const LABEL_SCRAMBLE = { wait: 0, attempts: 2, tick: 8 } // the asteroids' labels; lower = faster

function AsteroidLabel({ project }: { project: Project }) {
  const title = useScrambledText(project.title, true, LABEL_SCRAMBLE)
  const date = useScrambledText(project.date, true, LABEL_SCRAMBLE)
  return (
    <span className="asteroid-label" aria-hidden="true">
      <span>{title}</span>
      <span>{date}</span>
    </span>
  )
}

/** Orbiting asteroids (drawn by asteroid-belt.ts); each one opens its project. */
function Projects({ active, belt }: { active: boolean; belt: BeltState }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [origin, setOrigin] = useState('50% 50%')
  const viewRef = useRef<HTMLElement>(null)
  const animatedTitle = useScrambledText("Projects", active)

  // Travelling away closes the project
  useEffect(() => {
    if (!active) { setOpen(null); setHovered(null) }
  }, [active])

  useEffect(() => {
    belt.hovered = hovered
    belt.open = open !== null
  }, [belt, hovered, open])

  const openProject = (index: number, button: HTMLButtonElement) => {
    const view = viewRef.current!.getBoundingClientRect()
    const rock = button.getBoundingClientRect()
    setOrigin(`${rock.x + rock.width / 2 - view.x}px ${rock.y + rock.height / 2 - view.y}px`)
    setHovered(null)
    setOpen(index)
  }
  const closeProject = useCallback(() => setOpen(null), [])

  return (
    <section className="belt-view" aria-labelledby="projects-title" ref={viewRef}>
      <div className={open === null ? 'belt-center' : 'belt-center is-hidden'}>
        <p className="eyebrow">Selected work</p>
        <h1 id="projects-title" data-sphere="title" data-full="Projects.">{animatedTitle}<span>.</span></h1>
      </div>
      <div inert={open !== null}>
        {projects.map((project, i) => (
          <button
            key={project.title}
            ref={(element) => { belt.buttons[i] = element }}
            type="button"
            className="asteroid-target"
            aria-label={`${project.title}, ${project.date}`}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setHovered(i) }}
            onBlur={() => setHovered(null)}
            onClick={(event) => openProject(i, event.currentTarget)}
          >
            {hovered === i && <AsteroidLabel project={project} />}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {open !== null && (
          <ProjectWindow key={projects[open].title} project={projects[open]} origin={origin} onClose={closeProject} />
        )}
      </AnimatePresence>
    </section>
  )
}

const TYPE_SPEED = 45 // letters per second
const TYPE_LONGEST = 1.4 // seconds; longer texts type faster, so none takes more than this

/** Types a text out plainly. The letters still to come already take up their space, so nothing moves. */
function Typed({ text, wait = 0 }: { text: string; wait?: number }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(text.length)
      return
    }
    const speed = Math.max(TYPE_SPEED, text.length / TYPE_LONGEST)
    const start = performance.now() + wait
    let frameId = 0
    const step = (now: number) => {
      const count = Math.min(Math.max(Math.floor(((now - start) / 1000) * speed), 0), text.length)
      setShown(count)
      if (count < text.length) frameId = requestAnimationFrame(step)
    }
    frameId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frameId)
  }, [text, wait])
  return <>{text.slice(0, shown)}<span className="untyped">{text.slice(shown)}</span></>
}

/** Grows out of the clicked asteroid; clicking outside it or pressing Escape closes it. */
function ProjectWindow({ project, origin, onClose }: { project: Project; origin: string; onClose: () => void }) {
  const [imageIndex, setImageIndex] = useState(0)
  const windowRef = useRef<HTMLElement>(null)
  const gallery = project.images ?? []

  useEffect(() => {
    const element = windowRef.current!
    const openedAt = performance.now()
    const previousFocus = document.activeElement as HTMLElement | null
    element.focus({ preventScroll: true })

    const onClick = (event: MouseEvent) => {
      if (event.timeStamp > openedAt && !event.composedPath().includes(element)) onClose()
    }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus({ preventScroll: true })
    }
  }, [onClose])

  return (
    <motion.article
      ref={windowRef}
      className="project-window"
      role="dialog"
      aria-labelledby="project-window-title"
      tabIndex={-1}
      style={{ transformOrigin: origin }}
      initial={{ scale: 0.03, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.03, opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="space-scroll project-body">
        <header className="project-window-head">
          <div>
            <p className="project-meta"><Typed text={project.date} wait={250} /></p>
            <h2 id="project-window-title"><Typed text={project.title} wait={250} /></h2>
          </div>
          <button type="button" className="project-close" onClick={onClose} aria-label="Close project">×</button>
        </header>
        <div className="project-columns">
          <div
            className={`project-art ${project.tone} ${gallery.length > 1 ? 'project-art--gallery' : ''}`}
            onClick={() => { if (gallery.length > 1) setImageIndex((imageIndex + 1) % gallery.length) }}
            role={gallery.length > 1 ? 'button' : undefined}
            aria-label={gallery.length > 1 ? 'Show next image' : undefined}
          >
            {gallery.length > 0 ? (
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.img
                  key={imageIndex}
                  src={gallery[imageIndex].src}
                  alt={`${project.title} preview`}
                  variants={galleryImageVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                />
              </AnimatePresence>
            ) : (
              <span className="art-word">{project.title.split(' ')[0]}</span>
            )}
            {gallery.length > 1 && (
              <div className="image-dots" aria-hidden="true">
                {gallery.map((_, dotIndex) => <span key={dotIndex} className={dotIndex === imageIndex ? 'is-active' : ''} />)}
              </div>
            )}
          </div>
          <div>
            <p className="project-description"><Typed text={project.description} wait={500} /></p>
            {project.points && <ul className="project-points">{project.points.map((point, i) => <li key={point}><Typed text={point} wait={700 + i * 200} /></li>)}</ul>}
          </div>
        </div>
        <div className="project-foot">
          <div className="tag-list">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          {(project.github || project.demo) && (
            <div className="project-links">
              {project.github && <a href={project.github} target="_blank" rel="noreferrer" className="outline-button">GitHub <span>↗</span></a>}
              {project.demo && <a href={project.demo} target="_blank" rel="noreferrer" className="red-button">View project <span>↗</span></a>}
            </div>
          )}
        </div>
      </div>
    </motion.article>
  )
}

function Skills({ active }: { active: boolean }) {
  const animatedTitle = useScrambledText("Skills", active)

  return (
    <section className="projects-view" aria-labelledby="skills-title">
      <div className="projects-heading"><div><p className="eyebrow">Capabilities</p><h1 id="skills-title" data-sphere="title">{animatedTitle}<span>.</span></h1></div></div>
      <div className='skills-container'>
        <p className="skill-category-text">Github Activities</p>
        <GitHubCalendar username="Shabimbawa" />
          {technicalSkills.map((category) => (
            <div className="skill-category-container"key={category.category}>
                <p className="skill-category-text">
                  {category.label}
                </p>
                <div className="skill-carousel">
                  <div className="skill-carousel-track" style={{animation: category.category === "cloud-devops" ? "none" : undefined}}>
                    {[...category.skills, ...(category.category === "cloud-devops" ? [] : category.skills)].map((skill, index) => (
                      <div
                        key={`${skill.name}-${index}`}
                        className="skill-button"
                        style={{
                          backgroundColor: skill.bgColor,
                          color: skill.fontColor,
           
                        }}
                      >
                        <p className="skill-button-text">{skill.name}</p>
                      </div>
                    ))}
                  </div>
                </div>
            </div>
          ))}
          
      </div>
    </section>
  )
}
/** Two sides of one panel, hinged on the sphere (see wire-sphere.tsx): Experience in front, Education behind. */
function Experiences({ active, flipped }: { active: boolean; flipped: boolean }) {
  const experienceTitle = useScrambledText('Professional Experience', active && !flipped, QUICK_SCRAMBLE)
  const educationTitle = useScrambledText('Education', active && flipped, QUICK_SCRAMBLE)
  return (
    <div className={flipped ? 'experiences-layout is-flipped' : 'experiences-layout'}>
      <div className="hinge">
        <div className="hinge-panel">
          <div className="hinge-side" inert={flipped}>
            <ExperienceArc heading={<div><p className="eyebrow">Background</p><h1 id="experiences-title">{experienceTitle}<span>.</span></h1></div>} />
          </div>
          <div className="hinge-side hinge-side--back" inert={!flipped}>
            <div className="space-scroll">
              <section className="experiences-view" aria-labelledby="education-title">
                <div className="projects-heading"><div><p className="eyebrow">Background</p><h1 id="education-title">{educationTitle}<span>.</span></h1></div></div>
                <div className="education-timeline">
                  {[
                    ['Kinder', 'Paref Southcrest'],
                    ['Elementary — Junior High School', 'Sacred Heart School - Hijas de Jesus'],
                    ['Senior High School — College', 'University of San Carlos'],
                  ].map(([period, school]) => (
                    <article className="timeline-item" key={period}>
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <p>{period}</p>
                        <h2>{school}</h2>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
        <span className="hinge-slot" data-sphere="center" />
      </div>
    </div>
  )
}

const education = [
  {
    title: 'University of San Carlos',
    duration: '2020 - 2026',
    category: ''
  }
]
export default function Page() {
  const [active, setActive] = useState(0)
  const [flipped, setFlipped] = useState(false) // Experiences: false = Experience, true = Education
  const [belt] = useState<BeltState>(() => ({ buttons: [], hovered: null, open: false }))
  const [picker] = useState<PickerState>(() => ({ open: null, rows: [], arc: null, card: null }))
  const current = pageOrder[active]
  const goTo = (page: PageView) => travelTo(pageOrder.indexOf(page))

  // Home is just the sphere: clicking it brings in the topbar, then sets off for About Me
  const [entered, setEntered] = useState(false)
  const enterTimer = useRef(0)
  const enter = () => {
    setEntered(true)
    clearTimeout(enterTimer.current)
    enterTimer.current = window.setTimeout(() => goTo('about'), ENTER_DELAY)
  }
  useEffect(() => {
    if (current !== 'home') setEntered(false) // hidden again on the next visit
    return () => clearTimeout(enterTimer.current)
  }, [current])

  const content: Record<PageView, React.ReactNode> = {
    home: null, // just the sphere (see wire-sphere.tsx)
    about: (
      <>
        <div className="space-scroll space-scroll--bare"><About active={current === 'about'} onProjects={() => goTo('projects')} /></div>
        <PhotoPicker active={current === 'about'} picker={picker} />
      </>
    ),
    projects: <Projects active={current === 'projects'} belt={belt} />,
    skills: <div className="space-scroll space-scroll--bare space-scroll--fade"><Skills active={current === 'skills'} /></div>,
    experiences: <Experiences active={current === 'experiences'} flipped={flipped} />,
  }

  return (
    <MotionConfig reducedMotion="user">
      <Frame active={current} barHidden={current === 'home' && !entered} onChange={goTo}>
        <Space
          pages={pageOrder.map((id) => ({ id, content: content[id] }))}
          active={active}
          onActiveChange={setActive}
          belt={belt}
          beltPage={pageOrder.indexOf('projects')}
          beltCount={projects.length}
          picker={picker}
          flipped={flipped}
          onFlip={() => setFlipped(!flipped)}
          onEnter={enter}
        />
      </Frame>
    </MotionConfig>
  )
}
