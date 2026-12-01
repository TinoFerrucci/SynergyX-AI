import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchProfiles,
  generateTeamOptions,
  updateProfile,
  uploadCV,
  type UserProfile,
} from "./api";

const fetchMock = vi.fn();

function mockResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: async () => body,
  } as Response;
}

const profile: UserProfile = {
  id: "p1",
  full_name: "Ada Lovelace",
  possible_roles: ["Backend Engineer"],
  core_technologies: ["Python"],
  knowledge_areas: ["Algorithms"],
  seniority_level: "Senior",
  raw_cv_text: "raw",
  created_at: "2026-01-01T00:00:00Z",
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchProfiles", () => {
  it("returns the parsed JSON payload from GET /api/profiles/", async () => {
    fetchMock.mockResolvedValue(mockResponse([profile]));

    const result = await fetchProfiles();

    expect(result).toEqual([profile]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/profiles\/$/);
  });

  it("throws an Error whose message is the FastAPI detail string", async () => {
    fetchMock.mockResolvedValue(
      mockResponse({ detail: "Not enough profiles." }, 400)
    );

    await expect(fetchProfiles()).rejects.toThrow("Not enough profiles.");
  });
});

describe("uploadCV", () => {
  it("posts the file as multipart FormData under the `file` field", async () => {
    fetchMock.mockResolvedValue(mockResponse(profile));
    const file = new File(["cv contents"], "cv.txt", { type: "text/plain" });

    const result = await uploadCV(file);

    expect(result).toEqual(profile);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/upload-cv\/$/);
    expect(init?.method).toBe("POST");
    expect(init?.body).toBeInstanceOf(FormData);
    expect((init?.body as FormData).get("file")).toBe(file);
  });
});

describe("generateTeamOptions", () => {
  it("posts the snake_case request body to /api/teams/generate-options", async () => {
    const response = {
      project_description: "Build a fintech app",
      team_size: 4,
      focus: "speed",
      options: [],
    };
    fetchMock.mockResolvedValue(mockResponse(response));

    const result = await generateTeamOptions("Build a fintech app", 4, "speed");

    expect(result).toEqual(response);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/teams\/generate-options$/);
    expect(JSON.parse(String(init?.body))).toEqual({
      project_description: "Build a fintech app",
      team_size: 4,
      focus: "speed",
    });
  });
});

describe("updateProfile", () => {
  it("sends a PUT request and surfaces the detail message on failure", async () => {
    fetchMock.mockResolvedValue(
      mockResponse({ detail: "Profile not found" }, 404)
    );

    await expect(updateProfile("missing", { full_name: "X" })).rejects.toThrow(
      "Profile not found"
    );
    expect(fetchMock.mock.calls[0][1]?.method).toBe("PUT");
  });
});
