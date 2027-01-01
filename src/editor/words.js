(function (K) {
  const table = (s) =>
    Object.fromEntries(
      s
        .trim()
        .split("\n")
        .map((line) => line.split("|")),
    );
  const he = table(`
Unknown person|אדם לא ידוע
original|מקור
original name|שם מקורי
Reported name|שם שנמסר בעדות
Other name|שם נוסף
Display name|שם לתצוגה
birth|לידה
death|פטירה
likely|כמעט ודאי
Centered tree|עץ ממוקד
Use the tree settings for the fan. Open Atlas for the globe, Timeline for events or Sources for records from the top bar.|תצוגת המניפה נמצאת בהגדרות העץ. בסרגל העליון אפשר לבחור באטלס למפת המשפחה, בציר הזמן לאירועים או במקורות למסמכים.
Family tree|אילן יוחסין
Tree|עץ
People|אנשים
Stories|סיפורים
Sections|תצוגות
Atlas|אטלס
Timeline|ציר זמן
Sources|מקורות
Backup|גיבוי
Save copy|שמירת עותק
Add relative|הוספת קרוב משפחה
Undo|ביטול השינוי
Print|הדפסה
How to add|הדרכה
Help|עזרה
Private|פרטי
Offline copy|עותק מקומי
Saves to your archive|נשמר בארכיון שלך
Save a copy to keep your changes|כדי לשמור שינויים יש לשמור עותק
Family accounts & records|עדויות ומסמכים
Private family account · Family testimony and archived records. Dotted links need confirmation. Lines join parents to children. A horizontal line between two names indicates a reported partnership.|אילן משפחתי פרטי לפי עדויות ומסמכים. קו מקווקו מסמן קשר שטרם אומת. קווים מחברים הורים לילדים וקו אופקי בין שמות מסמן זוגיות.
Both families|שתי המשפחות
Siblings & children|אחים וילדים
Aunts & cousins|דודות ובני דודים
Everyone|כולם
Fit tree|התאמה למסך
Zoom in|הגדלה
Zoom out|הקטנה
Family directory|בני המשפחה
Search any name, spelling or place|חיפוש שם, איות או מקום
No matching names.|לא נמצאו שמות מתאימים.
Family stories|סיפורי משפחה
Family records|מסמכים משפחתיים
From family accounts and archival records. Choose a person to see the records behind their story.|סיפורים מתוך עדויות משפחתיות ומסמכי ארכיון. בחרו שם לעיון במקורות.
Records to check|מסמכים לבדיקה
Background sources and searches that still need a family record.|מקורות שעדיין דרוש להם תיעוד משפחתי.
Open original|פתיחת המקור
View source|הצגת המקור
Saved links|קישורים שמורים
Add name|הוספת שם
＋ Add name|＋ הוספת שם
Add child|הוספת ילד או ילדה
Add a child|הוספת ילד או ילדה
Add his name|הוספת שמו
Connect parent|קישור הורה
Connect people|קישור בין אנשים
Parent still to identify|טרם זוהה ההורה המקשר
No children recorded|טרם נרשמו ילדים
Children together|ילדים משותפים
Name unknown|השם אינו ידוע
You|אתה
Relative|קרוב משפחה
Parent|הורה
Sibling|אח או אחות
Child|בן או בת
Partner|בן או בת זוג
partner|בן או בת זוג
Spouse|בן או בת זוג
Spouse or partner|בן או בת זוג
Aunt or uncle|דוד או דודה
Niece or nephew|אחיין או אחיינית
Guardian|אפוטרופוס
Child in care|ילד או ילדה בחסות
Ward|ילד או ילדה בחסות
Cousin|בן דוד או בת דודה
First cousin|בן דוד או בת דודה
Brother|אח
Sister|אחות
Wife|אישה
Husband|בעל
Father|אבא
Mother|אמא
Son|בן
Daughter|בת
Grandmother|סבתא
Grandfather|סבא
Grandchild|נכד או נכדה
Granddaughter|נכדה
Great-grandmother|סבתא רבתא
Great-grandfather|סבא רבא
Great-great-grandmother|סבתא של סבתא
Maternal aunt|דודה מצד אמא
Maternal half-aunt|אחות למחצה של אמא
Maternal half-sister|אחות למחצה מצד האם
Paternal half-sister|אחות למחצה מצד האב
Paternal half-brother|אח למחצה מצד האב
Paternal aunt|דודה מצד אבא
Paternal uncle|דוד מצד אבא
Raised by|גדלה אצל
Helped raise|סייע בגידול
Former spouse|בן או בת זוג לשעבר
Twin|תאומים
Sisters|אחיות
Close|סגירה
Edit profile|עריכת כרטיס
Family|משפחה
Names & spellings|שמות וצורות כתיב
Stories & events|סיפורים ואירועים
Sources for this profile & its connections|מקורות לכרטיס ולקשרי המשפחה
No connections recorded.|טרם תועדו קשרים.
reported|לפי עדות
Reported|לפי עדות
documented|מתועד
possible|אפשרי
disputed|שנוי במחלוקת
research|מחקר
memory|זיכרון
Memory|זיכרון
Family account|עדות משפחתית
Family testimony|עדות משפחתית
Add a relative|הוספת קרוב משפחה
Relative of|קרוב משפחה של
Relationship|סוג הקרבה
Person|אדם
New person|אדם חדש
The new person|האדם החדש
Display name · English or Hebrew|שם לתצוגה בעברית או באנגלית
A first name is enough|מספיק שם פרטי
Additional Hebrew name|שם נוסף בעברית
optional|רשות
Hebrew name|שם בעברית
Add a previous name or spelling|הוספת שם קודם או כתיב נוסף
Previous name or other spelling|שם קודם או כתיב אחר
Enter exactly as remembered|להקליד כפי שזכור לך
Names already preserved|שמות שכבר נשמרו
Birth date or year|תאריך או שנת לידה
Birthplace|מקום לידה
Even an estimate|אפשר גם הערכה
City or country|עיר או מדינה
Life story & dates|סיפור חיים ותאריכים
Death date, if known|תאריך פטירה, אם ידוע
Profile notes|הערות לכרטיס
Stories, languages, places or questions|סיפורים, שפות, מקומות או שאלות
Source|מקור
Who told you, or which record?|מי סיפר לך, או באיזה מסמך זה מופיע?
After editing, choose Save copy and open that new file next time. New information is marked as reported.|לאחר העריכה בחרו בשמירת עותק ופתחו את הקובץ החדש בפעם הבאה. מידע חדש מסומן כעדות.
Save profile|שמירת כרטיס
If you know the connecting parent, add their sibling or that sibling’s child directly to show the full path.|אם ההורה המקשר ידוע, הוסיפו את אחיו או את אחותו ואת ילדיהם כדי להציג את המסלול המלא.
Enter at least one name.|יש להזין לפחות שם אחד.
Keep the known birthplace or enter a corrected one.|יש לשמור את מקום הלידה הידוע או לתקן אותו.
A person cannot be their own relative.|אי אפשר לקשר אדם לעצמו.
This relationship is already recorded.|הקשר הזה כבר רשום.
That would make someone their own ancestor.|הקשר הזה יוצר לולאה בעץ המשפחה.
Could not save your edit.|השינוי לא נשמר.
Saved to your family archive.|השינוי נשמר בארכיון המשפחתי.
Updated. Choose Save copy to keep your changes.|העץ עודכן. בחרו בשמירת עותק כדי לשמור את השינויים.
Last change undone.|השינוי האחרון בוטל.
Open the downloaded file to continue next time.|בפעם הבאה פתחו את הקובץ שהורדתם.
Keep a private copy|שמירת עותק פרטי
Save your tree|שמירת העץ
Save a new HTML file and open it next time to continue. Changes in this tab do not update the original folder.|שמרו קובץ HTML חדש ופתחו אותו בפעם הבאה. שינויים בלשונית הזו אינם מעדכנים את התיקייה המקורית.
Download editable HTML|הורדת קובץ HTML לעריכה
Save updated HTML|שמירת קובץ HTML מעודכן
Using your family tree|שימוש באילן היוחסין
Grow either branch|הרחבת העץ
`);
  const names = {};
  const english = {};
  const roles = table(`
husband|בעלה
wife|אשתו
father|אבא
mother|אמא
mother?|אמא אפשרית
grandfather|סבא
grandmother|סבתא
great-grandpa|סבא רבא
daughter|בת
son|בן
grandson|נכד
granddaughter|נכדה
aunt|דודה
uncle|דוד
sister|אחות
brother|אח
half-brother|אח למחצה
second wife|אשתו השנייה
first wife|אשתו הראשונה
sibling|אח או אחות
twin|תאום
cousin|בן דוד או בת דודה
first cousin|בן דוד
brother-in-law|גיס
eldest child|הילד הבכור
second child|הילד השני
third child|הילד השלישי
fourth child|הילד הרביעי
fifth child|הילד החמישי
sixth child|הילד השישי
youngest child|הילד הצעיר
`);
  const months =
    "January February March April May June July August September October November December".split(
      " ",
    );
  const monthNames =
    "ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר".split(
      " ",
    );
  function format(s, word) {
    if (Object.hasOwn(he, s)) return he[s];
    if (/[↗→›]$/.test(s))
      return (
        format(s.slice(0, -1).trim(), word) +
        " " +
        (s.endsWith("→") ? "←" : s.slice(-1))
      );
    if (s.endsWith(" ·")) return format(s.slice(0, -2), word) + " ·";
    if (s.startsWith("· ")) return "· " + format(s.slice(2), word);
    if (/^(Born|Died) /.test(s) && !s.includes(" · "))
      return (
        (s.startsWith("Born") ? "לידה " : "פטירה ") +
        format(
          s
            .slice(5)
            .replace(" (headstone)", " (מצבה)")
            .replace(" or possibly ", " או אולי "),
          word,
        )
      );
    if (s.includes(" · "))
      return s
        .split(" · ")
        .map((k) => format(k, word))
        .join(" · ");
    if (Object.hasOwn(names, s)) return names[s];
    const r = s.match(/^(.+)’s (.+)$/);
    if (r && Object.hasOwn(roles, r[2]))
      return (
        roles[r[2]] +
        " של " +
        r[1]
          .split(" & ")
          .map((n) => names[n] || n)
          .join(" ו")
      );
    const d = s.match(
      /^(Born |Died |around |c\. )?(\d{1,2} )?([A-Z][a-z]+ )?(\d{3,4})$/,
    );
    if (d) {
      const m = months.indexOf(d[3]?.trim());
      return (
        ({
          "Born ": "לידה ",
          "Died ": "פטירה ",
          "around ": "בסביבות ",
          "c. ": "בערך ",
        }[d[1]] || "") +
        (d[2] || "") +
        (m < 0 ? "" : (d[2] ? "ב" : "") + monthNames[m] + " ") +
        d[4]
      );
    }
    return word(s);
  }
  const rules = [
    [/^(\d+) of (\d+) people$/, "$1 מתוך $2 אנשים"],
    [/^(\d+) people$/, "$1 אנשים"],
    [/^(\d+) children$/, "$1 ילדים"],
    [/^1 child$/, "ילד אחד"],
    [/^Child (\d+)$/, "ילד/ה $1"],
    [/^Son (\d+)$/, "בן $1"],
    [
      /^Add a child of (.*)$/,
      (_, who) =>
        "הוספת ילד או ילדה למשפחה של " +
        who
          .split(" and ")
          .map((n) => names[n] || n)
          .join(" ו"),
    ],
    [
      /^There is already a (.+) in the tree\. Choose that person above or save again if this is someone else\.$/,
      "השם $1 כבר נמצא בעץ. בחרו את האדם מהרשימה או שמרו שוב אם זה אדם אחר.",
    ],
    [
      /^(.+) of (.+)$/,
      (s, k, n) =>
        Object.hasOwn(he, k) ? he[k] + " של " + (names[n] || n) : s,
    ],
  ];
  Object.assign(he, {
    "Family entry": "רשומה משפחתית",
    "Entered through the family editor": "נוסף בעורך המשפחתי",
    "Original wording": "הנוסח המקורי",
    Born: "לידה",
    Died: "פטירה",
    "Profile notes (original wording)": "הערות אישיות (הנוסח המקורי)",
    "Family testimony": "עדות משפחתית",
  });
  K.extend("en", { ui: english });
  K.extend("he", { ui: he, rules, format, names });
})(
  typeof module === "object" && module.exports
    ? require("./kinship.js")
    : globalThis.FamilyKinship,
);
