import { it, expect, vi } from "vitest";
import { save, current, request, instruction, numberOf } from "./api";
it("maps states and hides stale assignments", () => {
  const d = { state: "assigned", counter: "Counter 2", version: 2 } as const;
  expect(numberOf(d.counter)).toBe("02");
  expect(instruction(d, true)).toMatch(/Disconnected/);
  expect(instruction({ state: "ready", version: 0, counter: null })).toMatch(
    /wait/,
  );
  expect(
    instruction({ state: "no_capacity", version: 1, counter: null }),
  ).toMatch(/closed/);
});
it("isolates display, sends bearer on counters and expires login", async () => {
  vi.stubGlobal("sessionStorage", { setItem: vi.fn(), removeItem: vi.fn() });
  save({ access_token: "token", role: "admin" });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ version: 0, state: "ready", counter: null }),
    )
    .mockResolvedValueOnce(
      Response.json({ detail: "Please log in" }, { status: 401 }),
    );
  vi.stubGlobal("fetch", fetch);
  await request("/display");
  expect(fetch.mock.calls[0][1].headers).toEqual({});
  await expect(request("/counters")).rejects.toThrow("Please log in");
  expect(fetch.mock.calls[1][1].headers.Authorization).toBe("Bearer token");
  expect(current()).toBeNull();
  expect(sessionStorage.removeItem).toHaveBeenCalledWith("checkout");
});
