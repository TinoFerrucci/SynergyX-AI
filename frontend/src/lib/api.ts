// API client for the SynergyX-AI FastAPI backend.
// Types mirror backend/app/schemas.py. Endpoints are mounted under /api.

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export interface UserProfile {
  id: string;
  full_name: string;
  possible_roles: string[];
  core_technologies: string[];
  knowledge_areas: string[];
  seniority_level: string;
  raw_cv_text: string;
  created_at: string;
}

export interface UserProfileUpdate {
  full_name?: string;
  possible_roles?: string[];
  core_technologies?: string[];
  knowledge_areas?: string[];
  seniority_level?: string;
}

export interface Project {
  id: string;
  description: string;
  desired_team_size: number;
  created_at: string;
}

export interface ProjectCreate {
  description: string;
  desired_team_size?: number;
}

export interface TeamMemberAssignment {
  user_id: string;
  assigned_role: string;
}

export interface TeamOption {
  option_name: string;
  selected_members: TeamMemberAssignment[];
  synergy_explanation: string;
  skill_gap: string;
  cost_tier: string;
  estimated_cost_index: string;
}

export interface TeamGenerationResponse {
  project_description: string;
  team_size: number;
  focus: string;
  options: TeamOption[];
}

interface FastApiValidationError {
  loc?: (string | number)[];
  msg?: string;
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    const { detail } = body;
    if (typeof detail === "string" && detail) return detail;
    if (Array.isArray(detail)) {
      const messages = (detail as FastApiValidationError[])
        .map((item) => item.msg)
        .filter((msg): msg is string => Boolean(msg));
      if (messages.length > 0) return messages.join("; ");
    }
  } catch {
    // Response body was not JSON; fall through to the generic message.
  }
  return `Request failed with status ${response.status}`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export function fetchProfiles(): Promise<UserProfile[]> {
  return request<UserProfile[]>("/api/profiles/");
}

export function getProfile(id: string): Promise<UserProfile> {
  return request<UserProfile>(`/api/profiles/${id}`);
}

export function updateProfile(
  id: string,
  data: UserProfileUpdate
): Promise<UserProfile> {
  return request<UserProfile>(`/api/profiles/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteProfile(id: string): Promise<void> {
  await request<{ detail: string }>(`/api/profiles/${id}`, { method: "DELETE" });
}

export function uploadCV(file: File): Promise<UserProfile> {
  const formData = new FormData();
  formData.append("file", file);
  return request<UserProfile>("/api/upload-cv/", {
    method: "POST",
    body: formData,
  });
}

export function fetchProjects(): Promise<Project[]> {
  return request<Project[]>("/api/projects/");
}

export function createProject(data: ProjectCreate): Promise<Project> {
  return request<Project>("/api/projects/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function generateTeamOptions(
  projectDescription: string,
  teamSize: number,
  focus: string
): Promise<TeamGenerationResponse> {
  return request<TeamGenerationResponse>("/api/teams/generate-options", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      project_description: projectDescription,
      team_size: teamSize,
      focus,
    }),
  });
}

export function checkHealth(): Promise<{ status: string; service: string }> {
  return request<{ status: string; service: string }>("/api/health");
}
