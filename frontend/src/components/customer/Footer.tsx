import React from 'react'
import Link from 'next/link'
import { ShoppingBag, ShieldCheck, Clock, Award, Phone, Mail, MapPin } from 'lucide-react'

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-12 pb-24 sm:pb-12 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4">
        {/* Quality Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-10 border-b border-slate-800 text-center">
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/80 text-emerald-400 flex items-center justify-center mb-2">
              <Clock className="w-5 h-5" />
            </div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">30 Mins Express</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Fast doorstep delivery</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/80 text-emerald-400 flex items-center justify-center mb-2">
              <Award className="w-5 h-5" />
            </div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Farm Fresh Quality</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Sourced directly from farmers</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/80 text-emerald-400 flex items-center justify-center mb-2">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Secure Payments</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">100% encrypted & verified</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/80 text-emerald-400 flex items-center justify-center mb-2">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Free Delivery</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">On all orders above ₹499</p>
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 py-10 border-b border-slate-800 text-xs">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-base font-bold text-white">
                Kovai<span className="text-emerald-500">Fresh</span>
              </span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Your premium neighborhood supermarket online. Daily farm produce, staples, dairy, beverages & household essentials delivered with speed.
            </p>
            <div className="mt-3 space-y-1 text-slate-400 font-mono text-[11px]">
              <div>GSTIN: 33AABCF4891M1Z8</div>
              <div>FSSAI: 12422002000891</div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Top Categories</h4>
            <ul className="space-y-2 text-slate-400">
              <li><Link href="/products?category=groceries-staples" className="hover:text-emerald-400 transition">Groceries & Staples (மளிகை)</Link></li>
              <li><Link href="/products?category=dairy-bread-eggs" className="hover:text-emerald-400 transition">Dairy, Bread & Eggs</Link></li>
              <li><Link href="/products?category=farm-fresh-produce" className="hover:text-emerald-400 transition">Farm Fresh Vegetables & Fruits</Link></li>
              <li><Link href="/products?category=beverages" className="hover:text-emerald-400 transition">Beverages & Coffee</Link></li>
              <li><Link href="/products?category=snacks-biscuits" className="hover:text-emerald-400 transition">Snacks & Munchies</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Customer Support</h4>
            <ul className="space-y-2.5 text-slate-400">
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-emerald-500" />
                <span>+91 94432 10987</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-emerald-500" />
                <span>care@kovaifresh.in</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>148, Cross Cut Road, Gandhipuram, Coimbatore - 641012</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Staff & Dashboards</h4>
            <ul className="space-y-2 text-slate-400">
              <li><Link href="/admin" className="hover:text-amber-400 text-amber-300 font-semibold transition">→ Supermarket Admin SaaS Portal</Link></li>
              <li><Link href="/driver" className="hover:text-emerald-400 text-emerald-300 font-semibold transition">→ Delivery Driver PWA App</Link></li>
              <li><Link href="/account" className="hover:text-white transition">Customer Profile & Order History</Link></li>
              <li><Link href="/products" className="hover:text-white transition">View All Products Catalog</Link></li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <div>
            &copy; 2026 Kovai Fresh Supermarket. Commercial E-Commerce Platform. All rights reserved.
          </div>
          <div className="flex items-center gap-3">
            <span>Powered by Django REST & Next.js 15 App Router</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
