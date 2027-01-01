// Pure helpers shared by the website and the standalone editor.
export function isUnnamed(person?: { id: string; name: string } | null) {
  return (
    !!person &&
    (person.name === "Unknown person" ||
      (/^ged-[a-f0-9]{16}-line\d+$/.test(person.id) &&
        /^@[^@]+@$/.test(person.name)))
  );
}

export function localDate(value: string, hebrew: boolean) {
  return hebrew
    ? value.replace(/^(about|after|before) (?=\d{4})/, (_, k: string) =>
        k === "about" ? "בערך " : k === "before" ? "לפני " : "אחרי ",
      )
    : value;
}

export function dictionaryText(
  s: string,
  strings?: Record<string, string>,
  used?: Set<string>,
) {
  if (!s || !strings) return s;
  const match = (key: string) => {
    if (!Object.hasOwn(strings, key)) return;
    used?.add(key);
    return strings[key];
  };
  return (
    match(s) ??
    s
      .split("\n")
      .map((line) => match(line) ?? line)
      .join("\n")
  );
}

// Split first so a reference to a person can remain clickable inside emphasis.
export function inlineParts(text: string) {
  const pattern = /\*\*(?=\S)([^\n]*?\S)\*\*|\*(?=\S)([^*\n]*?\S)\*/g;
  const parts: { tag: "strong" | "em" | ""; text: string }[] = [];
  let last = 0;
  for (const found of text.matchAll(pattern)) {
    if (found.index! > last)
      parts.push({ tag: "", text: text.slice(last, found.index) });
    parts.push({
      tag: found[1] === undefined ? "em" : "strong",
      text: found[1] ?? found[2],
    });
    last = found.index! + found[0].length;
  }
  if (last < text.length || !parts.length)
    parts.push({ tag: "", text: text.slice(last) });
  return parts;
}
