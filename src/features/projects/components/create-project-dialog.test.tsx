import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Project } from "@/api/contracts";
import { CreateProjectDialog } from "./create-project-dialog";

const mocks = vi.hoisted(() => ({
  createProject: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  api: { createProject: mocks.createProject },
}));

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  useNavigate: () => mocks.navigate,
}));

const project: Project = {
  created_at: "2026-01-01T00:00:00.000Z",
  description: null,
  id: "11111111-1111-4111-8111-111111111111",
  name: "Alpha",
  owner: { id: "00000000-0000-4000-8000-000000000001", name: "Local user" },
  updated_at: "2026-01-01T00:00:00.000Z",
};

const renderDialog = () => {
  const onOpenChange = vi.fn();
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <CreateProjectDialog onOpenChange={onOpenChange} open={true} />
    </QueryClientProvider>,
  );

  return { onOpenChange, user: userEvent.setup() };
};

beforeEach(() => {
  mocks.createProject.mockReset();
  mocks.navigate.mockReset();
});

describe("CreateProjectDialog", () => {
  it("shows a validation error for a blank name and does not call the API", async () => {
    const { user } = renderDialog();

    await user.type(screen.getByLabelText("Name"), "   ");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByText("Name is required.")).toBeTruthy();
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(mocks.createProject).not.toHaveBeenCalled();
  });

  it("creates the project with trimmed input, closes and navigates to it", async () => {
    mocks.createProject.mockResolvedValue(project);
    const { onOpenChange, user } = renderDialog();

    await user.type(screen.getByLabelText("Name"), "  Alpha ");
    await user.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => {
      expect(mocks.navigate).toHaveBeenCalledWith(
        expect.objectContaining({
          params: { projectId: project.id },
          to: "/projects/$projectId",
        }),
      );
    });
    expect(mocks.createProject).toHaveBeenCalledWith({
      description: null,
      name: "Alpha",
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the API error when creation fails", async () => {
    mocks.createProject.mockRejectedValue(new Error("Storage is full."));
    const { user } = renderDialog();

    await user.type(screen.getByLabelText("Name"), "Alpha");
    await user.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Storage is full.",
    );
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
