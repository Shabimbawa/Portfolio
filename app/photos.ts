import type { StaticImageData } from 'next/image'
import airport from '../public/profile.jpeg'
import graduation from '../public/profile2.jpeg'
import bookshop from '../public/profile4.jpg'
import wheel from '../public/profile5.jpeg'
import ceremony from '../public/profile6.jpeg'

export type Photo = {
  image: StaticImageData
  alt: string // read out by screen readers; not shown
  /** Where its pin sits on the Earth, in degrees: north and east are positive. */
  lat: number
  lon: number
}

// In list order. Add an entry here and it gets a number and a pin.
// The pins are spread out so they're easy to tell apart, not where the photos were taken: change them freely.
export const photos: Photo[] = [
  { image: airport, alt: 'At the airport', lat: 36, lon: 138 },
  { image: graduation, alt: 'Graduation day', lat: 10.3, lon: 123.9 },
  { image: bookshop, alt: 'Bookshop visit', lat: 48.9, lon: 2.4 },
  { image: ceremony, alt: 'Graduation march', lat: -25, lon: 134 },
  { image: wheel, alt: 'Wheel reflection', lat: 39, lon: -98 },
]
