import { create } from 'zustand'
import { User, Cart } from './types'

interface LocationState {
  city: string
  pincode: string
  zone: string
  isModalOpen: boolean
  setLocation: (city: string, pincode: string, zone: string) => void
  openLocationModal: () => void
  closeLocationModal: () => void
}

export const useLocationStore = create<LocationState>((set) => ({
  city: 'Coimbatore',
  pincode: '641012',
  zone: 'Gandhipuram / Cross Cut Rd',
  isModalOpen: false,
  setLocation: (city, pincode, zone) => set({ city, pincode, zone, isModalOpen: false }),
  openLocationModal: () => set({ isModalOpen: true }),
  closeLocationModal: () => set({ isModalOpen: false }),
}))

interface CartState {
  cart: Cart | null
  isOpen: boolean
  isUpdating: boolean
  setCart: (cart: Cart | null) => void
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
  toggleCart: () => void
  setIsUpdating: (val: boolean) => void
}

export const useCartStore = create<CartState>((set) => ({
  cart: null,
  isOpen: false,
  isUpdating: false,
  setCart: (cart) => set({ cart }),
  clearCart: () => set({ cart: null }),
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
  setIsUpdating: (val) => set({ isUpdating: val }),
}))

interface AuthState {
  user: User | null
  token: string | null
  isInitialized: boolean
  setUser: (user: User | null, token?: string) => void
  logout: () => void
  initAuth: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isInitialized: false,
  setUser: (user, token) => {
    if (token) {
      localStorage.setItem('access_token', token)
    }
    if (user) {
      localStorage.setItem('user_info', JSON.stringify(user))
    }
    set({ user, token: token || null, isInitialized: true })
  },
  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user_info')
    set({ user: null, token: null })
  },
  initAuth: () => {
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('access_token')
    const userJson = localStorage.getItem('user_info')
    if (token && userJson) {
      try {
        const user = JSON.parse(userJson)
        set({ user, token, isInitialized: true })
      } catch {
        set({ isInitialized: true })
      }
    } else {
      set({ isInitialized: true })
    }
  },
}))

interface SearchState {
  isOpen: boolean
  openSearch: () => void
  closeSearch: () => void
}

export const useSearchStore = create<SearchState>((set) => ({
  isOpen: false,
  openSearch: () => set({ isOpen: true }),
  closeSearch: () => set({ isOpen: false }),
}))
