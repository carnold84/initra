import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAutosaver } from "./autosave";

type Fields = { content: string; title: string };

const setup = () => {
  const save = vi.fn<(changes: Partial<Fields>) => Promise<void>>(
    async () => {},
  );
  return { autosaver: createAutosaver<Fields>({ delayMs: 500, save }), save };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createAutosaver", () => {
  it("saves merged changes once they stop arriving", async () => {
    const { autosaver, save } = setup();

    autosaver.change({ title: "A" });
    await vi.advanceTimersByTimeAsync(400);
    autosaver.change({ content: "Text", title: "AB" });
    await vi.advanceTimersByTimeAsync(400);
    expect(save).not.toHaveBeenCalled();
    expect(autosaver.getStatus()).toBe("saving");

    await vi.advanceTimersByTimeAsync(100);
    expect(save.mock.calls).toEqual([[{ content: "Text", title: "AB" }]]);
    expect(autosaver.getStatus()).toBe("saved");
    expect(autosaver.hasUnsavedChanges()).toBe(false);
  });

  it("flushes at once, and only when there is something to save", async () => {
    const { autosaver, save } = setup();

    await expect(autosaver.flush()).resolves.toBe(true);
    expect(save).not.toHaveBeenCalled();

    autosaver.change({ title: "A" });
    await expect(autosaver.flush()).resolves.toBe(true);
    await vi.runAllTimersAsync();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("never overlaps saves, and saves changes made during one", async () => {
    const { autosaver, save } = setup();
    let finishFirst = () => {};
    save.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishFirst = resolve;
        }),
    );

    autosaver.change({ title: "A" });
    const flushed = autosaver.flush();
    autosaver.change({ title: "B" });
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).toHaveBeenCalledTimes(1);

    finishFirst();
    await expect(flushed).resolves.toBe(true);
    expect(save.mock.calls).toEqual([[{ title: "A" }], [{ title: "B" }]]);
  });

  it("keeps changes after a failure and retries them with newer ones", async () => {
    const { autosaver, save } = setup();
    save.mockRejectedValueOnce(new Error("Storage is full."));

    autosaver.change({ content: "Text", title: "A" });
    await expect(autosaver.flush()).resolves.toBe(false);
    expect(autosaver.getStatus()).toBe("error");
    expect(autosaver.hasUnsavedChanges()).toBe(true);

    autosaver.change({ title: "B" });
    await vi.advanceTimersByTimeAsync(500);
    expect(save).toHaveBeenLastCalledWith({ content: "Text", title: "B" });
    expect(autosaver.getStatus()).toBe("saved");
  });
});
