/* A portable listbox backed by a standard select, and a scrollable branch row.
   No HTML strings from the archive are interpreted by these controls. */
(function (root) {
  "use strict";
  let active = null,
    sequence = 0;
  const rtl = (el) => getComputedStyle(el).direction === "rtl";
  const create = (tag, cls) => {
    const n = document.createElement(tag);
    n.className = cls;
    return n;
  };
  const svg = (d) => {
    const ns = "http://www.w3.org/2000/svg",
      el = document.createElementNS(ns, "svg"),
      path = document.createElementNS(ns, "path");
    el.setAttribute("viewBox", "0 0 24 24");
    el.setAttribute("aria-hidden", "true");
    path.setAttribute("d", d);
    el.append(path);
    return el;
  };
  function close(focus = false) {
    if (!active) return;
    const { trigger, panel } = active;
    active = null;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-activedescendant");
    trigger.removeAttribute("aria-controls");
    panel.remove();
    if (focus && trigger.isConnected) trigger.focus({ preventScroll: true });
  }
  function position() {
    if (!active) return;
    const { trigger, panel, list, kind } = active;
    if (!trigger.isConnected) return close();
    const rect = trigger.getBoundingClientRect(),
      width = Math.min(
        innerWidth - 24,
        Math.max(rect.width, active.search ? 330 : kind === "tree" ? 270 : 184),
      );
    const below = innerHeight - rect.bottom - 20,
      above = rect.top - 20;
    const up =
      below < Math.min(active.search || kind === "tree" ? 290 : 155, above);
    const spare = Math.max(100, up ? above : below);
    panel.style.width = width + "px";
    list.style.maxHeight =
      Math.min(
        active.search ? 310 : kind === "tree" ? 414 : 170,
        Math.max(80, spare - (active.search ? 68 : kind === "tree" ? 52 : 16)),
      ) + "px";
    const start = rtl(trigger) ? rect.right - width : rect.left;
    panel.style.left =
      Math.max(12, Math.min(innerWidth - 12 - width, start)) + "px";
    panel.style.top =
      Math.max(6, up ? rect.top - 7 - panel.offsetHeight : rect.bottom + 7) +
      "px";
  }
  function highlight(i, scroll = true) {
    if (!active) return;
    const { trigger, list } = active;
    const index = Math.max(0, Math.min(list.children.length - 1, i));
    const next = list.children[index];
    if (!next) return;
    list.children[active.index]?.classList.remove("option-focus");
    next.classList.add("option-focus");
    active.index = index;
    (active.input || trigger).setAttribute("aria-activedescendant", next.id);
    if (scroll) {
      const r = next.getBoundingClientRect(),
        v = list.getBoundingClientRect();
      if (r.top < v.top) list.scrollTop += r.top - v.top - 3;
      else if (r.bottom > v.bottom) list.scrollTop += r.bottom - v.bottom + 3;
    }
  }
  function choose(i) {
    const { select } = active;
    if (i < 0 || !select.options[i] || select.options[i].disabled) return;
    close(true);
    if (select.selectedIndex === i) return;
    select.selectedIndex = i;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function expand(trigger, select, kind, search) {
    close();
    const panel = create("div", "family-popup " + kind + "-popup"),
      list = create("div", "option-list");
    const id = "family-list-" + ++sequence,
      label = select.getAttribute("aria-label");
    panel.dir = rtl(trigger) ? "rtl" : "ltr";
    if (kind === "tree") {
      const head = create("div", "picker-heading"),
        text = create("span", ""),
        total = create("b", "");
      text.textContent = label;
      total.textContent = String(select.options.length);
      head.append(text, total);
      panel.append(head);
    }
    list.id = id;
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", label);
    Array.from(select.options).forEach((option, i) => {
      const item = create("div", "picker-option"),
        name = create("span", "picker-text");
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(option.selected));
      item.id = id + "-" + i;
      item.dataset.value = option.value;
      name.textContent = option.textContent;
      item.append(name, svg("M5 12l4 4L19 6"));
      item.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && active?.list === list)
          highlight(i, false);
      });
      item.addEventListener("click", () => {
        if (active?.list === list) choose(i);
      });
      list.append(item);
    });
    // Keep focus on the combobox while clicking an option inside a modal.
    // Avoid cancelling pointerdown, so touch scrolling stays native.
    list.addEventListener("mousedown", (e) => {
      if (e.target.closest("[role=option]")) e.preventDefault();
    });
    panel.append(list);
    (trigger.closest("dialog") || document.body).append(panel);
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", id);
    active = {
      trigger,
      select,
      panel,
      list,
      kind,
      index: -1,
      prefix: "",
      typed: 0,
      search,
    };
    if (search) {
      const input = (active.input = create("input", "option-search")),
        empty = create("div", "picker-heading");
      input.type = "search";
      input.autocomplete = "off";
      input.dir = "auto";
      input.placeholder = search.placeholder;
      input.setAttribute("aria-label", search.placeholder);
      input.setAttribute("aria-controls", id);
      input.setAttribute("role", "combobox");
      input.setAttribute("aria-expanded", "true");
      panel.prepend(input);
      empty.textContent = search.empty;
      panel.append(empty);
      empty.hidden = true;
      const options = Array.from(list.children),
        keys = options.map((item) => search.keys(item.dataset.value));
      input.oninput = () => {
        const term = search.clean(input.value);
        const first = options.findIndex(
          (item, i) => !term || keys[i].some((v) => v.includes(term)),
        );
        options.forEach((item, i) => {
          item.hidden = !!term && !keys[i].some((v) => v.includes(term));
          item.classList.remove("option-focus");
        });
        active.index = -1;
        input.removeAttribute("aria-activedescendant");
        empty.hidden = first >= 0;
        if (first >= 0) highlight(first);
        position();
      };
      input.onkeydown = (e) => {
        if (e.isComposing) return;
        if (e.key === "Tab") {
          e.preventDefault();
          close(true);
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          choose(active.index);
          return;
        }
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        let i = active.index + step;
        while (options[i]?.hidden) i += step;
        if (options[i]) highlight(i);
      };
      input.focus({ preventScroll: true });
    }
    position();
    highlight(select.selectedIndex);
  }
  function enhance(select, kind, search) {
    if (!select || select.dataset.enhanced) return;
    const trigger = create("button", "picker-trigger " + kind + "-trigger"),
      text = create("span", "picker-value");
    const id = "family-trigger-" + ++sequence;
    trigger.id = id;
    trigger.type = "button";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", select.getAttribute("aria-label"));
    trigger.append(text, svg("M6 9l6 6 6-6"));
    const sync = () => {
      text.textContent = select.selectedOptions[0]?.textContent || "";
      trigger.disabled = select.disabled;
      trigger.title = select.title || select.getAttribute("aria-label");
    };
    select.dataset.enhanced = "yes";
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    select.after(trigger);
    sync();
    select.addEventListener("change", sync);
    trigger.addEventListener("click", () => {
      if (active?.trigger === trigger) close(true);
      else {
        trigger.focus({ preventScroll: true });
        expand(trigger, select, kind, search);
      }
    });
    trigger.addEventListener("keydown", (e) => {
      const opened = active?.trigger === trigger;
      if (e.key === "Tab") {
        if (opened) close();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const nav = [
        "Enter",
        " ",
        "ArrowDown",
        "ArrowUp",
        "Home",
        "End",
        "PageDown",
        "PageUp",
      ];
      if (!nav.includes(e.key) && e.key.length !== 1) return;
      e.preventDefault();
      e.stopPropagation();
      if (!opened) expand(trigger, select, kind, search);
      if (search && active?.input && e.key.length === 1 && e.key !== " ") {
        active.input.value = e.key;
        active.input.oninput();
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        if (opened) choose(active.index);
        return;
      }
      if (e.key === "Home") highlight(0);
      else if (e.key === "End") highlight(select.options.length - 1);
      else if (nav.includes(e.key)) {
        const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6 }[
          e.key
        ];
        highlight(active.index + step);
      } else {
        const now = Date.now();
        active.prefix =
          (now - active.typed < 700 ? active.prefix : "") +
          e.key.toLocaleLowerCase();
        active.typed = now;
        const index = Array.from(select.options).findIndex((o) =>
          o.textContent.toLocaleLowerCase().startsWith(active.prefix),
        );
        if (index !== -1) highlight(index);
      }
    });
    return { trigger, sync };
  }
  document.addEventListener(
    "keydown",
    (e) => {
      if (active && e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close(true);
      }
    },
    true,
  );
  function outside(e) {
    if (e.type === "focusin" && active?.panel.parentElement === e.target)
      return;
    if (
      active &&
      !active.trigger.contains(e.target) &&
      !active.panel.contains(e.target)
    )
      close();
  }
  document.addEventListener("pointerdown", outside, true);
  document.addEventListener("focusin", outside, true);
  document.addEventListener(
    "close",
    (e) => {
      if (active && e.target.contains(active.panel)) close();
    },
    true,
  );
  document.addEventListener(
    "scroll",
    (e) => {
      if (active && !active.panel.contains(e.target)) position();
    },
    true,
  );
  root.addEventListener("resize", position);
  function scrollRow(row) {
    const strip = row.querySelector(".branch-strip"),
      prev = row.querySelector('[data-shift="-1"]'),
      next = row.querySelector('[data-shift="1"]');
    const direction = () => (rtl(strip) ? -1 : 1);
    const refresh = () => {
      const amount = direction() * strip.scrollLeft,
        max = strip.scrollWidth - strip.clientWidth;
      prev.disabled = amount <= 1;
      next.disabled = amount >= max - 1;
      row.classList.toggle("no-overflow", max <= 1);
    };
    const positionRow = () => {
      const item = strip.querySelector('[aria-current="true"]');
      if (!item || !strip.isConnected) return;
      const v = strip.getBoundingClientRect(),
        r = item.getBoundingClientRect();
      if (r.left < v.left || r.right > v.right)
        strip.scrollLeft += r.left + r.width / 2 - v.left - v.width / 2;
      refresh();
    };
    strip.addEventListener("scroll", refresh, { passive: true });
    strip.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY))
          return;
        const was = strip.scrollLeft;
        strip.scrollLeft +=
          direction() * e.deltaY * (e.deltaMode === 1 ? 16 : 1);
        if (was !== strip.scrollLeft) e.preventDefault();
      },
      { passive: false },
    );
    for (const button of [prev, next])
      button.addEventListener("click", () => {
        strip.scrollBy({
          left:
            direction() *
            Number(button.dataset.shift) *
            Math.max(160, strip.clientWidth * 0.68),
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      });
    positionRow();
    const observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(positionRow)
        : null;
    observer?.observe(strip);
    document.fonts?.ready.then(positionRow);
    return () => observer?.disconnect();
  }
  root.FamilyControls = { enhance, close, scrollRow };
})(globalThis);
