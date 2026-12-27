import { expect, test } from "vitest";
import { formatTime, ticks } from "./axes";

test("ticks are round and stay in range", () => {
  expect(ticks(200, 14_000, 7)).toEqual([2000, 4000, 6000, 8000, 10_000, 12_000, 14_000]);
  expect(ticks(0, 5, 10)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
});

test("time is short under a minute", () => {
  expect(formatTime(7.25)).toBe("7.3 s");
  expect(formatTime(125)).toBe("2:05");
});
