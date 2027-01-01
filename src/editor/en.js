(function (K) {
  function ordinal(n) {
    return (
      [
        "",
        "first",
        "second",
        "third",
        "fourth",
        "fifth",
        "sixth",
        "seventh",
        "eighth",
        "ninth",
        "tenth",
      ][n] ||
      n +
        ([11, 12, 13].includes(n % 100)
          ? "th"
          : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th")
    );
  }
  function term({ kind, sex, depth = 0, degree, removed, via }) {
    const who = (m, f, x) => (sex === "m" ? m : sex === "f" ? f : x);
    const great = (n) =>
      n > 3 ? ordinal(n) + " great-" : "great-".repeat(Math.max(0, n));
    switch (kind) {
      case "ancestor":
        return depth === 1
          ? who("father", "mother", "parent")
          : great(depth - 2) + who("grandfather", "grandmother", "grandparent");
      case "descendant":
        return depth === 1
          ? who("son", "daughter", "child")
          : great(depth - 2) + who("grandson", "granddaughter", "grandchild");
      case "partner":
        return who("husband", "wife", "partner");
      case "former":
        return "former spouse";
      case "sibling":
        return who("brother", "sister", "sibling");
      case "halfSibling":
        return "half-" + who("brother", "sister", "sibling");
      case "niece":
        return great(depth) + who("nephew", "niece", "niece or nephew");
      case "aunt":
        return great(depth) + who("uncle", "aunt", "aunt or uncle");
      case "cousin":
        return (
          (degree ? ordinal(degree) + " " : "") +
          "cousin" +
          (!removed
            ? ""
            : ", " +
              (removed === 1
                ? "once"
                : removed === 2
                  ? "twice"
                  : removed + " times") +
              " removed")
        );
      case "guardian":
        return "caregiver";
      case "ward":
        return "child raised in the care";
      case "parentInLaw":
        return who("father", "mother", "parent") + "-in-law";
      case "childInLaw":
        return who("son", "daughter", "child") + "-in-law";
      case "siblingInLaw":
        return who("brother", "sister", "sibling") + "-in-law";
      case "coparent":
        return "co-parent";
      case "parentsPartner":
        return "partner of a parent";
      case "partnersChild":
        return "child of the partner";
      case "partnerOf":
        return who("husband", "wife", "partner") + " of the " + term(via);
      case "ofPartner":
        return term(via) + " of the partner";
    }
  }
  K.register("en", {
    term,
    dir: "ltr",
    messages: {
      find: "Find a person in this tree",
      choose: "Select two people to see their relationship",
      second: "Select a second person",
      help: "Double-tap a name to open the profile",
      short: "Double-tap for profile",
      addStory: "Add story",
      editStory: "Edit story",
      storyText: "Story",
      storyExample: "Write a memory in English or Hebrew",
      searchNames: "Search in English or Hebrew",
      storyPeopleHint:
        "Select one or more people. This story will appear on each profile.",
      peopleSelected: "Selected",
      removePerson: "Remove",
      requirePeople: "Choose at least one person.",
      storyPerson: "Who is this story about?",
      chooseStoryPerson: "Choose a person",
      saveStory: "Save story",
      ownTranslation: "Add your own translation",
      otherVersion: "Translation into the other language",
      offlineHint:
        "Automatic translation requires a local language pack. You can enter a translation yourself and save a copy.",
      emptyStory: "Enter a story before saving.",
      editTranslation: "Edit translation",
      editTranslations: "Edit translations",
      saveTranslation: "Save translations",
      sourceWording: "Original wording",
      manualHint:
        "Edit the displayed wording in either language. The original record stays intact. Only changes to that same field trigger a new translation.",
      suggest: "Auto-translate",
      restore: "Use previous wording",
      human: "Manual translation",
      machine: "Automatic translation",
      currentVersion: "Current wording",
      missingVersion: "No translation yet",
      enterTranslation: "Type a translation",
      sourceTitle: "Source title",
      sourceDetails: "Citation",
      fieldName: "Display name",
      fieldBio: "Profile notes",
      fieldBirth: "Birth date",
      fieldDeath: "Death date",
      displayLanguage: "Display language",
      english: "English",
      hebrew: "Hebrew",
      working: "Translating…",
      translationCopy: "Updated. Choose Save copy to keep your changes.",
      notAvailable:
        "Automatic translation unavailable. Enter your wording here.",
      emptyTranslation: "Enter a translation or keep the current wording.",
      dismissMessage: "OK",
      savedWithoutOffline:
        "Some translations are unavailable. Use Edit translation to add them manually, then choose Save copy to keep your changes.",
      savingWords: "Saving…",
      placeOfBirth: "Place of birth",
      showBar: "Show bar",
      hideBar: "Hide bar",
      showBarHint: "Show branch bar",
      hideBarHint: "Hide branch bar",
      prevBranches: "Previous branches",
      nextBranches: "More branches",
      gender: "Gender",
      male: "Male",
      female: "Female",
      non: "Non",
      savingGender: "Saving…",
      savedGender: "Saved",
      localGender: "Updated. Save a copy to keep this change.",
      invalidGender: "Choose a gender.",
      treeMenu: "Choose a family tree",
      reset: "Reset",
      resetHint: "Reset selection",
      clear: "Clear",
      swap: "Reverse the relationship",
      focus: "Fit path",
      profile: "Open profile",
      noPath: "No recorded connection between {a} and {b}.",
      weak: "Unconfirmed link",
      compare: "Family relationship",
      via: "Connection through {names}",
      unknown: "Unknown",
      language: "עברית",
      languageTip: "Switch to Hebrew",
      languageLabel: "Language",
      more: "Additional relatives are shown in the path above",
      show: "Show in Everyone",
      note: "Choose a branch from the dropdown. Show bar adds a scrollable row of branches below the header. Open a profile to change Gender. Tap two names to trace their relationship. Use Reset to clear the selection. Double-tap a name to open the profile. Use Space to select, Enter to open and Escape to clear.",
      drag: "Drag to move · Dashed links are uncertain",
      chooseShort: "Tap two names to see their relationship",
      connected: "{a} and {b} are connected through {names}.",
      parentOptions: "Which parents are shared? Select only known connections.",
      secondOptions:
        "Also link a second parent? Select only known connections.",
      newRelative: "{person} will be recorded as {role} of {base}.",
    },
    describe(r, { a, b, via }, t) {
      const k = r.relation.kind;
      if (k === "self") return a;
      if (k === "guardian") return a + " helped raise " + b + ".";
      if (k === "ward") return a + " was raised by " + b + ".";
      if (k === "siblingsPartners")
        return a + " and " + b + " married siblings.";
      if (k === "inlawParents")
        return a + " and " + b + " are the parents of a couple.";
      if (k === "coparent") return a + " and " + b + " share a child.";
      if (k === "chain") return t("connected", { a, b, names: via });
      if (r.alsoCousins) return a + " and " + b + " are spouses and cousins.";
      if (k === "cousin" && r.relation.removed)
        return (
          a +
          " and " +
          b +
          " are " +
          term(r.relation).replace("cousin,", "cousins,") +
          "."
        );
      return a + " is the " + term(r.relation) + " of " + b + ".";
    },
  });
})(
  typeof module === "object" && module.exports
    ? require("./kinship.js")
    : globalThis.FamilyKinship,
);
