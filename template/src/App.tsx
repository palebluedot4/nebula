import { useState } from "react";

/** A placeholder that proves the toolchain works; the first page replaces it. */
export function App() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <main>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? "Hide" : "Show"} the details
      </button>
      {isOpen && <p>It works.</p>}
    </main>
  );
}
