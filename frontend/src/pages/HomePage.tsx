import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Upload, FolderKanban, ArrowRight } from "lucide-react";
import { fetchProfiles, type UserProfile } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const AVATAR_TONES = [
  "bg-brand-navy/10 text-brand-navy dark:bg-white/10 dark:text-[#CBD9E6]",
  "bg-accent-subtle text-accent-text",
  "bg-bg-muted text-text-secondary",
];

function getTone(name: string) {
  const idx = name.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR_TONES.length;
  return AVATAR_TONES[idx];
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

const STEPS = [
  {
    label: "Upload CVs",
    desc: "Add resumes as PDF or TXT. Each one is parsed into roles, skills, and seniority.",
  },
  {
    label: "Describe the project",
    desc: "Set the goal, stack, timeline, and the team size you need.",
  },
  {
    label: "Compare teams",
    desc: "Review three configurations with cost tiers, synergy notes, and skill gaps.",
  },
];

function cellBorder(index: number) {
  return [
    index >= 2 ? "border-t border-border md:border-t-0" : "",
    index % 2 === 1 ? "border-l border-border" : "",
    index > 0 ? "md:border-l md:border-border" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function ProfileSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-center gap-2.5">
        <div className="skeleton-pulse h-9 w-9 rounded-lg bg-bg-muted" />
        <div className="flex-1 space-y-1.5">
          <div className="skeleton-pulse h-2.5 w-2/3 rounded bg-bg-muted" />
          <div className="skeleton-pulse h-2 w-1/3 rounded bg-bg-muted" />
        </div>
      </div>
      <div className="mt-3 flex gap-1.5">
        <div className="skeleton-pulse h-4 w-12 rounded bg-bg-muted" />
        <div className="skeleton-pulse h-4 w-10 rounded bg-bg-muted" />
        <div className="skeleton-pulse h-4 w-14 rounded bg-bg-muted" />
      </div>
    </div>
  );
}

export function HomePage() {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfiles()
      .then(setProfiles)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const skillsCount = profiles.reduce((sum, profile) => sum + profile.core_technologies.length, 0);
  const rolesCount = new Set(profiles.flatMap((profile) => profile.possible_roles)).size;
  const isReady = profiles.length > 0;

  const metrics = [
    { label: "Profiles", value: profiles.length },
    { label: "Skills", value: skillsCount },
    { label: "Roles", value: rolesCount },
  ];

  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-text sm:text-[34px]">
          Assemble balanced teams from your talent pool.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-secondary">
          SynergyX reads your CVs, maps each person's skills and roles, and proposes team configurations
          with cost and synergy notes.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link to="/talent">
            <Button size="lg">
              <Upload size={16} />
              Upload CVs
            </Button>
          </Link>
          <Link to="/projects">
            <Button variant="secondary" size="lg">
              <FolderKanban size={16} />
              Open Team Builder
            </Button>
          </Link>
        </div>
      </header>

      <div className="mt-10 grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-surface md:grid-cols-4">
        {metrics.map((metric, index) => (
          <div key={metric.label} className={`px-5 py-5 ${cellBorder(index)}`}>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-tertiary">{metric.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-text">{metric.value}</p>
          </div>
        ))}
        <div className={`px-5 py-5 ${cellBorder(metrics.length)}`}>
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-tertiary">Pool status</p>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${isReady ? "bg-green" : "bg-border-strong"}`}
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-text">{isReady ? "Ready" : "Empty"}</span>
          </div>
        </div>
      </div>

      <section className="mt-12 border-t border-border pt-8">
        <h2 className="text-sm font-semibold text-text">How it works</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.label} className="flex gap-4">
              <span className="font-mono text-xs tabular-nums text-accent">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-sm font-medium text-text">{step.label}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {(loading || profiles.length > 0) && (
        <section className="mt-12">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-text">Recent profiles</h2>
            <Link
              to="/talent"
              className="inline-flex items-center gap-1 rounded text-xs font-medium text-accent-text transition-colors hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              View all <ArrowRight size={12} />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, index) => <ProfileSkeleton key={index} />)
              : profiles.slice(0, 4).map((profile, index) => (
                  <div key={profile.id} className="animate-fade-in" style={{ animationDelay: `${index * 60}ms` }}>
                    <Card hover padding={false} className="h-full">
                      <div className="p-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold ${getTone(profile.full_name)}`}
                          >
                            {getInitials(profile.full_name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-text">{profile.full_name}</p>
                            <p className="truncate text-[10px] text-text-tertiary">
                              {profile.possible_roles[0] || "Unassigned"}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {profile.core_technologies.slice(0, 3).map((tech) => (
                            <Badge key={tech}>{tech}</Badge>
                          ))}
                        </div>
                      </div>
                    </Card>
                  </div>
                ))}
          </div>
        </section>
      )}
    </div>
  );
}
