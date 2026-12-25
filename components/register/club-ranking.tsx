'use client'

import { Reorder, useDragControls } from 'motion/react'
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { clubs, crestClass, type ClubId } from '@/lib/site-config'
import { cn } from '@/lib/utils'

const byId = Object.fromEntries(clubs.map((c) => [c.id, c])) as Record<ClubId, (typeof clubs)[number]>

function RankRow({
  id,
  rank,
  total,
  onMove,
}: {
  id: ClubId
  rank: number
  total: number
  onMove: (from: number, to: number) => void
}) {
  const t = useTranslations()
  const club = byId[id]
  const name = t(`clubs.${id}.name`)
  const controls = useDragControls()
  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={controls}
      className="flex min-w-0 items-center gap-1.5 rounded-2xl border border-border bg-background/70 p-2 sm:gap-3 sm:p-3 sm:pe-2"
      whileDrag={{ scale: 1.02, boxShadow: '0 12px 40px rgb(0 0 0 / 0.5)', zIndex: 10 }}
    >
      <button
        type="button"
        aria-label={t('team.dragClub', { club: name })}
        onPointerDown={(e) => controls.start(e)}
        className="flex size-9 shrink-0 cursor-grab touch-none sm:size-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical className="size-5" />
      </button>
      <span
        aria-hidden="true"
        className="w-5 shrink-0 text-center font-display text-2xl font-bold text-accent sm:w-8 sm:text-3xl"
      >
        {rank}
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={club.logo}
        alt=""
        width={club.logoSize[0]}
        height={club.logoSize[1]}
        draggable={false}
        className={cn('hidden h-8 w-8 shrink-0 object-contain min-[380px]:block sm:h-10 sm:w-10', crestClass(id))}
      />
      <span className="min-w-0 flex-1 font-display text-base font-bold uppercase leading-tight tracking-wide sm:text-2xl">
        <span className="sr-only">{t('team.rank', { rank })} </span>
        {name}
      </span>
      <div className="flex shrink-0 flex-col sm:flex-row">
        <button
          type="button"
          aria-label={t('team.moveUp', { club: name })}
          disabled={rank === 1}
          onClick={() => onMove(rank - 1, rank - 2)}
          className="flex size-8 items-center justify-center rounded-lg hover:bg-foreground/10 sm:size-10 disabled:opacity-30"
        >
          <ChevronUp className="size-5" />
        </button>
        <button
          type="button"
          aria-label={t('team.moveDown', { club: name })}
          disabled={rank === total}
          onClick={() => onMove(rank - 1, rank)}
          className="flex size-8 items-center justify-center rounded-lg hover:bg-foreground/10 sm:size-10 disabled:opacity-30"
        >
          <ChevronDown className="size-5" />
        </button>
      </div>
    </Reorder.Item>
  )
}

export function ClubRanking({
  value,
  onChange,
}: {
  value: ClubId[]
  onChange: (next: ClubId[]) => void
}) {
  const move = (from: number, to: number) => {
    const next = [...value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  return (
    <Reorder.Group axis="y" values={value} onReorder={onChange} className="flex flex-col gap-2" role="list">
      {value.map((id, i) => (
        <RankRow key={id} id={id} rank={i + 1} total={value.length} onMove={move} />
      ))}
    </Reorder.Group>
  )
}
