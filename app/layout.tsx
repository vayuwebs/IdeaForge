import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Sidebar from '@/components/layout/Sidebar'
import MobileNav from '@/components/layout/MobileNav'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'IdeaForge',
  description: 'AI-powered Business Idea Evaluator and Management Suite',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-bg text-slate-900 min-h-screen pb-24 md:pb-0`}>
        <Sidebar />
        <main className="md:ml-[240px] min-h-screen">
          {children}
        </main>
        <MobileNav />
        <Toaster position="bottom-right" />
      </body>
    </html>
  )
}
