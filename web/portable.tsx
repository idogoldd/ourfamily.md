import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Explorer } from "./portable-explorer";
import { chooseLanguage, isHebrew } from "./language";
import { Icon } from "./icons";
declare global {
  interface Window {
    sessionAtlas?: {
      focus: string;
      images: Record<string, string>;
      route: string;
      language: "en" | "he";
      readonly: boolean;
      editPerson: (
        id: string,
        field: string | undefined,
        refresh: () => void,
      ) => void;
      sprig: string;
      data: Parameters<typeof Explorer>[0]["data"];
      fragment: () => string;
      navigate: (route: string) => void;
      translate: (code: string) => void;
      leave: (where: string) => void;
    };
  }
}
const host = window.sessionAtlas!;
chooseLanguage(host.language);
document.body.classList.toggle("read-only", host.readonly);
function Portable() {
  const [, refresh] = useState(0);
  const language = (
    <button
      className="language"
      onClick={() => {
        const next = isHebrew() ? "en" : "he";
        chooseLanguage(next);
        host.translate(next);
        refresh((x) => x + 1);
      }}
    >
      <Icon name="language" />
      <span className="languageFull">{isHebrew() ? "English" : "עברית"}</span>
      <span className="languageShort">{isHebrew() ? "EN" : "עב"}</span>
    </button>
  );
  return (
    <Explorer
      data={host.data}
      language={language}
      editPerson={
        host.readonly
          ? undefined
          : (id, field) =>
              host.editPerson(id, field, () => refresh((x) => x + 1))
      }
    />
  );
}
document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest("a")?.getAttribute("href");
  if (!link || !link.startsWith("/")) return;
  event.preventDefault();
  host.leave(link.split("#")[1] || "tree");
});
createRoot(document.getElementById("root")!).render(<Portable />);
