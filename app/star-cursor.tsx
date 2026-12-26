'use client'
import { useState, useEffect, useRef } from 'react'

export default function StarCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 })
  const [angle, setAngle] = useState(0)
  const [isVisible, setIsVisible] = useState(false)
  const lastPos = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - lastPos.current.x
      const dy = e.clientY - lastPos.current.y

      // Calculate direction angle so tail points behind movement direction
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        const moveAngle = Math.atan2(dy, dx) * (180 / Math.PI)
        setAngle(moveAngle + 180) // Tail extends backwards
      }

      setPos({ x: e.clientX, y: e.clientY })
      if (!isVisible) setIsVisible(true)

      // Spawn trailing particle sparks on movement
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        const spark = document.createElement('div')
        spark.className = 'comet-spark'
        spark.style.left = `${e.clientX}px`
        spark.style.top = `${e.clientY}px`
        spark.addEventListener('animationend', () => spark.remove()) // fade time is set in globals.css
        document.body.appendChild(spark)
      }

      lastPos.current = { x: e.clientX, y: e.clientY }
    }

    const handleMouseLeave = () => setIsVisible(false)
    const handleMouseEnter = () => setIsVisible(true)

    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)
    document.addEventListener('mouseenter', handleMouseEnter)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
      document.removeEventListener('mouseenter', handleMouseEnter)
    }
  }, [isVisible])

  if (!isVisible) return null

  return (
    <div
      className="comet-cursor-head"
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
      }}
    >
      {/* Dynamic Directional Tail */}
      <div
        className="comet-tail"
        style={{
          transform: `rotate(${angle}deg)`,
        }}
      />

      {/* Star Head Tip */}
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
      </svg>
    </div>
  )
}