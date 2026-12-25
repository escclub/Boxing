// npm run make-admin -- someone@school.dz — gives an existing, verified account the admin role.
import { config } from 'dotenv'
import pg from 'pg'

config({ path: '.env.local', quiet: true })
config({ path: '.env', quiet: true })

const email = process.argv[2]?.trim().toLowerCase()
const url = process.env.DATABASE_URL
if (!email || !url) {
  console.error(url ? 'Usage: npm run make-admin -- someone@school.dz' : 'DATABASE_URL is not set.')
  process.exit(1)
}

const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  await client.query('begin')
  const { rows } = await client.query(
    'select id, name, role, email_verified from users where lower(email) = $1 for update',
    [email],
  )
  const user = rows[0]
  if (!user) throw new Error('No account uses this email. Sign up on the site first.')
  if (!user.email_verified) throw new Error('Verify this email first, using the link that was sent to it.')
  if (user.role === 'admin') throw new Error('This account is already an admin.')
  await client.query(`update users set role = 'admin', updated_at = now() where id = $1`, [user.id])
  await client.query(
    `insert into audit_log (actor_name, action, entity_type, entity_id, entity_label, before, after)
     values ('make-admin command', 'user.role', 'user', $1, $2, $3, $4)`,
    [user.id, user.name, { role: user.role }, { role: 'admin' }],
  )
  await client.query('commit')
  console.log(`${user.name} is now an admin on ${new URL(url).hostname}.`)
} catch (error) {
  await client.query('rollback')
  console.error(error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
