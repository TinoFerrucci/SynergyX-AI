import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { Users, FolderKanban, Home, Sun, Moon } from "lucide-react";
import { fetchProfiles, type UserProfile } from "@/lib/api";
import { useTheme } from "@/lib/theme";

const NAV = [
  { to: "/", label: "Overview", icon: Home },
  { to: "/talent", label: "Talent Pool", icon: Users },
  { to: "/projects", label: "Team Builder", icon: FolderKanban },
];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const location = useLocation();
  const { theme, toggle } = useTheme();

  useEffect(() => {
    fetchProfiles().then(setProfiles).catch(() => {});
  }, []);

  const isReady = profiles.length > 0;
  const themeAction = theme === "light" ? "Dark mode" : "Light mode";
  const themeActionTitle = `Switch to ${themeAction.toLowerCase()}`;

  return (
    <div className="flex min-h-dvh bg-bg">
      <aside
        className={`flex flex-col border-r border-border bg-surface transition-[width] duration-200 ${
          collapsed ? "w-[64px]" : "w-[232px]"
        }`}
      >
        <div className={`flex h-16 items-center border-b border-border ${collapsed ? "justify-center px-2" : "px-5"}`}>
          <img
            src={collapsed ? "/logo.png" : theme === "dark" ? "/imagotipo-dark.png" : "/imagotipo.png"}
            alt="SynergyX"
            className={`object-contain ${collapsed ? "h-8 w-8" : "h-8 max-w-full"}`}
          />
        </div>

        <nav className="flex-1 space-y-1 px-2 py-3" aria-label="Primary">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
            return (
              <NavLink
                key={to}
                to={to}
                title={label}
                aria-current={active ? "page" : undefined}
                className={`flex h-9 items-center gap-2.5 rounded-lg text-sm transition-colors ${FOCUS_RING} ${
                  collapsed ? "justify-center" : "px-2.5"
                } ${
                  active
                    ? "bg-accent-subtle font-medium text-accent-text"
                    : "text-text-secondary hover:bg-bg-subtle hover:text-text"
                }`}
              >
                <Icon size={16} className="shrink-0" />
                {!collapsed && (
                  <>
                    <span className="truncate">{label}</span>
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="mx-3 mb-3 rounded-lg border border-border bg-bg-subtle px-3.5 py-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-text-tertiary">Talent pool</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-lg font-semibold tabular-nums text-text">{profiles.length}</span>
              <span className="text-[11px] text-text-tertiary">profiles</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${isReady ? "bg-green" : "bg-border-strong"}`}
                aria-hidden="true"
              />
              <span className="text-[11px] text-text-secondary">{isReady ? "Ready" : "Empty"}</span>
            </div>
          </div>
        )}

        <div className="space-y-1 border-t border-border p-2">
          <button
            type="button"
            onClick={toggle}
            title={themeActionTitle}
            aria-label={themeActionTitle}
            className={`flex h-9 w-full items-center gap-2.5 rounded-lg text-sm text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text ${FOCUS_RING} ${
              collapsed ? "justify-center" : "px-2.5"
            }`}
          >
            {theme === "light" ? <Moon size={15} className="shrink-0" /> : <Sun size={15} className="shrink-0" />}
            {!collapsed && <span>{themeAction}</span>}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className={`flex h-9 w-full items-center gap-2.5 rounded-lg text-sm text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text ${FOCUS_RING} ${
              collapsed ? "justify-center" : "px-2.5"
            }`}
          >
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="shrink-0" aria-hidden="true">
              <path d="M3 3.5h9M3 7.5h9M3 11.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      <main className="min-h-dvh flex-1 overflow-y-auto bg-bg">
        <div className="mx-auto max-w-[1120px] px-6 py-10 sm:px-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
