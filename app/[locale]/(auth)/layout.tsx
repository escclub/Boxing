import { ClientMessages } from '@/components/client-messages'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClientMessages only={['auth', 'common', 'fields', 'fieldErrors', 'results']}>{children}</ClientMessages>
  )
}
