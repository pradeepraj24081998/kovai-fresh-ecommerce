'use client'

import React, { useState, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CartDrawer } from '@/components/customer/CartDrawer'
import { LocationModal } from '@/components/customer/LocationModal'
import { SearchModal } from '@/components/customer/SearchModal'

export const Providers: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mounted, setMounted] = useState(false)
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        staleTime: 1000 * 60 * 2, // 2 minutes
      }
    }
  }))

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {mounted && (
        <>
          <CartDrawer />
          <LocationModal />
          <SearchModal />
        </>
      )}
    </QueryClientProvider>
  )
}
