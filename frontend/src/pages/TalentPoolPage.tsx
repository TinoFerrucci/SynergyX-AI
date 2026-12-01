import { useCallback, useState, useEffect, useRef } from "react";
import {
  FileText,
  Trash2,
  Loader2,
  Upload,
  Search,
  Pencil,
  ChevronDown,
  ChevronUp,
  Plus,
  X,
} from "lucide-react";
import {
  uploadCV,
  fetchProfiles,
  deleteProfile,
  updateProfile,
  type UserProfile,
} from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

type BadgeTone = "default" | "accent" | "green" | "amber" | "red";

const seniorityMap: Record<string, { variant: BadgeTone; label: string }> = {
  junior: { variant: "default", label: "Junior" },
  "mid-level": { variant: "default", label: "Mid-Level" },
  mid: { variant: "default", label: "Mid-Level" },
  senior: { variant: "accent", label: "Senior" },
  lead: { variant: "accent", label: "Lead" },
  principal: { variant: "amber", label: "Principal" },
  staff: { variant: "amber", label: "Staff" },
};

function getSeniority(level: string) {
  return seniorityMap[level.toLowerCase().trim()] ?? { variant: "default" as const, label: level };
}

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

const FIELD_FOCUS =
  "focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15";

type SortKey = "name" | "seniority" | "roles" | "tech";

function ProfileSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
      <div className="flex items-start gap-3">
        <div className="skeleton-pulse h-10 w-10 rounded-lg bg-bg-muted" />
        <div className="flex-1 space-y-2">
          <div className="skeleton-pulse h-3 w-1/2 rounded bg-bg-muted" />
          <div className="skeleton-pulse h-4 w-20 rounded bg-bg-muted" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="skeleton-pulse h-2.5 w-16 rounded bg-bg-muted" />
        <div className="flex gap-1.5">
          <div className="skeleton-pulse h-5 w-20 rounded-md bg-bg-muted" />
          <div className="skeleton-pulse h-5 w-24 rounded-md bg-bg-muted" />
        </div>
        <div className="skeleton-pulse h-2.5 w-20 rounded bg-bg-muted" />
        <div className="flex gap-1.5">
          <div className="skeleton-pulse h-5 w-14 rounded-md bg-bg-muted" />
          <div className="skeleton-pulse h-5 w-16 rounded-md bg-bg-muted" />
          <div className="skeleton-pulse h-5 w-12 rounded-md bg-bg-muted" />
        </div>
      </div>
    </div>
  );
}

