/** Admin navigation. */
export type NavIcon = "dashboard" | "car" | "plus" | "article" | "inbox" | "tools" | "settings" | "ship" | "calendar" | "chart" | "gauge" | "tag" | "sparkle" | "chat";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
  /** Shown in the phone's bottom tab bar (the rest are under "More") */
  primary?: boolean;
};

export type NavGroup = { title?: string; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true, primary: true },
      { href: "/admin/vehicles", label: "Vehicles", icon: "car", primary: true },
      { href: "/admin/inbox", label: "Inbox", icon: "inbox", primary: true },
      { href: "/admin/test-drives", label: "Test drives", icon: "calendar" },
      { href: "/admin/assistant", label: "Assistant", icon: "chat" },
      { href: "/admin/articles", label: "Articles", icon: "article" },
      { href: "/admin/service-books", label: "Service books", icon: "calendar" },
      { href: "/admin/customers", label: "Happy customers", icon: "sparkle" },
      { href: "/admin/reel-music", label: "Reel music", icon: "sparkle" },
      { href: "/admin/themes", label: "Seasonal themes", icon: "sparkle" },
    ],
  },
  {
    title: "Tools",
    items: [
      { href: "/admin/tools/models", label: "Models & grades", icon: "tools" },
      { href: "/admin/tools/shipping", label: "Shipping schedule", icon: "ship" },
      { href: "/admin/tools/production", label: "Production ranges", icon: "calendar" },
      { href: "/admin/tools/tax", label: "Tax rates", icon: "tag" },
      { href: "/admin/tools/fuel-prices", label: "Fuel prices", icon: "gauge" },
      { href: "/admin/tools/car-finder", label: "Car finder quiz", icon: "chart" },
      { href: "/admin/tools/ownership-costs", label: "Ownership cost rates", icon: "tag" },
      { href: "/admin/tools/auction-codes", label: "Auction sheet codes", icon: "article" },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
