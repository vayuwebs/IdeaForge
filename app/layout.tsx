import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import './workspace.css'

const geist = localFont({src: './fonts/GeistVF.woff'})
export const metadata: Metadata = {
  title: 'IdeaForge · Project workspace',
  description: 'Projects, tasks, discussions and expenses for your team.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body className={geist.className}>{children}</body></html>
}
