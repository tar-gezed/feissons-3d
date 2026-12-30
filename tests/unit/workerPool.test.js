import { describe, expect, it } from "vitest";
import { wrapWorker } from "../../src/workers/workerPool.js";

/** Workers of which the first `failures` never load; the others answer every message. */
function fakeWorkers(failures) {
  const made = [];
  const create = () => {
    const worker = { got: [], terminate() {} };
    const dead = made.length < failures;
    worker.postMessage = (message) => {
      worker.got.push(message.type);
      setTimeout(() => {
        if (!dead) worker.onmessage({ data: { id: message.id, ok: true, result: message.payload } });
        else if (message.type === "ping") worker.onerror({});
      }, 0);
    };
    made.push(worker);
    return worker;
  };
  return { made, create };
}

describe("wrapWorker", () => {
  it("starts again a worker whose script was not downloaded, and keeps its calls", async () => {
    const { made, create } = fakeWorkers(2);
    const worker = wrapWorker(create, { retries: 2, delayMs: 1 });
    await expect(worker.call("setGrids", 42)).resolves.toBe(42);
    expect(made.length).toBe(3);
    expect(made[2].got).toEqual(["ping", "setGrids"]);
    expect(worker.isHealthy()).toBe(true);
  });

  it("rejects the calls once the attempts are used up", async () => {
    const { create } = fakeWorkers(9);
    const worker = wrapWorker(create, { retries: 1, delayMs: 1 });
    await expect(worker.call("setGrids")).rejects.toThrow("Worker failed");
    expect(worker.isHealthy()).toBe(false);
  });
});
