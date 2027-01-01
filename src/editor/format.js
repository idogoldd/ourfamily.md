// Content stays plain text. Only these two fixed tags can be emitted.
const richText = (() => {
  function render(text, link = esc) {
    return FamilyTools.inlineParts(text || "")
      .map(({ tag, text }) =>
        tag ? "<" + tag + ">" + link(text) + "</" + tag + ">" : link(text),
      )
      .join("");
  }
  function toggle(area, mark) {
    let a = area.selectionStart,
      b = area.selectionEnd;
    const value = area.value;
    const remove =
      a >= mark.length &&
      value.slice(a - mark.length, a) === mark &&
      value.slice(b, b + mark.length) === mark;
    if (remove) {
      area.setRangeText(
        value.slice(a, b),
        a - mark.length,
        b + mark.length,
        "select",
      );
    } else {
      if (
        value.length + mark.length * 2 > area.maxLength &&
        area.maxLength >= 0
      )
        return;
      const selection = value.slice(a, b);
      const trimmed = selection.trim();
      if (trimmed) {
        a += selection.indexOf(trimmed);
        b = a + trimmed.length;
      }
      const next = value
        .slice(a, b)
        .split("\n")
        .map((line) => (line || a === b ? mark + line + mark : line))
        .join("\n");
      area.setRangeText(next, a, b, "select");
      area.setSelectionRange(a + mark.length, a + next.length - mark.length);
    }
    area.focus();
    area.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function attach(container) {
    const he = pairView.code === "he";
    for (const area of container.querySelectorAll(
      'textarea:is([name=storyText],[name=summary],[name=otherVersion]),[data-field="text"] textarea,[data-field="summary"] textarea,[data-field="citation"] textarea',
    )) {
      const strip = document.createElement("div");
      strip.className = "format-strip";
      strip.dataset.copy = "";
      for (const [mark, label] of [
        ["**", he ? "מודגש" : "Bold"],
        ["*", he ? "נטוי" : "Italic"],
      ]) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.title = label;
        b.onpointerdown = (e) => e.preventDefault();
        b.onclick = (e) => {
          e.preventDefault();
          toggle(area, mark);
        };
        strip.append(b);
      }
      area.before(strip);
      area.addEventListener("keydown", (event) => {
        if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
        const key = event.key.toLowerCase();
        if (key === "b" || key === "i") {
          event.preventDefault();
          toggle(area, key === "b" ? "**" : "*");
        }
      });
    }
  }
  return { render, attach };
})();
