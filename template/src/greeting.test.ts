import { expect, test } from "vitest";
import { greeting } from "./greeting.ts";

test("greets by name", () => {
  expect(greeting("Ada")).toBe("Hello, Ada!");
});

test("greets the world if the name is blank", () => {
  expect(greeting(" ")).toBe("Hello, world!");
});
