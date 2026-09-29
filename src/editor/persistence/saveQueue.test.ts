import { describe, expect, it, vi } from "vitest";
import { createSaveQueue } from "./saveQueue";

describe("save queue", () => {
  it("serialises writes and never reports an old revision as saved", async () => {
    let release!: () => void;
    const save = vi.fn().mockImplementationOnce(() => new Promise<void>(r => { release = r; })).mockResolvedValue(undefined);
    const status = vi.fn();
    const queue = createSaveQueue(save, status);
    queue.enqueue("old");
    const done = queue.flush();
    queue.enqueue("intermediate");
    queue.enqueue("latest");
    expect(save).toHaveBeenCalledTimes(1);
    release();
    await done;
    expect(save.mock.calls.map(c => c[0])).toEqual(["old", "latest"]);
    expect(status.mock.calls.filter(c => c[0] === "saved")).toHaveLength(1);
    expect(status).toHaveBeenLastCalledWith("saved");
  });
  it("handles failures and retries the latest value on flush", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const status = vi.fn();
    const queue = createSaveQueue(save, status);
    queue.enqueue("draft");
    await queue.flush();
    expect(status).toHaveBeenLastCalledWith("error");
    await queue.flush();
    expect(status).toHaveBeenLastCalledWith("saved");
  });
  it("flushes on disposal without updating an unmounted editor", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const status = vi.fn();
    const queue = createSaveQueue(save, status);
    queue.enqueue("draft");
    queue.dispose();
    await queue.flush();
    expect(save).toHaveBeenCalledWith("draft");
    expect(status).toHaveBeenCalledTimes(1);
  });
});
