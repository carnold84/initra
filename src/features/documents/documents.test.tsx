import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Api } from "@/api/contracts";
import { LOCAL_STORE_KEY } from "@/api/local/constants";
import { DOCUMENT_IDS, featureRecord, PROJECT_IDS } from "@/test/fixtures";
import { renderApp } from "@/test/render";

const TASKS_PATH = `/projects/${PROJECT_IDS[0]}/tasks`;
const featurePath = (id: string, projectId: string = PROJECT_IDS[0]) =>
  `/projects/${projectId}/features/${id}`;

const login = featureRecord(DOCUMENT_IDS[0], PROJECT_IDS[0], "Login", {
  content: [{ content: "Sign in with email", type: "paragraph" }],
});
const billing = featureRecord(DOCUMENT_IDS[1], PROJECT_IDS[0], "Billing", {
  position: 1,
});

const findFeatures = () => screen.findByRole("list", { name: "Features" });
const findTitle = () =>
  screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Title" });
const storedDocuments = (storage: Storage) =>
  JSON.parse(storage.getItem(LOCAL_STORE_KEY) ?? "null").documents;

describe("features", () => {
  it("lists features in the sidebar and opens one", async () => {
    const { router, user } = renderApp(TASKS_PATH, {
      documents: [billing, login],
      projects: ["Alpha"],
    });

    const links = await within(await findFeatures()).findAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Login", "Billing"]);
    await user.click(screen.getByRole("link", { name: "Login" }));

    expect((await findTitle()).value).toBe("Login");
    expect(router.state.location.pathname).toBe(featurePath(login.id));
    expect(await screen.findByText("Sign in with email")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Login" }).hasAttribute("data-active"),
    ).toBe(true);
  });

  it("shows the page's controls in the header only while it is open", async () => {
    const { user } = renderApp(featurePath(login.id), {
      documents: [login],
      projects: ["Alpha"],
    });

    const menu = await screen.findByRole("button", { name: "Open menu" });
    const header = menu.closest("header");
    expect(header?.textContent).toContain("Alpha");
    expect(header?.contains(screen.getByText("Saved"))).toBe(true);

    await user.click(screen.getByRole("link", { name: "Tasks" }));
    await screen.findByRole("heading", { name: "Tasks" });
    expect(screen.queryByText("Saved")).toBeNull();
    expect(screen.queryByRole("button", { name: "Open menu" })).toBeNull();
  });

  it("does not save a feature that was only opened", async () => {
    const { storage } = renderApp(featurePath(login.id), {
      documents: [login],
      projects: ["Alpha"],
    });

    await screen.findByText("Sign in with email");
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(storedDocuments(storage)).toEqual([login]);
  });

  it("adds an untitled feature, then names it everywhere", async () => {
    const { storage, user } = renderApp(TASKS_PATH, { projects: ["Alpha"] });

    expect(await screen.findByText("No features yet")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Add feature" }));

    const title = await findTitle();
    expect(document.activeElement).toBe(title);
    expect(screen.getByRole("link", { name: "Untitled" })).toBeTruthy();

    await user.type(title, "Search");
    expect(screen.getByText("Saving…")).toBeTruthy();
    expect(await screen.findByRole("link", { name: "Search" })).toBeTruthy();
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(storedDocuments(storage)).toMatchObject([{ title: "Search" }]);
  });

  it("saves pending changes when navigating away", async () => {
    const { router, storage, user } = renderApp(featurePath(login.id), {
      documents: [login, billing],
      projects: ["Alpha"],
    });

    await user.type(await findTitle(), " page");
    await user.click(await screen.findByRole("link", { name: "Billing" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(featurePath(billing.id));
    });
    expect(storedDocuments(storage)[0].title).toBe("Login page");
    await waitFor(async () => {
      expect((await findTitle()).value).toBe("Billing");
    });
  });

  it("warns before leaving when saving fails, and can retry", async () => {
    let isBroken = true;
    const overrideApi = (api: Api): Partial<Api> => ({
      updateDocument: (...args) =>
        isBroken
          ? Promise.reject(new Error("Storage is full."))
          : api.updateDocument(...args),
    });
    const { router, storage, user } = renderApp(featurePath(login.id), {
      documents: [login],
      overrideApi,
      projects: ["Alpha"],
    });

    await user.type(await findTitle(), "!");
    await user.click(screen.getByRole("link", { name: "Tasks" }));
    await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    await user.click(screen.getByRole("button", { name: "Stay" }));

    expect(router.state.location.pathname).toBe(featurePath(login.id));
    expect((await findTitle()).value).toBe("Login!");
    isBroken = false;
    await user.click(await screen.findByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Saved")).toBeTruthy();
    expect(storedDocuments(storage)[0].title).toBe("Login!");
  });

  it("leaves without saving when the user chooses to", async () => {
    const { router, user } = renderApp(featurePath(login.id), {
      documents: [login],
      overrideApi: () => ({
        updateDocument: () => Promise.reject(new Error("Storage is full.")),
      }),
      projects: ["Alpha"],
    });

    await user.type(await findTitle(), "!");
    await user.click(screen.getByRole("link", { name: "Tasks" }));
    await user.click(await screen.findByRole("button", { name: "Leave" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(TASKS_PATH);
    });
  });

  it("deletes the open feature and goes to tasks", async () => {
    const { router, storage, user } = renderApp(featurePath(login.id), {
      documents: [login, billing],
      projects: ["Alpha"],
    });

    await user.type(await findTitle(), "!");
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await user.click(
      await screen.findByRole("button", { name: "Yes, delete it" }),
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(TASKS_PATH);
    });
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: /Login/ })).toBeNull();
    });
    expect(storedDocuments(storage)).toEqual([billing]);
  });

  it("deletes another feature from the sidebar and stays on the page", async () => {
    const { router, user } = renderApp(featurePath(login.id), {
      documents: [login, billing],
      projects: ["Alpha"],
    });

    await findTitle();
    await user.click(
      await screen.findByRole("button", { name: "Actions for Billing" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await user.click(
      await screen.findByRole("button", { name: "Yes, delete it" }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "Billing" })).toBeNull();
    });
    expect(router.state.location.pathname).toBe(featurePath(login.id));
  });

  it.each([
    ["an unknown feature", featurePath(DOCUMENT_IDS[2])],
    ["a feature of another project", featurePath(login.id, PROJECT_IDS[1])],
  ])("shows not-found for %s", async (_label, path) => {
    renderApp(path, { documents: [login], projects: ["Alpha", "Beta"] });

    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeTruthy();
  });
});
