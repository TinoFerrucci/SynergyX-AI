import { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";
import {
  generateTeamOptions,
  fetchProfiles,
  type TeamGenerationResponse,
  type UserProfile,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const FOCUS_OPTIONS = [
  { value: "balanced", label: "Balanced", desc: "Well-rounded team for most projects" },
  { value: "speed", label: "Speed", desc: "Fast execution, generalists over specialists" },
  { value: "quality", label: "Quality", desc: "Senior-heavy, specialists, proven track records" },
  { value: "innovation", label: "Innovation", desc: "Diverse backgrounds, creative thinkers" },
  { value: "cost-effective", label: "Cost-Effective", desc: "Lean team with high-impact individuals" },
];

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

function TeamOptionCard({
  option,
  profiles,
  index,
}: {
  option: TeamGenerationResponse["options"][0];
  profiles: UserProfile[];
  index: number;
}) {
  const getProfile = (id: string) => profiles.find((profile) => profile.id === id);

  return (
    <div className="animate-fade-in h-full" style={{ animationDelay: `${index * 80}ms` }}>
      <Card padding={false} className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-xs tabular-nums text-accent">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-text">{option.option_name}</h3>
              <p className="mt-0.5 text-[11px] tabular-nums text-text-tertiary">
                {option.selected_members.length} members
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge>{option.cost_tier}</Badge>
            <span className="font-mono text-[10px] tabular-nums text-text-tertiary">{option.estimated_cost_index}</span>
          </div>
        </div>

        <ul className="flex-1 space-y-0.5 px-3 py-3">
          {option.selected_members.map((member) => {
            const profile = getProfile(member.user_id);
            const name = profile?.full_name || member.user_id;
            return (
              <li
                key={member.user_id}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-bg-subtle"
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold ${getTone(name)}`}
                >
                  {getInitials(name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-text">{name}</p>
                  <p className="truncate text-[10px] text-text-tertiary">{member.assigned_role}</p>
                </div>
                {profile && (
                  <span className="shrink-0 text-[10px] text-text-tertiary">{profile.seniority_level}</span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="space-y-3 border-t border-border px-5 py-4">
          <div className="border-l-2 border-accent pl-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent-text">Synergy</p>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">{option.synergy_explanation}</p>
          </div>
          <div className="border-l-2 border-amber pl-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber">Skill gap</p>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">{option.skill_gap}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

function TeamOptionSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="skeleton-pulse h-3 w-28 rounded bg-bg-muted" />
          <div className="skeleton-pulse h-2.5 w-20 rounded bg-bg-muted" />
        </div>
        <div className="skeleton-pulse h-5 w-16 rounded-md bg-bg-muted" />
      </div>
      <div className="mt-5 space-y-2.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-2.5">
            <div className="skeleton-pulse h-7 w-7 rounded-md bg-bg-muted" />
            <div className="flex-1 space-y-1.5">
              <div className="skeleton-pulse h-2.5 w-1/2 rounded bg-bg-muted" />
              <div className="skeleton-pulse h-2 w-1/3 rounded bg-bg-muted" />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 space-y-2">
        <div className="skeleton-pulse h-14 rounded-lg bg-bg-muted" />
        <div className="skeleton-pulse h-14 rounded-lg bg-bg-muted" />
      </div>
    </div>
  );
}

export function ProjectPage() {
  const [description, setDescription] = useState("");
  const [teamSize, setTeamSize] = useState(4);
  const [focus, setFocus] = useState("balanced");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TeamGenerationResponse | null>(null);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [profileCount, setProfileCount] = useState<number | null>(null);

  useEffect(() => {
    fetchProfiles()
      .then((data) => {
        setProfiles(data);
        setProfileCount(data.length);
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async () => {
    if (!description.trim()) {
      setError("Please enter a project description");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const all = await fetchProfiles();
      setProfiles(all);
      setProfileCount(all.length);
      const data = await generateTeamOptions(description, teamSize, focus);
      setResult(data);
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const notEnoughProfiles = profileCount !== null && profileCount < teamSize;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-text">Team Builder</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Describe the project and get three team configurations with cost and synergy notes.
        </p>
      </header>

      <Card className="p-6">
        <div className="space-y-5">
          <Textarea
            id="desc"
            label="Project description"
            hint="Include goals, technologies, timeline, and specific needs."
            placeholder="E.g., Build a fintech platform with a React frontend, Python microservices backend, ML-powered fraud detection, and a mobile companion app. Launch in 4 months."
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />

          <div>
            <p className="mb-2 text-sm font-medium text-text">Team focus</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {FOCUS_OPTIONS.map((option) => {
                const active = focus === option.value;
                return (
                  <button
                    type="button"
                    key={option.value}
                    onClick={() => setFocus(option.value)}
                    aria-pressed={active}
                    className={`rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer ${
                      active
                        ? "border-accent bg-accent-subtle/50"
                        : "border-border bg-surface hover:border-border-strong"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${active ? "bg-accent" : "bg-border-strong/60"}`}
                        aria-hidden="true"
                      />
                      <span className={`text-xs font-semibold ${active ? "text-accent-text" : "text-text"}`}>
                        {option.label}
                      </span>
                    </span>
                    <span className="mt-1 block text-[10px] leading-snug text-text-tertiary">{option.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 border-t border-border pt-5">
            <Input
              id="size"
              label="Team size"
              type="number"
              min={2}
              max={15}
              value={teamSize}
              onChange={(event) => setTeamSize(parseInt(event.target.value) || 4)}
              className="w-28 tabular-nums"
            />
            <div className="flex-1" />
            {profileCount !== null && (
              <div className="pb-1">
                <Badge variant={profileCount >= teamSize ? "green" : "amber"} dot className="tabular-nums">
                  {profileCount} profiles available
                </Badge>
              </div>
            )}
            <Button
              size="lg"
              onClick={handleGenerate}
              loading={loading}
              disabled={!description.trim() || loading || notEnoughProfiles}
            >
              <Sparkles size={16} />
              Generate teams
            </Button>
          </div>
        </div>
      </Card>

      {error && (
        <div className="rounded-lg border border-red/20 bg-red-subtle px-3 py-2 text-sm text-red">{error}</div>
      )}

      {loading && (
        <div className="space-y-3">
          <span className="sr-only" role="status">
            Generating team options
          </span>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <TeamOptionSkeleton key={index} />
            ))}
          </div>
        </div>
      )}

      {result && !loading && (
        <div className="animate-fade-in space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-text">Team options</h2>
              <p className="mt-0.5 text-xs tabular-nums text-text-tertiary">
                {result.options.length} configurations for a team of {result.team_size} · Focus: {result.focus}
              </p>
            </div>
            <Badge variant="accent" className="tabular-nums">
              {result.team_size} members
            </Badge>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {result.options.map((option, index) => (
              <TeamOptionCard key={index} option={option} profiles={profiles} index={index} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
