export type NavSection = {
  title: string;
  items: { href: string; label: string }[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Main",
    items: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/posbills", label: "🧾 POS / Bills" },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/orders", label: "Orders" },
      { href: "/products", label: "Products" },
      { href: "/inventory", label: "Inventory" },
      { href: "/chefs", label: "Chefs" },
      { href: "/kitchen", label: "🍳 Kitchen Display" },
    ],
  },
  {
    title: "Management",
    items: [
      { href: "/customers", label: "Customers" },
      { href: "/loyalty", label: "🏅 Loyalty & Tiers" },
      { href: "/tier-builder", label: "⚙️ Tier Engine" },
      { href: "/promotions", label: "🏷️ Promotions" },
      { href: "/shifts", label: "🗓️ Shifts & Tasks" },
      { href: "/reports", label: "Reports" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/settings", label: "Settings" },
    ],
  },
];
