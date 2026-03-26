export type NavSection = {
  title: string;
  items: { href: string; label: string }[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Main",
    items: [
      { href: "/", label: "Home" },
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
    ],
  },
  {
    title: "Management",
    items: [
      { href: "/customers", label: "Customers" },
      { href: "/reports", label: "Reports" },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/settings", label: "Settings" },
      { href: "/auth", label: "Auth" },
    ],
  },
];
