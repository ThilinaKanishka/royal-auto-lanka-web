/** Admin navigation. Later phases add more sections here. */
export type NavItem = { href: string; label: string; icon: "dashboard" | "car" | "plus"; exact?: boolean; mobileOnly?: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/vehicles", label: "Vehicles", icon: "car" },
  { href: "/admin/vehicles/new", label: "Add vehicle", icon: "plus", exact: true },
];
