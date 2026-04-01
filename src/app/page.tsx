import { LandingNav } from "@/components/landing/LandingNav";
import { HeroSection } from "@/components/landing/HeroSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { CtaSection } from "@/components/landing/CtaSection";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <LandingNav />
      <HeroSection />
      <FeaturesSection />
      <CtaSection />

      {/* Footer */}
      <footer className="border-t border-amber-100 bg-white py-6 px-6 text-center">
        <p className="text-xs text-zinc-400">
          © {new Date().getFullYear()} Bakery Management Suite · Built with ❤️ for artisan bakers
        </p>
      </footer>
    </div>
  );
}
