import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { App } from "./App.tsx";

test("the details are open at first", () => {
  const html = renderToStaticMarkup(<App />);

  expect(html).toContain("Hide the details");
  expect(html).toContain("It works.");
});
