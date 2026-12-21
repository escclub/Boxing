import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const localRoot = path.join(process.cwd(), '.private', 'student-cards')

function s3Client() {
  return new S3Client({
    forcePathStyle: true,
  })
}

export function getStudentCardKey(fileName: string) {
  const extension = path.extname(fileName).toLowerCase().slice(0, 10)
  return `student-cards/${randomUUID()}${extension}`
}

export async function savePrivateFile(key: string, file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())

  if (process.env.STUDENT_CARD_BUCKET) {
    await s3Client().send(
      new PutObjectCommand({
        Bucket: process.env.STUDENT_CARD_BUCKET,
        Key: key,
        Body: bytes,
        ContentType: file.type || 'application/octet-stream',
        CacheControl: 'private, max-age=0',
      }),
    )
    return
  }

  const destination = path.join(localRoot, path.basename(key))
  await mkdir(path.dirname(destination), { recursive: true })
  await writeFile(destination, bytes, { mode: 0o600 })
}

export async function getPrivateFile(key: string) {
  if (process.env.STUDENT_CARD_BUCKET) {
    const url = await getSignedUrl(
      s3Client(),
      new GetObjectCommand({
        Bucket: process.env.STUDENT_CARD_BUCKET,
        Key: key,
      }),
      { expiresIn: 300 },
    )
    return { kind: 'redirect' as const, url }
  }

  const filePath = path.join(localRoot, path.basename(key))
  return { kind: 'buffer' as const, bytes: await readFile(filePath) }
}
