'use client'

import { Check, Info, Plus, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { ClubRanking } from '@/components/register/club-ranking'
import { FormSection, SelectField, TextField } from '@/components/register/form-controls'
import { buttonClass, Notice } from '@/components/ui/form'
import { useFieldErrors } from '@/components/use-field-errors'
import { useRouter } from '@/i18n/navigation'
import { issuesToErrors, type FieldErrors } from '@/lib/account-schema'
import type { Result } from '@/lib/result'
import { clubIds, event as league, type ClubId } from '@/lib/site-config'
import { checkTeam, DECLARATION_TEXT, type SchoolOption, type TeamDraft } from '@/lib/teams/schema'
import { cn } from '@/lib/utils'

type Player = TeamDraft['players'][number]
type Message = { tone: 'good' | 'bad'; text: string } | null

const emptyPlayer = (): Player => ({ fullName: '', email: '', studentId: '' })

/** The buttons and the dropdown of the form. The admin panel brings its own. */
export interface TeamFormControls {
  button: (variant?: 'primary' | 'outline', size?: 'normal' | 'large') => string
  Select: (props: {
    label: string
    options: { value: string; label: string }[]
    value: string
    onValueChange: (value: string) => void
    error?: string
  }) => React.ReactNode
  compact: boolean
}

const siteControls: TeamFormControls = {
  button: buttonClass,
  Select: ({ onValueChange, ...props }) => (
    <SelectField {...props} onChange={(event) => onValueChange(event.target.value)} />
  ),
  compact: false,
}

interface Props {
  /** create: a leader's first submission. edit: a leader changes their team. admin: an admin changes any team. */
  mode: 'create' | 'edit' | 'admin'
  schools: SchoolOption[]
  /** Whether players may come from other schools than the team's own. Always true for an admin. */
  mixedSchools: boolean
  initial: TeamDraft
  save: (data: TeamDraft, reason: string) => Promise<Result>
  saveDraft?: (data: TeamDraft) => Promise<Result>
  controls?: TeamFormControls
}

export function TeamForm({
  mode,
  schools,
  mixedSchools,
  initial,
  save,
  saveDraft,
  controls: { button, Select, compact } = siteControls,
}: Props) {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const nextKey = useRef(initial.players.length)
  const isAdmin = mode === 'admin'

  const [details, setDetails] = useState({
    name: initial.name,
    schoolId: initial.schoolId,
    leaderPhone: initial.leaderPhone,
  })
  const [players, setPlayers] = useState(() => initial.players.map((player, key) => ({ ...player, key })))
  const [order, setOrder] = useState<ClubId[]>(initial.ranking.length ? initial.ranking : clubIds)
  /** The list starts in a neutral order, which only counts once the leader chooses it. */
  const [ordered, setOrdered] = useState(initial.ranking.length === clubIds.length)
  const [achievements, setAchievements] = useState(initial.achievements ?? '')
  const [declaration, setDeclaration] = useState(initial.declaration)
  const [reason, setReason] = useState('')

  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<Message>(null)
  const [busy, setBusy] = useState<'save' | 'draft' | null>(null)
  const [dirty, setDirty] = useState(false)
  const errorText = useFieldErrors(errors)

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const count = players.length
  const { min, max } = league.squad

  const updateDetails = (patch: Partial<typeof details>) => {
    setDirty(true)
    setDetails((current) => ({ ...current, ...patch }))
  }
  const updatePlayer = (index: number, patch: Partial<Player>) => {
    setDirty(true)
    setPlayers((list) => list.map((player, i) => (i === index ? { ...player, ...patch } : player)))
  }
  const addPlayer = () => {
    setDirty(true)
    setPlayers((list) => (list.length >= max ? list : [...list, { ...emptyPlayer(), key: nextKey.current++ }]))
  }
  const removePlayer = (index: number) => {
    setDirty(true)
    setPlayers((list) => list.filter((_, i) => i !== index))
    // Errors are stored by position, so they would point at the wrong player now.
    setErrors({})
  }
  const chooseOrder = (next: ClubId[]) => {
    setDirty(true)
    setOrder(next)
    setOrdered(true)
  }

  const collect = (): TeamDraft => ({
    ...details,
    players: players.map(({ fullName, email, studentId }) => ({ fullName, email, studentId })),
    ranking: ordered ? order : [],
    achievements,
    declaration,
  })

  const showFailure = (code: Extract<Result, { ok: false }>['code'], fieldErrors: FieldErrors = {}) => {
    setErrors(fieldErrors)
    setMessage({ tone: 'bad', text: t(`results.${code}`) })
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus(),
    )
  }

  /** Runs a server action and reports the outcome. Returns true when it was saved. */
  const run = async (kind: 'save' | 'draft', action: () => Promise<Result>) => {
    setBusy(kind)
    setMessage(null)
    try {
      const result = await action()
      if (!result.ok) {
        showFailure(result.code, result.errors)
        return false
      }
      setErrors({})
      setDirty(false)
      return true
    } catch {
      setMessage({ tone: 'bad', text: t('common.networkError') })
      return false
    } finally {
      setBusy(null)
    }
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const data = collect()
    const checked = checkTeam(data, { schools, mixedSchools, saved: mode === 'create' ? undefined : initial })
    if (!checked.success) return showFailure('check_fields', issuesToErrors(checked.error.issues))
    if (!(await run('save', () => save(data, reason)))) return
    if (mode === 'create') {
      router.push('/team?submitted=1')
      return
    }
    setReason('')
    setMessage({ tone: 'good', text: t('team.changesSaved') })
  }

  const keepDraft = async () => {
    if (saveDraft && (await run('draft', () => saveDraft(collect())))) {
      setMessage({ tone: 'good', text: t('team.draftSaved') })
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-6">
      {!isAdmin && (
        <div role="note" className="flex items-start gap-3 rounded-2xl border border-accent bg-background/50 p-4 sm:p-5">
          <Info className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
          <p className="text-sm font-semibold leading-relaxed">{t('team.sameSchoolNote')}</p>
        </div>
      )}

      <FormSection step={1} title={t('team.teamStep')} compact={compact}>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t('fields.teamName')}
            hint={t('fields.teamNameHint')}
            value={details.name}
            onChange={(event) => updateDetails({ name: event.target.value })}
            error={errorText('name')}
          />
          <Select
            label={t('fields.school')}
            options={[
              { value: '', label: t('fields.chooseSchool') },
              ...schools.map((school) => ({ value: school.id, label: school.name })),
            ]}
            value={details.schoolId}
            onValueChange={(schoolId) => updateDetails({ schoolId })}
            error={errorText('schoolId')}
          />
          <TextField
            label={t('fields.leaderPhone')}
            hint={t('fields.leaderPhoneHint')}
            type="tel"
            autoComplete={isAdmin ? 'off' : 'tel'}
            dir="ltr"
            value={details.leaderPhone}
            onChange={(event) => updateDetails({ leaderPhone: event.target.value })}
            error={errorText('leaderPhone')}
          />
        </div>
      </FormSection>

      <FormSection
        step={2}
        compact={compact}
        title={t('team.squadStep')}
        description={`${t('team.squadText')} ${t(mixedSchools ? 'team.squadMixed' : 'team.squadOneSchool')}`}
      >
        <p
          role="status"
          className={cn(
            'mb-5 inline-flex items-center gap-1 rounded-full border px-4 py-1.5 text-sm font-semibold',
            count >= min ? 'border-accent text-accent' : 'border-destructive text-destructive',
          )}
        >
          {t('team.playerCount', { count, max })} {count < min && t('team.playerMinimum', { min })}
        </p>
        {errorText('players') && (
          <p className="mb-4 text-sm font-medium text-destructive">{errorText('players')}</p>
        )}

        <ol className="flex flex-col gap-4">
          {players.map((player, index) => {
            const isLeader = index === 0
            const fixed = isLeader && !isAdmin
            return (
              <li key={player.key} className="rounded-2xl border border-border bg-background/50 p-4 sm:p-5">
                <div className="mb-4 flex min-h-11 items-center justify-between gap-3">
                  <h3 className={compact ? 'font-semibold' : 'font-display text-xl font-bold uppercase tracking-wide'}>
                    {t('team.player', { number: index + 1 })}
                    {isLeader && <span className="ms-2 text-sm text-accent">{t('team.leader')}</span>}
                  </h3>
                  {!isLeader && (
                    <button
                      type="button"
                      onClick={() => removePlayer(index)}
                      aria-label={t('team.removePlayer', { number: index + 1 })}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      {t('common.remove')}
                    </button>
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label={t('fields.fullName')}
                    value={player.fullName}
                    readOnly={fixed}
                    onChange={(event) => updatePlayer(index, { fullName: event.target.value })}
                    error={errorText(`players.${index}.fullName`)}
                    hint={fixed ? t('team.leaderNote') : undefined}
                  />
                  <TextField
                    label={t('fields.email')}
                    type="email"
                    autoComplete="off"
                    dir="ltr"
                    value={player.email}
                    readOnly={fixed}
                    onChange={(event) => updatePlayer(index, { email: event.target.value })}
                    error={errorText(`players.${index}.email`)}
                  />
                  <TextField
                    label={t('fields.studentId')}
                    autoComplete="off"
                    dir="ltr"
                    value={player.studentId}
                    onChange={(event) => updatePlayer(index, { studentId: event.target.value })}
                    error={errorText(`players.${index}.studentId`)}
                  />
                </div>
              </li>
            )
          })}
        </ol>

        <button
          type="button"
          onClick={addPlayer}
          disabled={count >= max}
          className={cn(button('outline'), 'mt-5')}
        >
          <Plus className="size-5" aria-hidden="true" />
          {t('team.addPlayer')}
        </button>

        <div className="mt-6 border-t border-border pt-5">
          <label htmlFor="achievements" className="block text-sm font-semibold">
            {t('fields.achievements')}
          </label>
          <p id="achievements-hint" className="mt-1 text-sm text-muted-foreground">
            {t('fields.achievementsHint')}
          </p>
          <textarea
            id="achievements"
            rows={4}
            maxLength={1000}
            dir="auto"
            value={achievements}
            onChange={(event) => {
              setDirty(true)
              setAchievements(event.target.value)
            }}
            aria-describedby="achievements-hint"
            aria-invalid={errors.achievements ? true : undefined}
            className="mt-2 w-full rounded-2xl border border-border bg-background/50 px-4 py-3 focus-visible:outline-2 focus-visible:outline-accent aria-[invalid=true]:border-destructive"
          />
          {errorText('achievements') && (
            <p className="mt-2 text-sm font-medium text-destructive">{errorText('achievements')}</p>
          )}
        </div>
      </FormSection>

      <FormSection step={3} title={t('team.rankStep')} description={t('team.rankText')} compact={compact}>
        <ClubRanking value={order} onChange={chooseOrder} />
        <div className="mt-4" aria-live="polite">
          {ordered ? (
            <p className="flex min-h-12 items-center gap-2 text-sm font-semibold text-accent">
              <Check className="size-4" aria-hidden="true" />
              {t('team.rankConfirmed')}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => chooseOrder(order)}
              data-invalid={errors.ranking ? true : undefined}
              className={button('outline')}
            >
              {t('team.rankConfirm')}
            </button>
          )}
        </div>
        {errorText('ranking') && !ordered && (
          <p className="mt-3 text-sm font-medium text-destructive">{errorText('ranking')}</p>
        )}
      </FormSection>

      {!isAdmin && (
        <FormSection step={4} title={t('team.declarationStep')}>
          <label className="flex cursor-pointer items-start gap-4">
            <input
              type="checkbox"
              checked={declaration}
              disabled={mode === 'edit'}
              onChange={(event) => {
                setDirty(true)
                setDeclaration(event.target.checked)
              }}
              aria-invalid={errors.declaration ? true : undefined}
              className="mt-1 size-6 shrink-0 accent-[#59c2ff]"
            />
            <span className="leading-relaxed">
              <span lang="en" dir="ltr" className="block">
                {DECLARATION_TEXT}
              </span>
              {locale !== 'en' && (
                <span className="mt-3 block text-muted-foreground">{t('team.declarationTranslation')}</span>
              )}
            </span>
          </label>
          {errorText('declaration') && (
            <p className="mt-3 text-sm font-medium text-destructive">{errorText('declaration')}</p>
          )}
        </FormSection>
      )}

      {isAdmin && (
        <TextField
          label={t('fields.reason')}
          hint={t('fields.reasonHint')}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      )}

      <div aria-live="polite" className="empty:hidden">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={busy !== null} className={button('primary', 'large')}>
          {mode === 'create'
            ? busy === 'save'
              ? t('team.submitting')
              : t('team.submit')
            : busy === 'save'
              ? t('common.saving')
              : t('team.saveChanges')}
        </button>
        {saveDraft && (
          <button
            type="button"
            onClick={keepDraft}
            disabled={busy !== null}
            className={button('outline', 'large')}
          >
            {busy === 'draft' ? t('common.saving') : t('team.saveDraft')}
          </button>
        )}
      </div>
    </form>
  )
}