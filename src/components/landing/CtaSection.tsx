import Image from "next/image";
import Link from "next/link";

export function CtaSection() {
  return (
    <section id="about" className="py-16 px-6 bg-amber-50">
      <div className="mx-auto max-w-6xl">
        <div className="relative rounded-3xl overflow-hidden shadow-lg min-h-[280px] flex items-center">
          {/* Background image */}
          <Image
            src="https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1200&q=80"
            alt="Bakery background"
            fill
            className="object-cover"
            sizes="1200px"
          />
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-amber-950/90 via-amber-900/75 to-amber-800/50" />

          {/* Content */}
          <div className="relative px-10 py-12 max-w-xl">
            <span className="inline-block rounded-full bg-amber-400/20 border border-amber-400/30 px-3 py-1 text-xs font-semibold text-amber-300 mb-4">
              Get Started Today
            </span>
            <h2 className="text-3xl font-extrabold text-white leading-snug mb-3">
              Ready to Streamline Your Bakery?
            </h2>
            <p className="text-sm text-amber-100/80 mb-8 leading-relaxed">
              Join the professional bakery management suite. Manage orders, track inventory,
              and grow your business — all from one dashboard.
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/auth"
                className="rounded-xl bg-amber-500 px-7 py-3 text-sm font-bold text-white hover:bg-amber-400 transition-colors shadow-lg"
              >
                Log In to Dashboard
              </Link>
              <Link
                href="#features"
                className="rounded-xl border border-white/30 bg-white/10 backdrop-blur px-7 py-3 text-sm font-bold text-white hover:bg-white/20 transition-colors"
              >
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
