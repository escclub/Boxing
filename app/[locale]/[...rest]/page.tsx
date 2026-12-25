import { notFound } from 'next/navigation'

/** Unknown addresses get the translated "page not found". */
export default function UnknownPage() {
  notFound()
}
