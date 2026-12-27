'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { photos } from './photos'

/** Shared between the list (which writes it) and the 3D loop (which reads it and moves the elements). */
export type PickerState = {
  open: number | null
  rows: (HTMLElement | null)[]
  arc: SVGPathElement | null // the line the buttons sit on
  card: HTMLElement | null // kept on the open photo's pin
}

/** Buttons hugging the Earth. Clicking one turns the Earth to its pin and opens the photo there; clicking anywhere else closes it. */
export default function PhotoPicker({ active, picker }: { active: boolean; picker: PickerState }) {
  const [open, setOpen] = useState<number | null>(null)

  // Travelling away closes the photo
  useEffect(() => {
    if (!active) setOpen(null)
    else for (const photo of photos) new Image().src = photo.image.src // ready before the first click
  }, [active])

  useEffect(() => { picker.open = open }, [picker, open])

  useEffect(() => {
    if (open === null) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(null) }
    const onClick = (event: MouseEvent) => { if (!(event.target as Element).closest('.photo-picker')) setOpen(null) }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('click', onClick)
    }
  }, [open])

  return (
    <div className="photo-picker">
      <svg className="photo-arc" aria-hidden="true"><path ref={(element) => { picker.arc = element }} /></svg>
      <ol aria-label="Photos">
        {photos.map((photo, i) => (
          <li key={photo.image.src} ref={(element) => { picker.rows[i] = element }}>
            <button type="button" aria-label={`Photo ${i + 1}: ${photo.alt}`} aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} />
          </li>
        ))}
      </ol>
      <div className="photo-pin" ref={(element) => { picker.card = element }}>
        <AnimatePresence>
          {open !== null && (
            <motion.figure
              key={open}
              className="photo-card"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, transition: { delay: 0.45, duration: 0.4, ease: [0.16, 1, 0.3, 1] } }}
              exit={{ scale: 0, opacity: 0, transition: { duration: 0.2 } }}
            >
              <img src={photos[open].image.src} width={photos[open].image.width} height={photos[open].image.height} alt={photos[open].alt} />
            </motion.figure>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
