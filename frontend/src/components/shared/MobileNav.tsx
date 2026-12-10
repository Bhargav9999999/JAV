'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/dashboard', label: 'Home' },
  { href: '/jarvis', label: 'JARVIS' },
  { href: '/verona', label: 'VERONA' },
  { href: '/research', label: 'Research' },
  { href: '/tasks', label: 'Tasks' },
]

export function MobileNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 border-t border-gray-800 bg-gray-900/95 backdrop-blur md:hidden z-50">
      <div className="flex justify-around">
        {LINKS.map((link) => {
          const active = pathname === link.href || pathname.startsWith(link.href + '/')
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex-1 py-2.5 text-center text-[11px] transition-colors ${
                active ? 'text-cyan-400' : 'text-gray-500'
              }`}
            >
              {link.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}