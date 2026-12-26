import type { StaticImageData } from 'next/image'
import accountingImage from '../public/AccountingSystem1.png'
import warehouseImage from '../public/WarehouseSystem1.png'
import payrollImage1 from '../public/PayrollSystem1.png'
import payrollImage2 from '../public/PayrollSystem2.png'
import ragImage from '../public/RAG1.png'
import homecareImage1 from '../public/Homecare1.png'
import homecareImage2 from '../public/Homecare2.png'
import scoreboardImage1 from '../public/Scoreboard1.png'
import scoreboardImage2 from '../public/Scoreboard2.png'
import scoreboardImage3 from '../public/Scoreboard3.png'

export type Project = {
  title: string
  /** mm/yyyy, or just the year where the month isn't known */
  date: string
  description: string
  points?: string[]
  tags: string[]
  github?: string
  demo?: string
  images?: StaticImageData[]
  tone: string
}

// One asteroid each, newest first
export const projects: Project[] = [
  {
    title: 'Accounting System',
    date: '10/2026 - 12/2026',
    description: "A cloud accounting system that replaced a homeowners' association's undocumented desktop software. It covers homeowner billing, purchasing and payables, and the general ledger, and has been the association's system of record since December 2026. I was the sole developer.",
    points: [
      'Reverse-engineered the legacy billing, aging and surcharge rules from data exports, then reconciled the trial balance against the old books.',
      'Ran both systems in parallel for weeks, comparing them document by document until the old one could be retired.',
      'Built a general ledger that reads receivable and payable documents live, so the books never drift out of sync.',
      'Added role-based access, an append-only audit log and period closing, with an automatic backup before every database migration.',
    ],
    tags: ['React', 'TypeScript', 'Ant Design', 'TanStack Query', 'Fastify', 'Drizzle ORM', 'PostgreSQL', 'AWS Lightsail', 'Nginx', 'GitHub Actions'],
    images: [accountingImage],
    tone: 'project-art--signal',
  },
  {
    title: 'Warehouse Management System',
    date: '09/2026 - 11/2026',
    description: 'A warehouse and point-of-sale system for an importer, replacing the paper notebooks used to track packing lists, container arrivals, unloading and stock.',
    points: [
      'Follows each container from shipment to port, delivery and unloading, with stock based on the counted quantity rather than the declared one.',
      'Flags short, over, damaged and undeclared goods for review when a container is unloaded.',
      'Includes order slips for sales, receiving reports, an audit log and role-based access.',
    ],
    tags: ['React', 'TypeScript', 'Ant Design', 'TanStack Query', 'Fastify', 'Drizzle ORM', 'PostgreSQL'],
    images: [warehouseImage],
    tone: 'project-art--orbit',
  },
  {
    title: 'Web Payroll System',
    date: '07/2026 - 08/2026',
    description: 'A web-based payroll system with automated payroll register computation, deriving gross pay, deductions and net pay from parsed biometric timesheet data.',
    points: [
      'Implemented configurable payroll policies for rate rules, deductions and pay periods, so computations can be adjusted without code changes.',
      'Enforced row-level security in PostgreSQL via Supabase to limit payroll records to authorized roles.',
      'Integrated a webhook-driven email service that alerts the relevant users when a payroll status changes.',
    ],
    tags: ['ReactJS', 'Supabase', 'PostgreSQL', 'Vercel'],
    images: [payrollImage1, payrollImage2],
    tone: 'project-art--signal',
  },
  {
    title: 'RAG Framework',
    date: '06/2025 - 01/2026',
    description: 'My thesis: a hybrid Retrieval Augmented Generation pipeline for financial data analysis, combining graph and vector-based retrieval with optimized preprocessing to boost accuracy and efficiency.',
    points: [
      'Used AWS EC2 and DigitalOcean Droplets to deploy a self-hosted LLM and manage resource-intensive tasks.',
      'Containerized the vector and graph databases using Docker.',
    ],
    tags: ['Python', 'Milvus', 'Neo4J', 'Langchain', 'AWS EC2', 'DigitalOcean', 'Docker'],
    github: 'https://github.com/Shabimbawa/RAG_Framework',
    images: [ragImage],
    tone: 'project-art--signal',
  },
  {
    title: 'HomeCare Mobile App',
    date: '10/2025 - 01/2026',
    description: 'A cross-platform mobile app that streamlines booking homecare services, built in React Native from my own wireframes.',
    points: [
      'Designed and prototyped the complete UI/UX in Figma, focusing on accessibility standards for elderly and disabled users.',
      'Configured and managed an AWS EC2 instance to host the backend for reliable remote access and API integration during testing.',
    ],
    tags: ['React Native', 'PHP (CodeIgniter 3)', 'AWS EC2', 'Figma'],
    images: [homecareImage1, homecareImage2],
    tone: 'project-art--paper',
  },
  {
    title: 'Pickleball Court Scoreboard System',
    date: '2025',
    description: 'Built a real-time pickleball scoreboard system where a dedicated controller endpoint pushes score updates over WebSockets to instantly sync the live scoreboard display for spectators and officials.',
    tags: ['ReactJS', 'Express', 'WebSockets'],
    images: [scoreboardImage1, scoreboardImage2, scoreboardImage3],
    tone: 'project-art--orbit',
  },
  {
    title: 'Target Trial Emulation',
    date: '2025',
    description: 'Implemented a Target Trial Emulation simulation by translating R to Python and integrating clustering methods to enhance time-to-event simulations.',
    tags: ['Python', 'Jupyter Notebook'],
    github: 'https://github.com/CedRaf/Target-Trial-Emulation',
    tone: 'project-art--signal',
  },
  {
    title: 'Event Management System',
    date: '2024',
    description: 'Built an event management system with a modern web stack, streamlining event scheduling and user access with Google Sign-In authentication.',
    tags: ['ReactJS', 'NodeJS', 'Express', 'Prisma', 'MySQL', 'Figma'],
    github: 'https://github.com/CedRaf/Event-Management-System',
    tone: 'project-art--orbit',
  },
  {
    title: 'Inventory Management System',
    date: '2023',
    description: 'Developed an inventory management system focused on improving stock visibility and streamlining inventory operations.',
    tags: ['ReactJS', 'NodeJS', 'Express', 'Prisma', 'MySQL'],
    github: 'https://github.com/CedRaf/Inventory-Management-System-Web2',
    tone: 'project-art--signal',
  },
]
