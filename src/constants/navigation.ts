import type { ComponentType, SVGProps } from "react";
import {
  DashboardIcon, PosIcon, OrdersIcon, ProductsIcon, InventoryIcon,
  ChefsIcon, KitchenIcon, CustomersIcon, LoyaltyIcon, TierEngineIcon,
  PromotionsIcon, ShiftsIcon, ReportsIcon, SettingsIcon,
} from "@/components/icons/NavIcons";

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;

export type NavItem = {
  href: string;
  label: string;
  Icon: IconComponent;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Main",
    items: [
      { href: "/dashboard", label: "Dashboard", Icon: DashboardIcon },
      { href: "/posbills",  label: "POS / Bills", Icon: PosIcon },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/orders",    label: "Orders",          Icon: OrdersIcon },
      { href: "/products",  label: "Products",         Icon: ProductsIcon },
      { href: "/inventory", label: "Inventory",        Icon: InventoryIcon },
      { href: "/chefs",     label: "Chefs",            Icon: ChefsIcon },
      { href: "/kitchen",   label: "Kitchen Display",  Icon: KitchenIcon },
    ],
  },
  {
    title: "Management",
    items: [
      { href: "/customers",    label: "Customers",      Icon: CustomersIcon },
      { href: "/loyalty",      label: "Loyalty & Tiers",Icon: LoyaltyIcon },
      { href: "/tier-builder", label: "Tier Engine",    Icon: TierEngineIcon },
      { href: "/promotions",   label: "Promotions",     Icon: PromotionsIcon },
      { href: "/shifts",       label: "Shifts & Tasks", Icon: ShiftsIcon },
      { href: "/reports",      label: "Reports",        Icon: ReportsIcon },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/settings", label: "Settings", Icon: SettingsIcon },
    ],
  },
];
