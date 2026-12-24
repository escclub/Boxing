/** Student card rules, shared by the form and the server. */

export const MAX_STUDENT_CARD_BYTES = 5 * 1024 * 1024

const CARD_TYPES = [
  { extension: '.pdf', contentType: 'application/pdf', signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { extension: '.jpg', contentType: 'image/jpeg', signature: [0xff, 0xd8, 0xff] },
  { extension: '.png', contentType: 'image/png', signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
] as const

export type StudentCardType = (typeof CARD_TYPES)[number]

type StudentCardCheck = { ok: true; file: File; type: StudentCardType } | { ok: false; error: string }

/**
 * Identifies the card from its first bytes. The file name and the type sent by
 * the browser are chosen by the sender, so neither can be trusted.
 */
export async function checkStudentCard(file: unknown): Promise<StudentCardCheck> {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Upload the student card.' }
  }
  if (file.size > MAX_STUDENT_CARD_BYTES) {
    return { ok: false, error: 'The student card must be 5 MB or smaller.' }
  }

  let start: Uint8Array
  try {
    start = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  } catch {
    return { ok: false, error: 'This file could not be read. Choose it again.' }
  }

  const type = CARD_TYPES.find(({ signature }) => signature.every((byte, i) => start[i] === byte))
  if (!type) return { ok: false, error: 'Use a PDF, JPG, or PNG student card.' }
  return { ok: true, file, type }
}
