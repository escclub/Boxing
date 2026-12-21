import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3'

export async function deletePrivateFile(key: string) {
  if (process.env.STUDENT_CARD_BUCKET) {
    await new S3Client({ forcePathStyle: true }).send(
      new DeleteObjectCommand({
        Bucket: process.env.STUDENT_CARD_BUCKET,
        Key: key,
      }),
    )
    return
  }

  await unlink(path.join(process.cwd(), '.private', 'student-cards', path.basename(key))).catch(() => undefined)
}
