import { Archivo_Black, Arimo } from 'next/font/google'

// Arial and Arial Black, which the store's printed signs used, can't ship in the image. Arimo
// has Arial's metrics, and Archivo Black is the free font closest to Arial Black, which has no
// metric-compatible clone
export const signHeavyFont = Archivo_Black({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-sign-heavy'
})

export const signBoldFont = Arimo({
  weight: '700',
  subsets: ['latin'],
  variable: '--font-sign-bold'
})
