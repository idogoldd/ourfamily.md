# Running and maintaining OurFamily.md

[What changed](../CHANGELOG.md) · [Editor guide](editor.md) · [עברית](editor.he.md) · [Instructions for relatives](relatives.md) · [Website sharing](sharing.md)

## Which file do I need?

| What you have | What to do with it |
| --- | --- |
| A family `.html` file from someone you trust | Open it in your browser. The file includes the software it needs. [Start here](relatives.md). |
| An archive directory containing `family.json` | Validate it, preview the site or make a fresh owner HTML. Back up the entire directory, including documents and research. |
| An owner HTML you have already edited | Reopen the most recent download. Keep it for merges and save a new HTML after each session. |
| `Family changes.json` or an updated editable branch | In the corresponding owner HTML use **Save copy → Merge changes**. [Review the proposed additions](editor.md#merge-returned-changes). |
| An archive JSON snapshot or GEDCOM | Use `npm run import` with a fresh destination. A relative’s changes file uses a different format. |

Keep private inputs, downloads and backups outside the public software repository. The archive folder and owner HTML are independent. Decide which one you will keep up to date. If you use both, copy approved corrections into the archive before rebuilding a website.

## Install the software

Use Git and Node.js 24 with npm. Internet access is needed for the initial clone and dependency installation. If you already have a local copy of the repository, open its directory and start with `npm ci`.

```sh
git clone https://github.com/idogoldd/ourfamily.md.git
cd ourfamily.md
node --version
npm ci
```

Run the remaining commands from the software directory. A path beginning with `../` is beside this directory. Quote paths containing spaces. For a first run with fictional records, follow the [practice exercise](../README.md#try-the-offline-editor). Use fresh destinations for each initialization, import or export.

## Start a private archive

### From scratch

```sh
npm run init -- ../my-archive
```

This creates the folder structure. Add a person before opening the editor. Using a text editor, save this fictional example as `../my-archive/people/first.json`, or replace the name with your own local entry.

```json
{
  "id": "first",
  "name": "Alex Example",
  "status": "reported"
}
```

Keep the ID stable when correcting a name. The editor uses the first person if there is no configured root. See [the record format](../FORMAT.md) for additional fields, relationships, places and source citations.

```sh
npm run validate -- ../my-archive
npm run editor -- ../my-archive ../my-tree.html
```

For the single record above, validation should report one person and zero published people. Open `my-tree.html` in a browser. Use **Add relative** and [save an updated copy](editor.md#create-a-working-copy). For an archive with local pictures, use a fresh filename and append `--media` to the editor command.

### From an existing file

Choose the command matching your input. Replace `../my-archive` in subsequent examples with the resulting directory.

```sh
npm run import -- ../tree.ged ../imported
npm run validate -- ../imported
```

Review `import-report.json` and the saved original. Check ambiguous names, family connections, citations and media. The GEDCOM importer handles a subset of 5.5, 5.5.1 and 7.0.

For an OurFamily.md archive snapshot, restore in a fresh directory. Recover original documents and site settings from your full backup before relying on the result.

```sh
npm run import -- ../snapshot.json ../restored
npm run validate -- ../restored
```

### Repair an earlier GEDCOM import

New imports use the first dated birth and death events for short profile dates. For an older archive, generating a new private editor previews eligible fixes in the copy. The archive stays unchanged. Existing saved HTML files keep their original code and edits.

1. Back up the entire archive and keep it outside the software checkout. Run this preview on the **archive directory**.

```sh
npm run repair:gedcom -- ../imported
```

2. Check the names and dates against the original. For old GEDCOM identifiers displayed in place of a name, the tool uses the first usable recorded name or **Unknown person**. It fills an empty date on an unpublished profile only when the corresponding single-person events from that import agree on one value. It preserves manually filled dates and detailed events. Resolve conflicting dates yourself.
3. If you approve the preview, apply the repairs and check the archive.

```sh
npm run repair:gedcom -- ../imported --apply
npm run validate -- ../imported
```

With changes to apply, the command saves each affected original person file under a hidden `.before-gedcom-repair-…` folder in the archive and prints the backup path. Keep that folder private and out of shared Git history. To revert immediately, copy the original JSON files from that folder back to `people/` and validate again. If you have made later edits, compare the files before restoring.

### Keep both languages available offline

Store [archive translations](../FORMAT.md#translations) in `translations/en.json` and `translations/he.json`. Back up the full folder. A JSON snapshot omits dictionaries. Check [manual exports](editor.md#format-text-and-reuse-translations) for repeated text before merging files. Rebuild the website or generate a new HTML to pick up archive edits. Review each shared copy in both languages.

## Run the private preview

```sh
npm start -- ../my-archive
```

Open the address printed in the terminal, usually [127.0.0.1:8820](http://127.0.0.1:8820). Refresh after editing the archive files. **Open editor** starts a fresh private editing session with supported local pictures. To continue previous offline work, open your last downloaded owner HTML directly. Stop the server with Ctrl+C.

If the default port is busy, on macOS or Linux run `PORT=8840 npm start -- ../my-archive` and open [127.0.0.1:8840](http://127.0.0.1:8840). With no archive argument, `npm start` uses `family/` inside the checkout and creates it on first use. `npm run demo` serves the read-only example.

## Backups and recovery

1. Back up the full archive directory, including `family.json`, original files, research, import reports and any inbox. Save the latest owner HTML separately. Keep the last known good versions until you have checked the replacements.
2. Before and after editing archive files, run `npm run validate -- ../my-archive`. Resolve missing files and broken references. Review warnings and publication counts. After verifying originals, `npm run validate -- ../my-archive --seal` writes missing file hashes. Validation checks consistency. It cannot confirm a family relationship.
3. For an additional private snapshot, run `npm run export -- ../my-archive ../snapshot.json`. It includes the graph and research log. It omits document bytes, site settings and changes confined to a downloaded HTML file.
4. To test a restore, copy a backup to a separate directory and validate it. Open the saved owner HTML offline. Check a profile, a story and an embedded image. Retain the matching owner file until outstanding relatives have sent their changes.

**If a merge fails**, preserve the reply and find the latest saved copy of the owner file used to create that branch. Generating a new editor from the same directory creates a different identifier. If the matching owner is lost, ask the relative for a readable list of changes and enter them manually after checking existing people.

## Publish from the archive

Only publish after reviewing the [record selection and privacy rules](sharing.md#choose-the-records). Each person, relationship, event, file and other record needs its own approval. Inspect the resulting contents before sharing. Neither command uploads anything.

| Goal | Command |
| --- | --- |
| Create a static website for HTTP hosting | `npm run build -- ../my-archive ../new-site` |
| Prepare a filtered folder for password-protected hosting | `npm run edition -- ../my-archive ../new-edition` |

Use the [sharing guide](sharing.md) to host an edition or [review website suggestions](sharing.md#review-contributions). Website suggestions and offline replies have separate review steps. Keep the private preview local. The owner HTML can include unpublished records.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `Missing script: editor` | Run `git remote -v` and `npm run` from the software directory. Check that your version includes the portable editor. |
| `EEXIST` or destination already exists | Choose another output name or folder. Keep the existing copy until you have checked the new one. |
| Empty tree or no editor button | Validate the archive and add a person. Open the private preview. The demo and published views omit editing. |
| A downloaded file opens as text or buttons are missing | Save the complete HTML attachment locally and open it in a browser. Check whether it is a read-only export. |
| A picture is missing | Check the original file and validation output. Use `--media` for a fresh export. In an existing owner HTML, upload supported pictures directly. PDFs stay outside the offline file. |
| A map pin, ancestor or event is missing | Check place coordinates, recorded parent links, generation depth, timeline filters and the people included in the exported branch. |
| A translation is missing | Use the manual translation controls. Automatic translation requires local browser support for the language pair. |
| A return is too large | The importer accepts files up to 200 MB and a changes payload up to 95 MB, even inside HTML. Keep the editable file. Ask for the text changes separately and add smaller photos manually if needed. |
| A return is rejected | Confirm it came from an editable branch of this owner file. The importer allows up to 800 entries per list and 500 people per incoming tag list. [Review the supported fields](editor.md#merge-returned-changes). |

## Update and test the software

Check `git status -sb` and `git remote -v` first. On a clean branch tracking the intended remote, update with a fast-forward and rebuild. If Git reports local changes or divergence, preserve the work and review it before proceeding.

```sh
git pull --ff-only
npm ci
npm run verify
```

`npm run verify` runs the TypeScript check, rebuilds the viewer through the test setup and runs the test suite. For quicker iterations use `npm run check` for types or `npm run build:viewer` for a rebuild. The CLI builds missing viewer assets when needed. Explicitly rebuild after code changes to avoid reusing an old template.

A saved HTML includes its own software version. Updating the checkout affects future generated files. It does not upgrade existing HTML files or move their edits into a new export.

### Where to change the code

| Area | Files |
| --- | --- |
| CLI, private preview and creation of owner files | [src/cli.ts](../src/cli.ts), [src/server.ts](../src/server.ts), [src/editor.ts](../src/editor.ts) |
| Portable interface, relationship paths, bilingual text, photos, cuts and merges | [src/editor/](../src/editor/) and the explicit module list in [scripts/build-editor.mjs](../scripts/build-editor.mjs) |
| Embedded views and shared site components | [web/portable.tsx](../web/portable.tsx), [web/portable-explorer.tsx](../web/portable-explorer.tsx), [globe](../web/globe.tsx), [timeline](../web/history.tsx) and [sources](../web/sources.tsx) |
| Shared record wording, GEDCOM display, tree layouts and filters | [src/wording.ts](../src/wording.ts), [src/display.ts](../src/display.ts), [src/gedcom.ts](../src/gedcom.ts), [web/graph.tsx](../web/graph.tsx) and [web/tree-tools.tsx](../web/tree-tools.tsx) |
| Tests and contribution rules | [test/editor.test.ts](../test/editor.test.ts) and [CONTRIBUTING.md](../CONTRIBUTING.md) |

The viewer build refreshes schemas and notices, writes the site viewer to `dist/` and assembles an empty template at `build/editor.html`. The CLI or private preview inserts the archive data. Distribute a reviewed branch created in the editor. The template alone has no family.

### Before sharing a software change

- Run `npm run verify` and inspect `git status -sb`. Review generated schema or notice changes.
- Use only the fictional example. Open the editor offline, switch languages, edit a profile, tag a test image, save and reopen.
- [Try the full exchange](editor.md#try-the-full-exchange-in-five-minutes). Check the reduced tree, Atlas, Timeline and Sources in a separate read-only copy. Confirm the owner still has all 11 people.
- Review `git diff --cached --stat` and `git diff --cached`. Exclude archives, HTML exports, replies, personal pictures, contact details and credentials from the software repository.
