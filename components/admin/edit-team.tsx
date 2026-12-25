'use client'

import { AdminSelect } from '@/components/admin/select'
import { adminButton } from '@/components/admin/ui'
import { TeamForm, type TeamFormControls } from '@/components/register/team-form'
import { updateTeamAction } from '@/lib/admin/actions'
import type { SchoolOption, TeamDraft } from '@/lib/teams/schema'

const controls: TeamFormControls = { button: adminButton, Select: AdminSelect, compact: true }

/** The registration form with the admin panel's own buttons and dropdown. */
export function EditTeam({ id, schools, initial }: { id: string; schools: SchoolOption[]; initial: TeamDraft }) {
  return (
    <TeamForm
      mode="admin"
      schools={schools}
      mixedSchools
      initial={initial}
      save={(data, reason) => updateTeamAction(id, data, reason)}
      controls={controls}
    />
  )
}
