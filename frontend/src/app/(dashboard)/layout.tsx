import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { MobileNav } from '@/components/shared/MobileNav'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-6">
              <Link
                href="/dashboard"
                className="text-white font-semibold tracking-tight"
              >
                JARVIS <span className="text-gray-600">/</span>{' '}
                <span className="text-red-500">VERONA</span>
              </Link>
              <nav className="hidden md:flex items-center gap-4 text-sm text-gray-400">
                <Link href="/dashboard" className="hover:text-white transition-colors">
                  Dashboard
                </Link>
                <Link href="/jarvis" className="hover:text-cyan-400 transition-colors">
                  JARVIS
                </Link>
                <Link href="/verona" className="hover:text-red-400 transition-colors">
                  VERONA
                </Link>
                <Link href="/research" className="hover:text-white transition-colors">
                  Research
                </Link>
                <Link href="/tasks" className="hover:text-white transition-colors">
                  Tasks
                </Link>
                <Link href="/memory" className="hover:text-white transition-colors">
                  Memory
                </Link>
                <Link href="/automation" className="hover:text-white transition-colors">
                  Automation
                </Link>
                <Link href="/messages" className="hover:text-white transition-colors">
                  Messages
                </Link>
              </nav>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500 hidden sm:inline">
                {user.email}
              </span>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="text-sm text-gray-400 hover:text-white transition-colors"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto pb-16 md:pb-0">
        <ErrorBoundary>{children}</ErrorBoundary>
      </main>
      <MobileNav />
    </div>
  )
}