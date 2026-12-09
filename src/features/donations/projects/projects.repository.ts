import "server-only";
import {
  serverApiClient,
  type ServerApiClient,
} from "@/core/api/server-api-client";
import {
  projectResourceSchema,
  projectCreatedResourceSchema,
  type ProjectAction,
  type ProjectCreate,
  type ProjectPatch,
} from "./projects.contracts";
const base = "/admin/donation-projects";
export class ProjectsRepository {
  constructor(private readonly client: ServerApiClient = serverApiClient) {}
  private options(token: string) {
    return {
      authorization: `Bearer ${token}`,
      cache: "no-store" as const,
      responseSchema: projectResourceSchema,
    };
  }
  detail(id: string, token: string) {
    return this.client.request(`${base}/${id}`, {
      ...this.options(token),
      method: "GET",
      expectedStatus: 200,
    });
  }
  create(body: ProjectCreate, token: string) {
    return this.client.request(base, {
      ...this.options(token),
      method: "POST",
      responseSchema: projectCreatedResourceSchema,
      body,
      expectedStatus: 201,
    });
  }
  update(id: string, body: ProjectPatch, token: string) {
    return this.client.request(`${base}/${id}`, {
      ...this.options(token),
      method: "PATCH",
      body,
      expectedStatus: 200,
    });
  }
  transition(id: string, action: ProjectAction, token: string) {
    return this.client.request(`${base}/${id}/${action}`, {
      ...this.options(token),
      method: "POST",
      body: {},
      expectedStatus: 200,
    });
  }
}
