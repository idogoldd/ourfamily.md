// Annotate a display copy only. Never infer or store a family connection.
// Index full spellings and restrict short names to the record's participants.
(function (kin) {
  function mentions(people, labels = () => []) {
    const index = new Map();
    const keys = (s) =>
      s
        .normalize("NFKC")
        .toLowerCase()
        .replace(/['’׳]/g, "'")
        .replace(/\s+/g, " ");
    const words = /[\p{L}\p{M}]+(?:['’׳-][\p{L}\p{M}]+)*/gu;
    function add(label, id) {
      if (typeof label !== "string") return;
      const value = keys(label.trim());
      const tokens = value.match(words);
      if (!tokens || tokens.join(" ") !== value || tokens[0].length < 2) return;
      const first = tokens[0];
      if (!index.has(first)) index.set(first, new Map());
      const choices = index.get(first);
      for (const key of [value, first]) {
        if (!choices.has(key)) choices.set(key, new Set());
        choices.get(key).add(id);
      }
    }
    for (const person of people) {
      for (const name of [
        person.name,
        ...(person.aliases || []),
        ...(person.names || []).map((x) => x.value),
        ...labels(person),
      ])
        add(name, person.id);
    }
    return function parts(text = "", people = []) {
      const ids = new Set(people);
      const result = [];
      // Preserve source punctuation and spelling, including English possessives.
      const tokens = [...text.matchAll(words)].map((m) => ({
        word: m[0].replace(/['’]s$/i, ""),
        index: m.index,
      }));
      let pos = 0;
      for (let i = 0; i < tokens.length; i++) {
        let first = keys(tokens[i].word);
        let start = tokens[i].index;
        // A prefixed Hebrew name is considered only for a linked participant.
        const prefix = !index.has(first) && /^[ובלמכש][א-ת]{3,}$/.test(first);
        if (prefix) {
          first = first.slice(1);
          start++;
        }
        const choices = index.get(first);
        if (!choices) continue;
        let hit,
          last = i;
        for (let j = i; j < tokens.length && j < i + 8; j++) {
          const end = tokens[j].index + tokens[j].word.length;
          const candidates = choices.get(keys(text.slice(start, end)));
          if (candidates) {
            const linked = [...candidates].filter((id) => ids.has(id));
            hit =
              linked.length === 1
                ? linked[0]
                : !prefix && j > i && candidates.size === 1
                  ? candidates.values().next().value
                  : undefined;
            last = j;
          }
          if (
            tokens[j + 1] &&
            !/^\s+$/.test(text.slice(end, tokens[j + 1].index))
          )
            break;
        }
        i = last;
        if (!hit) continue;
        if (pos < start) result.push({ text: text.slice(pos, start) });
        pos = tokens[last].index + tokens[last].word.length;
        result.push({ id: hit, text: text.slice(start, pos) });
      }
      if (pos < text.length) result.push({ text: text.slice(pos) });
      return result;
    };
  }
  if (typeof module === "object" && module.exports) module.exports = mentions;
  else kin.mentions = mentions;
})(globalThis.FamilyKinship);
