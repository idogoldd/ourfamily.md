(function (K) {
  function term({ kind, sex, depth = 0, degree, removed, via }) {
    const who = (m, f, x) => (sex === "m" ? m : sex === "f" ? f : x);
    switch (kind) {
      case "ancestor":
        return depth === 1
          ? who("אבא", "אמא", "הורה")
          : depth === 2
            ? who("סבא", "סבתא", "סבא או סבתא")
            : depth === 3
              ? who("סבא רבא", "סבתא רבתא", "סבא רבא או סבתא רבתא")
              : who("אב קדמון", "אם קדמונית", "אב או אם קדמונים") +
                " במרחק " +
                depth +
                " דורות";
      case "descendant":
        return depth === 1
          ? who("הבן", "הבת", "בן או בת")
          : depth === 2
            ? who("הנכד", "הנכדה", "נכד או נכדה")
            : depth === 3
              ? who("הנין", "הנינה", "נין או נינה")
              : depth === 4
                ? who("החימש", "החימשה", "חימש או חימשה")
                : who("צאצא", "צאצאית", "צאצא או צאצאית") +
                  " במרחק " +
                  depth +
                  " דורות";
      case "partner":
        return who("בן הזוג", "בת הזוג", "בן או בת הזוג");
      case "former":
        return who("בן הזוג לשעבר", "בת הזוג לשעבר", "בן או בת הזוג לשעבר");
      case "sibling":
        return who("אח", "אחות", "אח או אחות");
      case "halfSibling":
        return who("אח למחצה", "אחות למחצה", "אח או אחות למחצה");
      case "aunt":
        return (
          who("דוד", "דודה", "דוד או דודה") +
          (depth === 1
            ? " של אחד ההורים"
            : depth === 2
              ? " של אחד הסבים"
              : depth
                ? " במרחק " + (depth + 1) + " דורות"
                : "")
        );
      case "niece":
        return depth
          ? term({ kind: "descendant", depth: depth + 1, sex }) +
              " של אח או אחות"
          : who("אחיין", "אחיינית", "אחיין או אחיינית");
      case "cousin":
        return (
          who("בן דוד", "בת דודה", "בן דוד או בת דודה") +
          (degree > 1
            ? " מדרגה " +
              (["", "", "שנייה", "שלישית", "רביעית", "חמישית", "שישית"][
                degree
              ] || degree)
            : "")
        );
      case "guardian":
        return "דמות מטפלת";
      case "ward":
        return "ילד שגדל בבית";
      case "parentInLaw":
        return who("אב", "אם", "הורה") + " של בן או בת הזוג";
      case "childInLaw":
        return who("החתן", "הכלה", "חתן או כלה");
      case "siblingInLaw":
        return who("גיס", "גיסה", "גיס או גיסה");
      case "coparent":
        return "שותף להורות";
      case "parentsPartner":
        return who("בן הזוג", "בת הזוג", "בן או בת הזוג") + " של אחד ההורים";
      case "partnersChild":
        return who("הבן", "הבת", "בן או בת") + " של בן או בת הזוג";
      case "partnerOf":
        return who("בן הזוג", "בת הזוג", "בן או בת הזוג") + " של " + term(via);
      case "ofPartner":
        return term(via) + " של בן או בת הזוג";
    }
  }
  K.register("he", {
    term,
    dir: "rtl",
    messages: {
      find: "חיפוש אדם בעץ הזה",
      choose: "בחרו שני אנשים כדי לראות את הקשר המשפחתי ביניהם",
      second: "בחרו אדם נוסף",
      help: "לחיצה כפולה על שם פותחת את הכרטיס האישי",
      short: "לחיצה כפולה לכרטיס",
      addStory: "הוספת סיפור",
      editStory: "עריכת הסיפור",
      storyText: "סיפור",
      storyExample: "כתבו זיכרון בעברית או באנגלית",
      searchNames: "חיפוש בעברית או באנגלית",
      storyPeopleHint:
        "אפשר לבחור כמה אנשים. הסיפור יופיע בפרופיל של כל אחד מהם.",
      peopleSelected: "נבחרו",
      removePerson: "הסרה",
      requirePeople: "יש לבחור לפחות אדם אחד.",
      storyPerson: "על מי הסיפור?",
      chooseStoryPerson: "בחירת אדם",
      saveStory: "שמירת הסיפור",
      ownTranslation: "הוספת תרגום משלכם",
      otherVersion: "תרגום לשפה השנייה",
      offlineHint:
        "לתרגום אוטומטי נדרשת חבילת שפה מקומית. ניתן להזין תרגום ידנית ולשמור עותק.",
      emptyStory: "יש לכתוב סיפור לפני השמירה.",
      editTranslation: "עריכת התרגום",
      editTranslations: "עריכת תרגומים",
      saveTranslation: "שמירת התרגומים",
      sourceWording: "הנוסח המקורי",
      manualHint:
        "אפשר לערוך את הנוסח המוצג בכל שפה. הרשומה המקורית נשמרת. רק שינוי באותו שדה במקור יפעיל תרגום חדש.",
      suggest: "תרגום אוטומטי",
      restore: "שחזור הנוסח הקודם",
      human: "תרגום ידני",
      machine: "תרגום אוטומטי",
      currentVersion: "הנוסח הנוכחי",
      missingVersion: "עדיין אין תרגום",
      enterTranslation: "הקלידו תרגום",
      sourceTitle: "כותרת המקור",
      sourceDetails: "תיאור המקור",
      fieldName: "שם לתצוגה",
      fieldBio: "הערות אישיות",
      fieldBirth: "תאריך לידה",
      fieldDeath: "תאריך פטירה",
      displayLanguage: "שפת תצוגה",
      english: "אנגלית",
      hebrew: "עברית",
      working: "מתרגם…",
      translationCopy: "עודכן. שמרו עותק כדי לשמור את השינויים.",
      notAvailable: "התרגום האוטומטי אינו זמין. אפשר להקליד כאן תרגום.",
      emptyTranslation: "יש להזין תרגום או להשאיר את הנוסח הנוכחי.",
      dismissMessage: "אישור",
      savedWithoutOffline:
        "חלק מהתרגומים אינם זמינים. אפשר להזין תרגום ידני בעריכת התרגום. כדי לשמור את השינויים יש לבחור בשמירת עותק.",
      savingWords: "בשמירה…",
      placeOfBirth: "מקום הלידה",
      showBar: "הצגת סרגל",
      hideBar: "הסתרת סרגל",
      showBarHint: "הצגת סרגל הענפים",
      hideBarHint: "הסתרת סרגל הענפים",
      prevBranches: "ענפים קודמים",
      nextBranches: "ענפים נוספים",
      gender: "מגדר",
      male: "זכר",
      female: "נקבה",
      non: "ללא",
      savingGender: "בשמירה…",
      savedGender: "נשמר",
      localGender: "עודכן. שמרו עותק כדי לשמור את השינוי.",
      invalidGender: "יש לבחור מגדר.",
      treeMenu: "בחירת עץ משפחה",
      reset: "איפוס",
      resetHint: "איפוס הבחירה",
      clear: "ניקוי",
      swap: "היפוך כיוון הקשר",
      focus: "התאמה למסלול",
      profile: "פתיחת כרטיס",
      noPath: "לא תועד קשר בין {a} ובין {b}.",
      weak: "קשר שטרם אומת",
      compare: "קשר משפחתי",
      via: "הקשר עובר דרך {names}",
      unknown: "לא ידוע",
      language: "English",
      languageTip: "מעבר לאנגלית",
      languageLabel: "שפה",
      more: "קרובים נוספים מופיעים במסלול למעלה",
      show: "הצגה בעץ המלא",
      note: "בחרו ענף מהרשימה הנפתחת. לחיצה על ״הצגת סרגל״ מוסיפה שורת ענפים נגללת מתחת לכותרת. אפשר לשנות מגדר בכרטיס האישי. לחצו על שני שמות כדי לראות את הקשר ביניהם. לחצו על איפוס לביטול הבחירה. לחיצה כפולה פותחת כרטיס אישי. במקלדת, מקש רווח לבחירה, Enter לפתיחה ו־Escape לניקוי.",
      drag: "גרירה להזזה · קו מקווקו מסמן קשר שטרם אומת",
      chooseShort: "בחרו שני שמות להצגת הקשר",
      connected: "הקשר בין {a} ובין {b} עובר דרך {names}.",
      parentOptions: "מי ההורים המשותפים? סמנו רק קשרים ידועים.",
      secondOptions: "לקשר גם הורה נוסף? סמנו רק קשרים ידועים.",
      newRelative: "{person} יופיע בעץ בתור {role} של {base}.",
    },
    describe(r, { a, b, via }, t) {
      const k = r.relation.kind,
        verb = r.sex === "f" ? " היא " : r.sex === "m" ? " הוא " : " – ";
      if (k === "self") return a;
      if (k === "guardian" || k === "ward") {
        const guardian = k === "guardian" ? a : b,
          child = k === "guardian" ? b : a;
        return (
          guardian +
          ((k === "guardian" ? r.sex : r.otherSex) === "f"
            ? " גידלה את "
            : " גידל את ") +
          child +
          "."
        );
      }
      if (k === "coparent")
        return "ל" + a + " ול" + b + " יש ילד משותף או ילדה משותפת.";
      if (k === "siblingsPartners")
        return a + " ו" + b + " נשואים לאחים או לאחיות.";
      if (k === "inlawParents") return a + " ו" + b + " הם מחותנים.";
      if (k === "chain") return t("connected", { a, b, names: via });
      if (r.alsoCousins) return a + " ו" + b + " הם בני זוג וגם בני דודים.";
      const removed = r.relation.removed || r.relation.via?.removed;
      return (
        a +
        verb +
        term(r.relation) +
        " של " +
        b +
        (removed
          ? " בהפרש של " +
            (removed === 1
              ? "דור אחד"
              : removed === 2
                ? "שני דורות"
                : removed + " דורות")
          : "") +
        "."
      );
    },
  });
})(
  typeof module === "object" && module.exports
    ? require("./kinship.js")
    : globalThis.FamilyKinship,
);
