'use client'

import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * Slides each word up from behind a mask, one after another.
 * The in-view trigger lives on the unclipped outer element; words hidden
 * behind their mask would never count as visible.
 */
export function WordReveal({
  text,
  className,
  delay = 0,
}: {
  text: string
  className?: string
  delay?: number
}) {
  return (
    <motion.span
      className={cn('block', className)}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: '0px 0px -6% 0px' }}
      transition={{ delayChildren: delay, staggerChildren: 0.1 }}
    >
      {text.split(' ').map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            variants={{ hidden: { y: '110%' }, shown: { y: 0 } }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            {word}
            {'\u00A0'}
          </motion.span>
        </span>
      ))}
    </motion.span>
  )
}
