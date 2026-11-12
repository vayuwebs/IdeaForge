import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import NextTopLoader from 'nextjs-toploader'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'IdeaForge - AI Workspace for Operations and Execution',
  description: 'Run startup operations with role-based dashboards, team management, task execution, finance tracking, and AI-powered idea evaluation.',
  icons: {
    icon: '/favicon.svg?v=2',
    shortcut: '/favicon.svg?v=2',
    apple: '/favicon.svg?v=2',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen`}>
        <NextTopLoader color="#455f87" showSpinner={false} />
        {children}
        <Toaster position="bottom-right" />
      </body>
    </html>
  )
}
