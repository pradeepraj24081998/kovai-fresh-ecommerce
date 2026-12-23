import React from 'react'
import { Header } from '@/components/customer/Header'
import { BottomNav } from '@/components/customer/BottomNav'
import { Footer } from '@/components/customer/Footer'

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 pb-16 sm:pb-0">{children}</main>
      <BottomNav />
      <Footer />
    </div>
  )
}
