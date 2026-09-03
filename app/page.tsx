'use client'

import logo from '../public/RAG1.png'
import payrollImage from '../public/Payroll1.png'
import homecareImage1 from '../public/Homecare1.png'
import homecareImage2 from '../public/Homecare2.png'
import scoreboardImage1 from '../public/Scoreboard1.png'
import scoreboardImage2 from '../public/Scoreboard2.png'
import scoreboardImage3 from '../public/Scoreboard3.png'
import { useState, useEffect, useRef } from 'react'
import { StaticImageData } from 'next/image'
import StarCursor from './star-cursor'
import { AnimatePresence, motion } from 'framer-motion'
import React, { ChangeEvent, FormEvent } from 'react';
import { GitHubCalendar } from 'react-github-calendar'
type PageView = 'home' | 'projects' | 'skills' | 'experiences' | 'contact'
const pageVariants = {
  initial: { x: '100%', opacity: 0 }, // Start off-screen right
  animate: { x: 0, opacity: 1 },       // Slide into view
  exit: { x: '-100%', opacity: 1 }     // Slide off-screen left
}
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.split('')
let scrambleBuffer = ''
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
function useScrambledText(target: string) {
  const [text, setText] = useState('')
  const textRef = useRef('')

  useEffect(() => {
    let cancelled = false
    const update = (value: string) => { textRef.current = value; scrambleBuffer = value; setText(value) }

    const animate = async () => {
      await delay(500)
      let next = scrambleBuffer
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
          await delay(20)
          continue
        }

        for (let attempt = 0; attempt < 5; attempt += 1) {
          if (cancelled) return
          update(next + alphabet[Math.floor(Math.random() * alphabet.length)])
          await delay(20)
        }

        if (cancelled) return
        update(next += character)
        await delay(20)
      }
    }

    animate()
    return () => { cancelled = true }
  }, [target])

  return text
}
type Project = {
  title: string
  type: string
  year: string
  description: string
  tags: string[]
  github: string
  demo: string
  image?: string | StaticImageData
  images?: (string | StaticImageData)[]
  tone: string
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

const projects: Project[] = [
  {
    title: 'Web Payroll System',
    type: '',
    year: '2026',
    description: 'Developed a subdivision payroll system that automates biometric timesheet parsing, time log and leave tracking, overtime calculation, and individual payroll computation.',
    tags: ['ReactJS', 'Supabase', 'PostgreSQL', 'Vercel'],
    github: 'https://github.com/',
    demo: 'https://example.com/',
    image: payrollImage,
    tone: 'project-art--signal',
  },
  {
    title: 'RAG Framework',
    type: '',
    year: '2025',
    description: 'Developed a hybrid RAG framework for financial data analysis, combining graph and vector-based retrieval with optimized preprocessing to boost accuracy and efficiency. Leveraged AWS EC2 and DigitalOcean Droplets to deploy a self-hosted LLM and containerize the vector and graph databases using Docker.',
    tags: ['Python', 'Milvus', 'Neo4J', 'Langchain', 'AWS EC2', 'DigitalOcean', 'Docker'],
    github: 'https://github.com/Shabimbawa/RAG_Framework',
    demo: 'https://example.com/',
    image: logo,
    tone: 'project-art--signal',
  },
  {
    title: 'Homecare Mobile App',
    type: '',
    year: '2025',
    description: 'Designed and prototyped the complete UI/UX in Figma with a focus on accessibility for elderly and disabled users, then developed the cross-platform app in React Native and configured an AWS EC2 instance to host the backend.',
    tags: ['React Native', 'PHP (CodeIgniter 3)', 'AWS EC2', 'Figma'],
    github: 'https://github.com/',
    demo: 'https://example.com/',
    images: [homecareImage1, homecareImage2],
    tone: 'project-art--paper',
  },
  {
    title: 'Pickleball Court Scoreboard System',
    type: '',
    year: '2025',
    description: 'Built a real-time pickleball scoreboard system where a dedicated controller endpoint pushes score updates over WebSockets to instantly sync the live scoreboard display for spectators and officials.',
    tags: ['ReactJS', 'Express', 'WebSockets'],
    github: 'https://github.com/',
    demo: 'https://example.com/',
    images: [scoreboardImage1, scoreboardImage2, scoreboardImage3],
    tone: 'project-art--orbit',
  },
  {
    title: 'Target Trial Emulation',
    type: '',
    year: '2025',
    description: 'Implemented a Target Trial Emulation simulation by translating R to Python and integrating clustering methods to enhance time-to-event simulations.',
    tags: ['Python', 'Jupyter Notebook'],
    github: 'https://github.com/CedRaf/Target-Trial-Emulation',
    demo: 'https://example.com/',
    tone: 'project-art--signal',
  },
  {
    title: 'Event Management System',
    type: '',
    year: '2024',
    description: 'Built an event management system with a modern web stack, streamlining event scheduling and user access with Google Sign-In authentication.',
    tags: ['ReactJS', 'NodeJS', 'Express', 'Prisma', 'MySQL', 'Figma'],
    github: 'https://github.com/CedRaf/Event-Management-System',
    demo: 'https://example.com/',
    tone: 'project-art--orbit',
  },
  {
    title: 'Inventory Management System',
    type: '',
    year: '2023',
    description: 'Developed an inventory management system focused on improving stock visibility and streamlining inventory operations.',
    tags: ['ReactJS', 'NodeJS', 'Express', 'Prisma', 'MySQL'],
    github: 'https://github.com/CedRaf/Inventory-Management-System-Web2',
    demo: 'https://example.com/',
    tone: 'project-art--signal',
  },
]
function Nav({ active, onChange }: { active: PageView; onChange: (page: PageView) => void }) {
  return (
    <nav className="site-nav" aria-label="Primary navigation">
      <button className={active === 'home' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('home')}>Home</button>
      <button className={active === 'projects' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('projects')}>Projects</button>
      <button className={active === 'skills' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('skills')}>Skills</button>
      <button className={active === 'experiences' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('experiences')}>Experiences</button>
      <button className={active === 'contact' ? 'nav-link is-active' : 'nav-link'} onClick={() => onChange('contact')}>Contact</button>
    </nav>
  )
}

function Frame({ children, active, onChange }: { children: React.ReactNode; active: PageView; onChange: (page: PageView) => void }) {
  const frameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return

    const existing = frame.querySelectorAll('.star-hit-container')
    existing.forEach((el) => el.remove())

    const STAR_COUNT = 40
    const getRandom = (min: number, max: number) => Math.random() * (max - min) + min

    for (let i = 0; i < STAR_COUNT; i++) {
      const container = document.createElement('div')
      container.classList.add('star-hit-container')

      container.style.left = `${getRandom(2, 98)}%`
      container.style.top = `${getRandom(2, 98)}%`

      const scale = getRandom(0.5, 1.2).toFixed(2)
      container.style.setProperty('--star-scale', scale)

      container.style.setProperty('--move-x', `${getRandom(-25, 25).toFixed(0)}px`)
      container.style.setProperty('--move-y', `${getRandom(-25, 25).toFixed(0)}px`)

      container.style.setProperty('--star-opacity', getRandom(0.3, 0.85).toFixed(2))

      const duration = getRandom(4, 10).toFixed(1)
      const delay = getRandom(0, 5).toFixed(1)
      container.style.animation = `floatStar ${duration}s ease-in-out ${delay}s infinite`

      const starCore = document.createElement('div')
      starCore.classList.add('glowing-star-core')

      container.appendChild(starCore)
      frame.appendChild(container)
    }
  }, [])

  const glowCoords = 
    active === 'home'
      ? { x: '20%', y: '30%' }
      : active === 'projects'
      ? { x: '30%', y: '10%' }
      : { x: '50%', y: '30%' } 

  return (
    <main className="portfolio-shell">
      <div
        className="portfolio-frame"
        ref={frameRef}
        style={{
          '--glow-x': glowCoords.x,
          '--glow-y': glowCoords.y,
        } as React.CSSProperties}
      >
        <StarCursor />
        <header className="topbar">
          <span className="mark" aria-label="Rhenz Largo portfolio">
            
          </span>
          <Nav active={active} onChange={onChange} />
        </header>
        {children}
      </div>
    </main>
  )
}

