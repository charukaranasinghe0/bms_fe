import Link from "next/link";

function WheatIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" className="h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 4 C20 4 14 10 14 18 C14 24 17 28 20 30 C23 28 26 24 26 18 C26 10 20 4 20 4Z" fill="currentColor" opacity="0.9"/>
      <path d="M20 30 L20 38" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M14 20 C10 18 8 14 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M26 20 C30 18 32 14 30 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M20 30 C16 32 12 30 11 26" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M20 30 C24 32 28 30 29 26" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

export function LandingNav() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-amber-100 shadow-sm">
      <div className="mx-auto max-w-6xl px-6 flex h-16 items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 shadow-sm">
            <WheatIcon />
          </div>
          <div>
            <p className="text-sm font-extrabold text-zinc-900 leading-tight tracking-tight">BAKERY</p>
            <p className="text-xs text-amber-600 font-semibold tracking-wide">Management Suite</p>
          </div>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600">
          <a href="#features" className="hover:text-amber-600 transition-colors">Features</a>
          <a href="#modules" className="hover:text-amber-600 transition-colors">Modules</a>
          <a href="#about" className="hover:text-amber-600 transition-colors">About</a>
          <a href="#" className="hover:text-amber-600 transition-colors">Contact</a>
        </nav>

        {/* CTA */}
        <div className="flex items-center gap-3">
          <Link
            href="/auth"
            className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 transition-colors"
          >
            Log In
          </Link>
          <Link
            href="/auth"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 transition-colors shadow-sm"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </header>
  );
}
