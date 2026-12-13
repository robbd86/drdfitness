import { useLayoutEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { LogOut } from "lucide-react";
import { InstallPrompt } from "./InstallPrompt";
import { useAuth } from "@/context/AuthContext";

export function Layout({ children }: { children: ReactNode }) {
  const [path, navigate] = useLocation();
  const { user, logout } = useAuth();
  useLayoutEffect(() => { window.scrollTo(0,0); }, [path]);
  return <div className="min-h-[100dvh] bg-[#0c0d10] text-zinc-50">
    <header className="border-b border-white/[.08] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto max-w-4xl flex items-center justify-between h-14 px-4">
        <Link href="/" aria-label="DRD Fitness home" className="inline-flex items-center gap-1.5">
          <svg width="26" height="24" viewBox="0 0 28 24" aria-hidden="true" fill="#ff742f">
            <path d="M0 18 8 2h5L5 18zm6 4L16 2h5L11 22zm8 0L24 2h4L18 22z"/>
          </svg>
          <span className="font-black italic tracking-[-.06em] text-xl">DRD<span className="hidden sm:inline"> FITNESS</span></span>
        </Link>
        {user && <nav className="flex items-center gap-1 text-sm font-semibold">
          {[[ "/", "Train" ],["/progress","Progress"]].map(([url,label]) =>
            <Link key={url} href={url} aria-current={(url==='/' ? path!=='/progress' : path===url) ? "page" : undefined}
              className="px-3 py-3 text-zinc-400 aria-[current=page]:text-orange-400">{label}</Link>)}
          <button aria-label="Log out" className="p-3 text-zinc-400" onClick={async()=>{await logout(); navigate('/login')}}><LogOut size={17}/></button>
        </nav>}
      </div>
    </header>
    <main className="mx-auto max-w-4xl px-4 pt-4 md:pt-7 pb-[calc(2rem+env(safe-area-inset-bottom))]">{children}</main>
    {user && path==='/' && <InstallPrompt/>}
  </div>
}
