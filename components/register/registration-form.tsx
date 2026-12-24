'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { ClubRanking } from '@/components/register/club-ranking'
import { FormSection, SelectField, TextField } from '@/components/register/form-controls'
import { issuesToErrors, registrationSchema } from '@/lib/registration-schema'
import { DECLARATION_TEXT, clubIds, event, type ClubId } from '@/lib/site-config'
import { checkStudentCard } from '@/lib/student-card'
import { cn } from '@/lib/utils'

type StudentCategory = 'ensia' | 'external'

const CATEGORY_OPTIONS = [
  { value: 'ensia', label: 'ENSIA student' },
  { value: 'external', label: 'Student at another school' },
] as const satisfies readonly { value: StudentCategory; label: string }[]

const CHECK_FIELDS = 'Please check the highlighted fields and submit again.'

interface PlayerDraft {
  key: number
  fullName: string
  category: StudentCategory
  ensiaEmail: string
  institutionName: string
  studentId: string
  studentCard: File | null
}

type Result =
  | { kind: 'idle' }
  | { kind: 'error'; message: string }
  | { kind: 'success'; message: string }

export function RegistrationForm() {
  const nextKey = useRef(event.squad.min)
  const formRef = useRef<HTMLFormElement>(null)

  const [leader, setLeader] = useState({
    fullName: '',
    category: 'ensia' as StudentCategory,
    ensiaEmail: '',
    institutionName: '',
  })
  const [team, setTeam] = useState({ name: '', leaderPhone: '' })
  const [players, setPlayers] = useState<PlayerDraft[]>(() =>
    Array.from({ length: event.squad.min }, (_, key) => ({
      key,
      fullName: '',
      category: 'ensia',
      ensiaEmail: '',
      institutionName: '',
      studentId: '',
      studentCard: null,
    })),
  )
  const [ranking, setRanking] = useState<ClubId[]>([...clubIds])
  const [declaration, setDeclaration] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<Result>({ kind: 'idle' })

  const count = players.length
  const countOk = count >= event.squad.min && count <= event.squad.max

  const updatePlayer = (index: number, patch: Partial<PlayerDraft>) =>
    setPlayers((list) => list.map((player, i) => (i === index ? { ...player, ...patch } : player)))

  const addPlayer = () =>
    setPlayers((list) =>
      list.length >= event.squad.max
        ? list
        : [
            ...list,
            {
              key: nextKey.current++,
              fullName: '',
              category: 'ensia',
              ensiaEmail: '',
              institutionName: '',
              studentId: '',
              studentCard: null,
            },
          ],
    )

  const removePlayer = (index: number) => {
    setPlayers((list) => list.filter((_, i) => i !== index))
    // Errors are stored by position, so they would point at the wrong player now.
    setErrors({})
  }

  const showFieldErrors = (fieldErrors: Record<string, string>, message: string) => {
    setErrors(fieldErrors)
    setResult({ kind: 'error', message })
    focusFirstError()
  }

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus(),
    )

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setResult({ kind: 'idle' })

    const applicationPlayers = players.map((player, index) => {
      if (index === 0) {
        return leader.category === 'ensia'
          ? {
              fullName: leader.fullName,
              category: 'ensia' as const,
              ensiaEmail: leader.ensiaEmail,
              studentId: player.studentId,
            }
          : {
              fullName: leader.fullName,
              category: 'external' as const,
              institutionName: leader.institutionName,
              studentId: player.studentId,
            }
      }
      return player.category === 'ensia'
        ? {
            fullName: player.fullName,
            category: 'ensia' as const,
            ensiaEmail: player.ensiaEmail,
            studentId: player.studentId,
          }
        : {
            fullName: player.fullName,
            category: 'external' as const,
            institutionName: player.institutionName,
            studentId: player.studentId,
          }
    })

    const cleaned = {
      leader,
      team,
      players: applicationPlayers,
      ranking,
      declaration,
    }

    setSubmitting(true)

    try {
      const local = registrationSchema.safeParse(cleaned)
      const localErrors = local.success ? {} : issuesToErrors(local.error.issues)
      for (const [index, player] of applicationPlayers.entries()) {
        if (player.category !== 'external') continue
        const card = await checkStudentCard(players[index].studentCard)
        if (!card.ok) localErrors[`players.${index}.studentCard`] = card.error
      }
      if (Object.keys(localErrors).length > 0) {
        showFieldErrors(localErrors, CHECK_FIELDS)
        return
      }
      setErrors({})

      const formData = new FormData()
      formData.set('application', JSON.stringify(cleaned))
      applicationPlayers.forEach((player, index) => {
        const file = players[index].studentCard
        if (player.category === 'external' && file) formData.set(`studentCard-${index}`, file)
      })

      const res = await fetch('/api/register', { method: 'POST', body: formData })
      const data = await res.json().catch(() => ({}))
      if (!res.ok && data.errors) {
        showFieldErrors(data.errors, data.message ?? CHECK_FIELDS)
      } else if (!res.ok) {
        setResult({ kind: 'error', message: data.message ?? 'Something went wrong. Please try again.' })
      } else if (data.ok) {
        setResult({ kind: 'success', message: data.message })
      }
    } catch {
      setResult({ kind: 'error', message: 'Could not reach the server. Check your connection and try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <FormSection
        step={1}
        title="Team leader"
        description="Enter the leader's registration details."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Full name"
            autoComplete="name"
            value={leader.fullName}
            onChange={(event) => setLeader({ ...leader, fullName: event.target.value })}
            error={errors['leader.fullName']}
          />
          <SelectField
            label="Student category"
            options={CATEGORY_OPTIONS}
            value={leader.category}
            onChange={(event) => setLeader({ ...leader, category: event.target.value as StudentCategory })}
            error={errors['leader.category']}
          />
          {leader.category === 'ensia' ? (
            <TextField
              label="ENSIA school email"
              type="email"
              autoComplete="email"
              value={leader.ensiaEmail}
              onChange={(event) => setLeader({ ...leader, ensiaEmail: event.target.value })}
              error={errors['leader.ensiaEmail'] ?? errors['players.0.ensiaEmail']}
            />
          ) : (
            <TextField
              label="University or school"
              value={leader.institutionName}
              onChange={(event) => setLeader({ ...leader, institutionName: event.target.value })}
              error={errors['leader.institutionName'] ?? errors['players.0.institutionName']}
            />
          )}
        </div>
      </FormSection>

      <FormSection step={2} title="Team information">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Team name"
            value={team.name}
            onChange={(event) => setTeam({ ...team, name: event.target.value })}
            error={errors['team.name']}
            hint="Must be unique."
          />
          <TextField
            label="Leader phone number"
            type="tel"
            autoComplete="tel"
            value={team.leaderPhone}
            onChange={(event) => setTeam({ ...team, leaderPhone: event.target.value })}
            error={errors['team.leaderPhone']}
          />
        </div>
      </FormSection>

      <FormSection
        step={3}
        title="Your squad"
        description={`Register ${event.squad.min} to ${event.squad.max} players, including yourself. A student can belong to only one team.`}
      >
        <p
          role="status"
          className={cn(
            'mb-5 inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-semibold',
            countOk ? 'border-accent text-accent' : 'border-destructive text-destructive',
          )}
        >
          {count} of {event.squad.max} players
          {!countOk && ` (minimum ${event.squad.min})`}
        </p>
        {errors.players && <p className="mb-4 text-sm font-medium text-destructive">{errors.players}</p>}

        <ol className="flex flex-col gap-4">
          {players.map((player, index) => {
            const isLeader = index === 0
            const category = isLeader ? leader.category : player.category
            return (
              <li key={player.key} className="rounded-2xl border border-border bg-background/50 p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold uppercase tracking-wide">
                    Player {index + 1}
                    {isLeader && <span className="ml-2 text-sm text-accent">Team leader</span>}
                  </h3>
                  {!isLeader && (
                    <button
                      type="button"
                      onClick={() => removePlayer(index)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Remove<span className="sr-only"> player {index + 1}</span>
                    </button>
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {isLeader ? (
                    <TextField label="Full name" value={leader.fullName} readOnly error={errors['players.0.fullName']} />
                  ) : (
                    <TextField
                      label="Full name"
                      value={player.fullName}
                      onChange={(event) => updatePlayer(index, { fullName: event.target.value })}
                      error={errors[`players.${index}.fullName`]}
                    />
                  )}
                  {isLeader ? null : (
                    <SelectField
                      label="Student category"
                      options={CATEGORY_OPTIONS}
                      value={category}
                      onChange={(event) => updatePlayer(index, { category: event.target.value as StudentCategory })}
                    />
                  )}
                  {category === 'ensia' ? (
                    isLeader ? (
                      <TextField
                        label="ENSIA school email"
                        type="email"
                        value={leader.ensiaEmail}
                        readOnly
                        error={errors['players.0.ensiaEmail']}
                      />
                    ) : (
                      <TextField
                        label="ENSIA school email"
                        type="email"
                        value={player.ensiaEmail}
                        onChange={(event) => updatePlayer(index, { ensiaEmail: event.target.value })}
                        error={errors[`players.${index}.ensiaEmail`]}
                      />
                    )
                  ) : isLeader ? (
                    <TextField
                      label="University or school"
                      value={leader.institutionName}
                      readOnly
                      error={errors['players.0.institutionName']}
                    />
                  ) : (
                    <TextField
                      label="University or school"
                      value={player.institutionName}
                      onChange={(event) => updatePlayer(index, { institutionName: event.target.value })}
                      error={errors[`players.${index}.institutionName`]}
                    />
                  )}
                  <TextField
                    label="Student ID"
                    value={player.studentId}
                    onChange={(event) => updatePlayer(index, { studentId: event.target.value })}
                    error={errors[`players.${index}.studentId`]}
                  />
                  {category === 'external' && (
                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <label className="text-sm font-semibold" htmlFor={`student-card-${player.key}`}>
                        Student card
                      </label>
                      <input
                        id={`student-card-${player.key}`}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        onChange={(event) => updatePlayer(index, { studentCard: event.target.files?.[0] ?? null })}
                        className="h-12 w-full rounded-xl border border-input bg-background/60 px-3 py-2 text-sm"
                        aria-invalid={errors[`players.${index}.studentCard`] ? true : undefined}
                      />
                      {errors[`players.${index}.studentCard`] && (
                        <p className="text-sm font-medium text-destructive">{errors[`players.${index}.studentCard`]}</p>
                      )}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>

        <button
          type="button"
          onClick={addPlayer}
          disabled={count >= event.squad.max}
          className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full border border-foreground/30 px-6 font-display text-lg font-bold uppercase tracking-wider hover:border-accent hover:text-accent disabled:opacity-40"
        >
          <Plus className="size-5" aria-hidden="true" />
          Add player
        </button>
      </FormSection>

      <FormSection
        step={4}
        title="Rank the six clubs"
        description="Drag the grip, or use the arrows, to order the clubs."
      >
        <ClubRanking value={ranking} onChange={setRanking} />
        {errors.ranking && <p className="mt-3 text-sm font-medium text-destructive">{errors.ranking}</p>}
      </FormSection>

      <FormSection step={5} title="Declaration">
        <label className="flex cursor-pointer items-start gap-4">
          <input
            type="checkbox"
            checked={declaration}
            onChange={(event) => setDeclaration(event.target.checked)}
            aria-invalid={errors.declaration ? true : undefined}
            className="mt-1 size-6 shrink-0 accent-[#59c2ff]"
          />
          <span className="leading-relaxed">{DECLARATION_TEXT}</span>
        </label>
        {errors.declaration && <p className="mt-3 text-sm font-medium text-destructive">{errors.declaration}</p>}
      </FormSection>

      <div aria-live="polite">
        {result.kind === 'success' && (
          <p className="rounded-2xl border border-accent/60 bg-accent/10 p-5 leading-relaxed">{result.message}</p>
        )}
        {result.kind === 'error' && (
          <p className="rounded-2xl border border-destructive bg-destructive/10 p-5 leading-relaxed">{result.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-14 items-center justify-center rounded-full bg-primary px-10 font-display text-xl font-bold uppercase tracking-wider text-primary-foreground hover:bg-primary/85 disabled:opacity-60 sm:self-start"
      >
        {submitting ? 'Submitting application...' : 'Submit application'}
      </button>
    </form>
  )
}
