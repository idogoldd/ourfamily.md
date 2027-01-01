// Assemble only application code here. Records enter later, in editor.ts.
// Keep the template outside dist so a static publication cannot include it.
import { build } from "vite";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";

const root = fileURLToPath(new URL("../web/", import.meta.url));
const file = (path) => readFileSync(new URL("../" + path, import.meta.url));
const editor = (path) => file("src/editor/" + path).toString();
const base64 = (value) => Buffer.from(value).toString("base64");
const fonts = [
  ["Title", "newsreader", "latin"],
  ["Text", "inter", "latin"],
  ["Heb", "noto-sans-hebrew", "hebrew"],
]
  .map(([family, font, script]) => {
    const data = file(
      `node_modules/@fontsource-variable/${font}/files/${font}-${script}-wght-normal.woff2`,
    );
    return `@font-face{font-family:${family};font-weight:100 900;src:url(data:font/woff2;base64,${base64(data)}) format("woff2")}`;
  })
  .join("\n");

const result = await build({
  root,
  configFile: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    {
      name: "offline-atlas",
      enforce: "pre",
      // Only local raster attachments are supported in the portable file.
      // Avoid bundling the separate PDF worker and renderer.
      load(id) {
        if (id === root + "pdf.tsx")
          return "export function PdfReader(){ return null }";
      },
      transform(code, id) {
        if (id === root + "style.css")
          return code
            .replace(/^@import.*$/gm, "")
            .replace(/url\(\/(crossing\.png|oak\.svg)\)/g, "none");
      },
    },
  ],
  build: {
    rolldownOptions: {
      onwarn(message, warn) {
        if (
          message.code === "MODULE_LEVEL_DIRECTIVE" &&
          (message.id || message.message).includes("lucide-react/")
        )
          return;
        warn(message);
      },
    },
    write: false,
    target: "es2022",
    minify: true,
    cssTarget: ["chrome120", "safari16.4", "firefox120"],
    lib: {
      entry: root + "portable.tsx",
      formats: ["iife"],
      name: "EmbeddedAtlas",
    },
  },
});
const files = (Array.isArray(result) ? result[0] : result).output;
const css = files
  .filter((f) => f.fileName.endsWith(".css"))
  .map((f) => f.source)
  .join("\n");
const js = files.find((f) => f.type === "chunk" && f.isEntry)?.code;
if (!css || !js || files.filter((f) => f.type === "chunk").length !== 1)
  throw Error("Expected one standalone Atlas bundle.");
const script = (code) =>
  "<script>" + code.replace(/<\/script/gi, "<\\/script") + "</script>";
const shell = editor("shell.html");
const mark = shell
  .match(/<svg class="sprig"[\s\S]*?<\/svg>/)[0]
  .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
const frame = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><style>${fonts}${css}
body.read-only .archive-add,body.read-only .archive-backup,body.read-only .archive-foot a{display:none!important}
</style></head><body><div id="root"></div>${script(`window.sessionAtlas=parent.familyAtlasSession;window.sessionAtlas.sprig="data:image/svg+xml;base64,${base64(mark)}";window.FamilyKinship=window.sessionAtlas.kin;${js}`)}</body></html>`;
const helpers = await build({
  root,
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    target: "es2022",
    minify: true,
    lib: {
      entry: root + "portable-tools.ts",
      formats: ["iife"],
      name: "FamilyTools",
    },
  },
});
const [bundle] = (Array.isArray(helpers) ? helpers[0] : helpers).output;
if (!bundle?.isEntry) throw Error("Missing portable tools");
const modules = [
  "kinship",
  "mentions",
  "routes",
  "en",
  "he",
  "words",
  "controls",
  "format",
  "translate",
  "library",
  "network",
  "confidence",
  "workspace",
  "album",
  "pictures",
  "dual",
  "faces",
  "branches",
  "exchange",
  "offline",
  "contribute",
  "merge-ui",
  "share",
  "layout",
  "main",
];
// A classic script can run directly from file:// without fetching modules.
const program =
  `"use strict";\nconst start=JSON.parse(document.getElementById("tree-data").textContent);\n` +
  bundle.code +
  "\n;\n" +
  modules.map((name) => editor(name + ".js")).join("\n;\n");
new Script(program, { filename: "editor.js" });
const notices = file("LICENSE") + "\n" + file("web/public/notices.txt");
const html = shell
  .replace("/*STYLE*/", () => fonts + "\n" + editor("style.css"))
  .replace(
    "<!--NOTICES-->",
    () => "<!--\n" + notices.replaceAll("--", "- -") + "\n-->",
  )
  .replace(
    "<!--ATLAS-->",
    () =>
      `<script id="atlas-package" type="application/octet-stream">${base64(frame)}</script>`,
  )
  .replace("<!--APP-->", () => script(program));
if (html.split("<!--DATA-->").length !== 2)
  throw Error("Missing editor data slot.");
const output = new URL("../build/", import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL("editor.html", output), html);
