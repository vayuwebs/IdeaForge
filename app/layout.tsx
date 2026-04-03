import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'IdeaForge — AI-Powered Business Intelligence',
  description: 'Evaluate business ideas with AI, manage teams, track expenses, and grow smarter. The all-in-one SaaS platform for entrepreneurs.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen`}>
        {children}
        <Toaster position="bottom-right" />
      </body>
    </html>
  )
}
