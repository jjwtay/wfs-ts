/** The site's navigation bar and sidebar. */
import type { DefaultTheme } from "vitepress";

import { API_PACKAGES, PACKAGE_PAGES } from "../scripts/api.ts";

const guideItems: DefaultTheme.SidebarItem[] = [
  { text: "Introduction", link: "/guide/introduction" },
  { text: "Getting started", link: "/guide/getting-started" },
  { text: "Filters", link: "/guide/filters" },
  { text: "What servers do", link: "/guide/servers" },
  { text: "Contributing", link: "/guide/contributing" },
];

const packageItems = PACKAGE_PAGES.map((name) => ({ text: name, link: `/packages/${name}` }));

const apiItems = API_PACKAGES.map(({ name, slug }) => ({ text: name, link: `/api/${slug}` }));

export const nav: DefaultTheme.NavItem[] = [
  { text: "Guide", link: "/guide/introduction", activeMatch: "/guide/" },
  { text: "Packages", items: packageItems, activeMatch: "/packages/" },
  { text: "API", link: "/api/", activeMatch: "/api/" },
];

export const sidebar: DefaultTheme.Sidebar = [
  { text: "Guide", items: guideItems },
  { text: "Packages", items: packageItems },
  {
    text: "API reference",
    collapsed: true,
    items: [{ text: "Overview", link: "/api/" }, ...apiItems],
  },
];
