import 'server-only'
import { after } from 'next/server'

/** Runs slow work, such as sending an email, after the answer has been sent. */
export function inBackground(task: () => Promise<unknown>) {
  const run = () => task().catch((error) => console.error('Background task failed', error))
  try {
    after(run)
  } catch {
    // Outside a request there is nothing to wait for.
    void run()
  }
}