function ProfileCard({
  profile,
  onRemove,
  onEdit,
  index,
}: {
  profile: UserProfile;
  onRemove: () => void;
  onEdit: () => void;
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const sen = getSeniority(profile.seniority_level);

  return (
    <div className="animate-fade-in" style={{ animationDelay: `${index * 40}ms` }}>
      <Card hover padding={false} className="group">
        <div className="p-5">
          <div className="mb-3 flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${getTone(profile.full_name)}`}
            >
              {getInitials(profile.full_name)}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold text-text">{profile.full_name}</h3>
              <div className="mt-1 flex items-center gap-1.5">
                <Badge variant={sen.variant} dot>
                  {sen.label}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit ${profile.full_name}`}
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-bg-subtle hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer"
              >
                <Pencil size={13} />
              </button>
              <button
                type="button"
                onClick={onRemove}
                aria-label={`Delete ${profile.full_name}`}
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-red-subtle hover:text-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-text-tertiary">Roles</p>
              <div className="flex flex-wrap gap-1">
                {profile.possible_roles.map((role) => (
                  <Badge key={role}>{role}</Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-text-tertiary">
                Technologies
              </p>
              <div className="flex flex-wrap gap-1">
                {(expanded ? profile.core_technologies : profile.core_technologies.slice(0, 6)).map((tech) => (
                  <Badge key={tech}>{tech}</Badge>
                ))}
                {!expanded && profile.core_technologies.length > 6 && (
                  <Badge>+{profile.core_technologies.length - 6}</Badge>
                )}
              </div>
            </div>
            {expanded && (
              <div>
                <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-text-tertiary">
                  Knowledge
                </p>
                <div className="flex flex-wrap gap-1">
                  {profile.knowledge_areas.map((area) => (
                    <Badge key={area}>{area}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {(profile.core_technologies.length > 6 || profile.knowledge_areas.length > 4) && (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="mt-3 flex items-center gap-1 rounded text-xs text-text-tertiary transition-colors hover:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer"
            >
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              {expanded ? "Less" : "More"}
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}

function EditProfileModal({
  profile,
  open,
  onClose,
  onSaved,
}: {
  profile: UserProfile;
  open: boolean;
  onClose: () => void;
  onSaved: (profile: UserProfile) => void;
}) {
  const [name, setName] = useState("");
  const [seniority, setSeniority] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [techs, setTechs] = useState<string[]>([]);
  const [knowledge, setKnowledge] = useState<string[]>([]);
  const [newRole, setNewRole] = useState("");
  const [newTech, setNewTech] = useState("");
  const [newKnowledge, setNewKnowledge] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (open && profile) {
      setName(profile.full_name);
      setSeniority(profile.seniority_level);
      setRoles([...profile.possible_roles]);
      setTechs([...profile.core_technologies]);
      setKnowledge([...profile.knowledge_areas]);
      setSaveError(null);
    }
  }, [open, profile]);

  const addRole = () => {
    if (newRole.trim() && !roles.includes(newRole.trim())) {
      setRoles([...roles, newRole.trim()]);
      setNewRole("");
    }
  };
  const addTech = () => {
    if (newTech.trim() && !techs.includes(newTech.trim())) {
      setTechs([...techs, newTech.trim()]);
      setNewTech("");
    }
  };
  const addKnowledge = () => {
    if (newKnowledge.trim() && !knowledge.includes(newKnowledge.trim())) {
      setKnowledge([...knowledge, newKnowledge.trim()]);
      setNewKnowledge("");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateProfile(profile.id, {
        full_name: name,
        seniority_level: seniority,
        possible_roles: roles,
        core_technologies: techs,
        knowledge_areas: knowledge,
      });
      onSaved(updated);
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Profile" width="max-w-xl">
      <div className="space-y-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text">Name</label>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={`w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-text transition-colors ${FIELD_FOCUS}`}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-text">Seniority</label>
          <select
            value={seniority}
            onChange={(event) => setSeniority(event.target.value)}
            className={`w-full cursor-pointer rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-text transition-colors ${FIELD_FOCUS}`}
          >
            {["Junior", "Mid-Level", "Senior", "Lead", "Principal", "Staff"].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <TagEditor label="Roles" items={roles} setItems={setRoles} newItem={newRole} setNewItem={setNewRole} onAdd={addRole} />
        <TagEditor label="Technologies" items={techs} setItems={setTechs} newItem={newTech} setNewItem={setNewTech} onAdd={addTech} />
        <TagEditor
          label="Knowledge Areas"
          items={knowledge}
          setItems={setKnowledge}
          newItem={newKnowledge}
          setNewItem={setNewKnowledge}
          onAdd={addKnowledge}
        />

        {saveError && (
          <div className="rounded-lg border border-red/25 bg-red-subtle px-3 py-2 text-xs text-red">{saveError}</div>
        )}

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Save changes
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function TagEditor({
  label,
  items,
  setItems,
  newItem,
  setNewItem,
  onAdd,
}: {
  label: string;
  items: string[];
  setItems: (value: string[]) => void;
  newItem: string;
  setNewItem: (value: string) => void;
  onAdd: () => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-text">{label}</label>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-bg-subtle px-2 py-1 text-xs text-text"
          >
            {item}
            <button
              type="button"
              onClick={() => setItems(items.filter((current) => current !== item))}
              aria-label={`Remove ${item}`}
              className="text-text-tertiary transition-colors hover:text-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer"
            >
              <X size={10} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input
          value={newItem}
          onChange={(event) => setNewItem(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onAdd();
            }
          }}
          placeholder={`Add ${label.toLowerCase().replace(" areas", "")}...`}
          className={`flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-text placeholder:text-text-tertiary transition-colors ${FIELD_FOCUS}`}
        />
        <Button variant="secondary" size="sm" onClick={onAdd}>
          <Plus size={12} />
          Add
        </Button>
      </div>
    </div>
  );
}

export function TalentPoolPage() {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("name");
  const [editProfile, setEditProfile] = useState<UserProfile | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    fetchProfiles()
      .then((data) => {
        setProfiles(data);
        setLoaded(true);
      })
      .catch(() => {
        setError("Could not load profiles. Make sure the backend is running.");
      });
  }, []);

  useEffect(() => {
    if (!loaded) load();
  }, [loaded, load]);

  const handleUpload = async (files: FileList | File[]) => {
    setUploading(true);
    setError(null);
    const list = Array.from(files);
    for (const file of list) {
      try {
        const profile = await uploadCV(file);
        setProfiles((prev) => [...prev, profile]);
        setLoaded(true);
        setUploadMsg(`${profile.full_name} added`);
        setTimeout(() => setUploadMsg(null), 3000);
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : "Upload failed");
      }
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer.files.length) handleUpload(event.dataTransfer.files);
  };

  const handleRemove = async (id: string) => {
    await deleteProfile(id);
    setProfiles((prev) => prev.filter((profile) => profile.id !== id));
  };

  const filtered = profiles
    .filter((profile) => {
      if (!search) return true;
      const query = search.toLowerCase();
      return (
        profile.full_name.toLowerCase().includes(query) ||
        profile.possible_roles.some((role) => role.toLowerCase().includes(query)) ||
        profile.core_technologies.some((tech) => tech.toLowerCase().includes(query)) ||
        profile.knowledge_areas.some((area) => area.toLowerCase().includes(query)) ||
        profile.seniority_level.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.full_name.localeCompare(b.full_name);
      if (sortBy === "seniority") return a.seniority_level.localeCompare(b.seniority_level);
      if (sortBy === "roles") return b.possible_roles.length - a.possible_roles.length;
      return b.core_technologies.length - a.core_technologies.length;
    });

  const techCount = profiles.reduce((sum, profile) => sum + profile.core_technologies.length, 0);
  const roleCount = new Set(profiles.flatMap((profile) => profile.possible_roles)).size;

  const headerMetrics = [
    { label: "Profiles", value: profiles.length },
    { label: "Skills", value: techCount },
    { label: "Roles", value: roleCount },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-text">Talent Pool</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Upload CVs and manage the people available for team assembly.
          </p>
        </div>
        {loaded && (
          <div className="flex items-center gap-5">
            {headerMetrics.map((metric, index) => (
              <div key={metric.label} className="flex items-center gap-5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-lg font-semibold tabular-nums text-text">{metric.value}</span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-text-tertiary">
                    {metric.label}
                  </span>
                </div>
                {index < headerMetrics.length - 1 && (
                  <span className="h-6 w-px bg-border" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        )}
      </header>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`rounded-xl border border-dashed transition-colors duration-150 ${
          dragOver ? "border-accent bg-accent-subtle/40" : "border-border-strong bg-surface hover:border-accent/60"
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          id="cv-upload"
          accept=".pdf,.txt"
          multiple
          className="hidden"
          onChange={(event) => event.target.files && handleUpload(event.target.files)}
        />
        {uploading ? (
          <div className="flex items-center justify-center gap-3 py-10">
            <Loader2 className="animate-spin text-accent" size={18} />
            <div>
              <p className="text-sm font-medium text-text">Parsing CV...</p>
              <p className="text-xs text-text-tertiary">Extracting skills, roles, and seniority</p>
            </div>
          </div>
        ) : (
          <label htmlFor="cv-upload" className="flex cursor-pointer items-center gap-4 px-6 py-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-bg-subtle">
              <Upload size={17} className="text-text-secondary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-text">
                Upload CVs <span className="font-normal text-text-secondary">or drag and drop</span>
              </p>
              <p className="mt-0.5 text-xs text-text-tertiary">PDF or TXT. Parsed into a profile automatically.</p>
            </div>
            <div className="hidden items-center gap-1.5 sm:flex">
              {["PDF", "TXT"].map((format) => (
                <span
                  key={format}
                  className="rounded-md border border-border bg-bg-subtle px-2 py-1 font-mono text-[10px] text-text-tertiary"
                >
                  {format}
                </span>
              ))}
            </div>
          </label>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red/20 bg-red-subtle px-3 py-2 text-sm text-red">{error}</div>
      )}
      {uploadMsg && (
        <div className="rounded-lg border border-green/20 bg-green-subtle px-3 py-2 text-sm text-green">{uploadMsg}</div>
      )}

      {profiles.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
            <input
              type="text"
              placeholder="Search by name, role, technology..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-9 text-sm text-text placeholder:text-text-tertiary transition-colors ${FIELD_FOCUS}`}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-bg-subtle hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as SortKey)}
            aria-label="Sort profiles"
            className={`cursor-pointer rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-secondary transition-colors ${FIELD_FOCUS}`}
          >
            <option value="name">Name</option>
            <option value="seniority">Seniority</option>
            <option value="roles">Most roles</option>
            <option value="tech">Most tech</option>
          </select>
        </div>
      )}

      {!loaded && !error && profiles.length === 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <ProfileSkeleton key={index} />
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <div>
          <p className="mb-3 text-xs tabular-nums text-text-tertiary">
            {filtered.length} of {profiles.length} profiles
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((profile, index) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                onRemove={() => handleRemove(profile.id)}
                onEdit={() => setEditProfile(profile)}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {loaded && profiles.length === 0 && (
        <div className="py-16 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-bg-subtle">
            <FileText size={24} className="text-text-tertiary" />
          </div>
          <p className="text-sm font-medium text-text-secondary">No profiles yet</p>
          <p className="mt-0.5 text-xs text-text-tertiary">Upload a CV to get started</p>
        </div>
      )}

      {loaded && profiles.length > 0 && filtered.length === 0 && search && (
        <div className="py-12 text-center text-sm text-text-tertiary">No profiles matching "{search}"</div>
      )}

      {editProfile && (
        <EditProfileModal
          profile={editProfile}
          open={!!editProfile}
          onClose={() => setEditProfile(null)}
          onSaved={(updated) => {
            setProfiles((prev) => prev.map((profile) => (profile.id === updated.id ? updated : profile)));
            setEditProfile(null);
          }}
        />
      )}
    </div>
  );
}