function Home({ onProjects }: { onProjects: () => void }) {
  const animatedTitle = useScrambledText("Rhenz Largo")
  return (
    <section className="home-view" aria-labelledby="home-title">
      <div className="home-copy">
       
        <h1 id="home-title">{animatedTitle} <span></span></h1>
        <p className="intro">Hi I'm Rhenz! A fresh graduate with a Bachelor's in Computer Science and a passion for fullstack Software Development and UI/UX design</p>
        <div className="home-actions">
          <button className="red-button" onClick={onProjects}>Explore my work <span>↗</span></button>
          
        </div>
      </div>
      <div className="portrait-wrap" aria-label="Portrait placeholder">
        <div className="portrait-shadow" aria-hidden="true" />
        <div className="portrait-grid"></div>
        <div className="portrait-image" />
        <div className="portrait-caption">Still building.</div>
      </div>
    </section>
  )
}

const galleryImageVariants = {
  enter: { y: 48, opacity: 0 },
  center: { y: 0, opacity: 1 },
  exit: { y: -48, opacity: 0 },
}

function Projects() {
  const [index, setIndex] = useState(0)
  const [imageIndex, setImageIndex] = useState(0)
  const project = projects[index]
  const move = (direction: number) => setIndex((index + direction + projects.length) % projects.length)
  const animatedTitle = useScrambledText("Projects")

  useEffect(() => { setImageIndex(0) }, [index])

  const gallery = project.images && project.images.length > 0
    ? project.images
    : project.image
    ? [project.image]
    : []
  const currentImage = gallery[imageIndex]
  const imageSrc = typeof currentImage === 'string' ? currentImage : currentImage?.src
  const cycleImage = () => { if (gallery.length > 1) setImageIndex((imageIndex + 1) % gallery.length) }

  return (
    <section className="projects-view" aria-labelledby="projects-title">
      <div className="projects-heading"><div><p className="eyebrow">Selected work</p><h1 id="projects-title">{animatedTitle}<span>.</span></h1></div></div>
      <div className="carousel">
        <button className="carousel-arrow carousel-arrow--left" onClick={() => move(-1)} aria-label="Previous project">←</button>
        <div className="project-art-wrap">
          <div
            className={`project-art ${project.tone} ${gallery.length > 1 ? 'project-art--gallery' : ''}`}
            onClick={cycleImage}
            role={gallery.length > 1 ? 'button' : undefined}
            aria-label={gallery.length > 1 ? 'Show next image' : undefined}
          >
            {imageSrc ? (
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.img
                  key={imageIndex}
                  src={imageSrc}
                  alt={`${project.title} preview`}
                  variants={galleryImageVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                />
              </AnimatePresence>
            ) : (
              <><span className="art-word">{project.title.split(' ')[0]}</span><span className="art-coordinates">{String(index + 1).padStart(2, '0')} / 03</span></>
            )}
            {gallery.length > 1 && (
              <div className="image-dots" aria-hidden="true">
                {gallery.map((_, dotIndex) => <span key={dotIndex} className={dotIndex === imageIndex ? 'is-active' : ''} />)}
              </div>
            )}
          </div>
        </div>
        <button className="carousel-arrow carousel-arrow--right" onClick={() => move(1)} aria-label="Next project">→</button>
      </div>
      <div className="project-details"><div><p className="project-meta">{String(index + 1).padStart(2, '0')} <span>/</span> {project.type} <span>/</span> {project.year}</p><h2>{project.title}</h2><p className="project-description">{project.description}</p><div className="tag-list">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></div><div className="project-links"><a href={project.github} target="_blank" rel="noreferrer" className="outline-button">GitHub <span>↗</span></a><a href={project.demo} target="_blank" rel="noreferrer" className="red-button">View project <span>↗</span></a></div></div>
      <div className="carousel-dots" aria-label="Project pagination">{projects.map((item, dotIndex) => <button key={item.title} onClick={() => setIndex(dotIndex)} aria-label={`Show ${item.title}`} className={dotIndex === index ? 'dot is-active' : 'dot'} />)}</div>
    </section>
  )
}

function Skills() {
  const [index, setIndex] = useState(0)
  const project = projects[index]
  const move = (direction: number) => setIndex((index + direction + projects.length) % projects.length)
  const animatedTitle = useScrambledText("Skills")
  const imageSrc = typeof project.image === 'string' ? project.image : project.image?.src

  return (
    <section className="projects-view" aria-labelledby="skills-title">
      <div className="projects-heading"><div><p className="eyebrow">Capabilities</p><h1 id="skills-title">{animatedTitle}<span>.</span></h1></div></div>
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
function Experiences() {
  const [mode, setMode] = useState<'experience' | 'education'>('experience')
  const animatedTitle = useScrambledText("Experiences")
  const [index, setIndex] = useState(0)
  const project = projects[index]
  const move = (direction: number) => setIndex((index + direction + projects.length) % projects.length)
  const imageSrc = typeof project.image === 'string' ? project.image : project.image?.src
  return (
    <section className="experiences-view">
      {/* <Heading eyebrow="Life" title="Experiences" /> */}
      <div className="projects-heading"><div><p className="eyebrow">Projects</p><h1 id="skills-title">{animatedTitle}<span>.</span></h1></div></div>
      <div className="mode-toggle" role="tablist" aria-label="Experience and education">
        <button
          role="tab"
          aria-selected={mode === 'experience'}
          className={mode === 'experience' ? 'is-active' : ''}
          onClick={() => setMode('experience')}
        >
          Experience
        </button>
        <button
          role="tab"
          aria-selected={mode === 'education'}
          className={mode === 'education' ? 'is-active' : ''}
          onClick={() => setMode('education')}
        >
          Education
        </button>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'experience' ? (
          <motion.div
            key="experience"
            className="experience-grid"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >


          <article className="experience-card">
            <p className="experience-duration">September 2025 — January 2026</p>
            <h2>Software Developer Intern</h2>
            <h3>Alliance Software Inc.</h3>
            <ul>
              <li>Built an AI-powered analytics dashboard for Alliance POS merchants using TypeScript (React) and Java (Spring Boot).</li>
              <li>Researched and proposed agentic AI solutions to automate workflows across the Alliance ecosystem.</li>
              <li>Built an AI helpdesk agent in Microsoft Copilot Studio for automated support and ticket logging.</li>
            </ul>
          </article>
          <article className="experience-card">
            <p className="experience-duration">February 2026 — July 2026</p>
            <h2>Software Developer Intern</h2>
            <h3>Sugbodoc Technologies Inc.</h3>
            <ul>
              <li>Built a homecare booking app with React Native and PHP (CodeIgniter 3), designed in Figma and deployed on AWS EC2.</li>
              <li>Onboarded new and existing clients with system setup, training, and platform adoption support.</li>
            </ul>
          </article>
          </motion.div>
        ) : (
          <motion.div
            key="education"
            className="education-timeline"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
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
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}



function Contact() {
  const [index, setIndex] = useState(0)
  const project = projects[index]
  const move = (direction: number) => setIndex((index + direction + projects.length) % projects.length)
  const animatedTitle = useScrambledText("Contact Me")
  const imageSrc = typeof project.image === 'string' ? project.image : project.image?.src
  interface ContactFormData {
    subject: string;
    message: string;
  }


  const [formData, setFormData] = useState<ContactFormData>({
    subject: '',
    message: '',
  });

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    console.log('Form submitted:', formData);
  };
  return (
    <section className="projects-view" aria-labelledby="skills-title">
      <div className="projects-heading">
        <div>
          <p className="eyebrow">Reach out</p>
          <div style={{display: 'flex'}}>
            <h1 id="skills-title">{animatedTitle}<span>.</span></h1>
           
           
          </div>

        </div>
      </div>
      <div className='contact-container'>
        <form onSubmit={handleSubmit} className="contact-form">
          <div className="form-group">
            <label htmlFor="subject">Subject</label>
            <input
              type="text"
              id="subject"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              placeholder="What do you want to ask?"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="message">Message</label>
            <textarea
              id="message"
              name="message"
              rows={5}
              value={formData.message}
              onChange={handleChange}
              placeholder="Your message here..."
              required
            />
          </div>

          <button className="red-button" style={{justifyContent: 'center'}}>Send Message</button>
        </form>
      </div>
    </section>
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
  const [page, setPage] = useState<PageView>('home')

  const renderContent = () => {
    switch (page) {
      case 'home':
        return (
          /* 1. Add a unique key matching the page state */
          <motion.div
            key="home" 
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'tween', ease: 'easeIn', duration: 0.6 }}
            style={{ width: '100%', height: '100%' }} // Keep full size during transition
          >
            <Home onProjects={() => setPage('projects')} />
          </motion.div>
        )
      case 'projects':
        return (
          <motion.div
            key="projects"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'tween', ease: 'easeIn', duration: 0.6 }}
            style={{ width: '100%', height: '100%' }}
          >
            <Projects />
          </motion.div>
        )
      case 'skills':
        return (
          <motion.div
            key="skills"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'tween', ease: 'easeIn', duration: 0.6 }}
            style={{ width: '100%', height: '100%' }}
          >
            <Skills />
          </motion.div>
        )
      case 'experiences':
        return (
          <motion.div
            key="experiences"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'tween', ease: 'easeIn', duration: 0.6 }}
            style={{ width: '100%', height: '100%' }}
          >
            <Experiences />
          </motion.div>
        )
      case 'contact':
        return (
          <motion.div
            key="contact"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'tween', ease: 'easeIn', duration: 0.6 }}
            style={{ width: '100%', height: '100%' }}
          >
            <Contact />
          </motion.div>
        )
    }
  }

  return (
  <Frame active={page} onChange={setPage}>
    <AnimatePresence mode="wait">
      {renderContent()}
    </AnimatePresence>
  </Frame>
  )
}