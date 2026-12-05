/** Admin navigation. */
export type NavIcon = "dashboard" | "car" | "plus" | "article" | "inbox" | "tools" | "settings" | "ship" | "calendar" | "chart" | "gauge" | "tag";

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
      { href: "/admin/articles", label: "Articles", icon: "article", primary: true },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
