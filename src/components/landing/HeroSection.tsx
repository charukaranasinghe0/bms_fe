import Image from "next/image";
import Link from "next/link";

interface QuickActionProps {
  icon: string;
  title: string;
  desc: string;
  href: string;
  dark?: boolean;
}

function QuickAction({ icon, title, desc, href, dark }: QuickActionProps) {
  return (
    <Link href={href}>
      <div className={`flex items-center gap-3 rounded-xl px-3 py-2.5 cursor-pointer transition-all hover:scale-[1.02] shadow-sm ${
        dark ? "bg-amber-900 text-white" : "bg-amber-500 text-white"
      }`}>
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/20 text-base">
          {icon}
        </div>
        <div>
          <p className="font-bold text-sm leading-tight">{title}</p>
          <p className="text-xs text-white/75 leading-snug">{desc}</p>
        </div>
      </div>
    </Link>
  );
}

export function HeroSection() {
  return (
    <section className="bg-amber-50/60 py-12 px-6">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

          {/* Left — headline with bakery bread image */}
          <div className="lg:col-span-1 rounded-2xl bg-white shadow-sm flex flex-col justify-between min-h-[240px] relative overflow-hidden">
            {/* Background bakery image */}
            <div className="absolute inset-0">
              <Image
                src="https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80"
                alt="Artisan bread"
                fill
                className="object-cover opacity-15"
                sizes="400px"
              />
            </div>
            <div className="relative p-8 flex flex-col justify-between h-full">
              <div>
                <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 mb-4">
                  Professional Suite
                </span>
                <h1 className="text-2xl font-extrabold text-zinc-900 leading-snug">
                  Streamlining Your Artisan Bakery Operations
                </h1>
                <p className="mt-3 text-sm text-zinc-500 leading-relaxed">
                  A unified platform for managing products, customers, and staff performance.
                </p>
                <p className="mt-2 text-xs text-zinc-400">Welcome to the Professional Suite.</p>
              </div>
              <div className="mt-6 flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs text-zinc-400">System Online</span>
              </div>
            </div>
          </div>

          {/* Middle — today's special with food image */}
          <div className="lg:col-span-1 rounded-2xl shadow-sm text-white flex flex-col justify-end min-h-[240px] relative overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80"
              alt="Today's special bakery items"
              fill
              className="object-cover"
              sizes="400px"
            />
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-amber-950/90 via-amber-900/40 to-transparent" />
            <div className="relative p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-1">Today Special</p>
              <h2 className="text-xl font-bold italic text-white mb-3">Fresh From the Oven</h2>
              <div className="inline-block rounded-xl bg-white/15 backdrop-blur px-4 py-2">
                <p className="text-sm font-bold text-white">Daily Artisan Selection</p>
              </div>
            </div>
          </div>

          {/* Right — quick actions */}
          <div className="lg:col-span-1 flex flex-col gap-4 justify-start self-start">
            <QuickAction
              href="/auth"
              icon="📦"
              title="Manage Products"
              desc="Update inventory, add new items, and edit pricing"
            />
            <QuickAction
              href="/auth"
              icon="📋"
              title="View Orders"
              desc="Process customer purchases and track delivery status"
              dark
            />
            <QuickAction
              href="/auth"
              icon="🔑"
              title="Staff Portal"
              desc="Access staff schedules, performance metrics, and tools"
              dark
            />
          </div>
        </div>
      </div>
    </section>
  );
}
