# OurFamily.md

**Explore and edit a family tree offline, or publish a family website from a folder of plain files.**

Keep your family tree and original documents in a folder of plain files. Publish a static website or invite relatives to a password-protected site where they can send corrections. The research log tells you, a cousin or your AI agent which records you checked and where to continue.

You can also create a standalone HTML file to edit your tree in English or Hebrew. Compare relatives, tag faces in pictures, share an editable branch and review what comes back. [See what changed](CHANGELOG.md).

**Received a family HTML file?** Open it in your browser and follow the [guide for relatives](docs/relatives.md) · [מדריך לבני המשפחה](docs/relatives.md#עברית). You can skip installation.

[Editor guide](docs/editor.md) · [מדריך לעורך בעברית](docs/editor.he.md) · [Setup, backups and troubleshooting](docs/operations.md) · [Website demo](#try-the-demo) · [Invite relatives](#invite-your-family) · [File format](FORMAT.md)

**Editor and viewer features** · [Explore Connections and rate evidence](docs/editor.md#explore-connections) · [Format stories and reuse translations](docs/editor.md#format-text-and-reuse-translations) · [Check earlier GEDCOM imports](docs/operations.md#repair-an-earlier-gedcom-import)

## Try the offline editor

Install [Node.js 24](https://nodejs.org/) and Git. Run these commands in a directory with room for the software and a separate practice archive. Use fresh paths for the archive and HTML file.

```sh
git clone https://github.com/idogoldd/ourfamily.md.git
cd ourfamily.md
npm ci
npm run init -- ../practice --example
npm run editor -- ../practice ../practice.html --media
```

Open `practice.html` next to the `ourfamily.md` folder in a browser. Tap two names to compare them. Double-tap one to open a profile. The 11 people and their documents are fictional.

**Keep your edits.** Choose **Save copy → Save updated HTML** and reopen the downloaded file next time. The editor leaves the archive and website unchanged. Each fresh launch from the archive starts a separate tree. Keep the latest owner HTML for merging changes.

For real records, [create a private archive or import a GEDCOM](docs/operations.md#start-a-private-archive). Keep personal files outside the software repository. Before sharing, [review a branch](docs/editor.md#share-a-branch). The owner HTML includes unpublished records.

## Try the demo

For the read-only website shown below, run this from the installed software directory.

```sh
npm run demo
```

![The fictional Marin family’s ancestor fan. Hatching marks an uncertain connection.](docs/tree.png)

Open [127.0.0.1:8820](http://127.0.0.1:8820) and select **Rosa Marin**. Follow her 1948 crossing from Trieste to New York on the timeline, then open the letter from her mother about the three music books she packed. The family and documents are fictional. Stop the demo with Ctrl+C.

<p align="center">
  <img src="docs/phone.png" width="32%" alt="Rosa’s parents and grandparents on the mobile fan">
  <img src="docs/profile.png" width="32%" alt="Rosa’s profile with her birth date, wedding invitation and family telegram">
  <img src="docs/timeline.png" width="32%" alt="The timeline filtered to Rosa’s life between 1944 and 1958, with a citation for her crossing">
</p>

The tree opens as an ancestor fan. On a phone, it starts with up to three generations. Pinch to reveal older generations or tap an outer ring to zoom to a branch. Pan across to explore another branch.

Choose **Connections** in the layout menu to see partnerships and overlapping branches on a single map. Search the list to locate a person and drag nodes apart. The **Confidence** filter keeps the ends of matching links visible.

Switch to the [classic tree](docs/classic.png) to explore everyone on one canvas. All branches are expanded. Hover over a name or press and hold it on a touchscreen to see how the highlighted relatives are connected. Use **Go to person** to jump to a relative or **Fit tree** to see the whole family. Your browser remembers the layout you choose for this site. Shared links still open the layout specified in the link.

**One event connects the views.** Record Rosa’s crossing once. It appears in her life story, on the family timeline and on the globe. A relative can follow the citation back to the letter and see which details are still uncertain.

![The globe and journey list trace the Marin family’s moves across the Atlantic.](docs/globe.png)

In **Sources → Files**, search for `three music books` to find [Ada’s letter and its translation](docs/letter.png). Filter by person, zoom in on a scan or page through a PDF. Files and citations have separate tabs so you can also record a source you haven’t obtained yet.

![The Sources gallery shows six fictional records, including a telegram, an invitation and a letter.](docs/sources.png)

## Resume an unfinished search

Which ship brought Rosa to New York? The example researcher found an “R. Marin” on scan 17. The passenger’s occupation is on the next page. Use the practice archive from [the editor setup](#try-the-offline-editor) to ask where to continue.

```sh
npm run resume -- ../practice people:rosa
```

The command returns the open question, the arrival register searched and the next step, **scan 18**. The research log lives in the files and stays out of the family website. A new researcher can pick up the thread without the original chat.

## Start your own

For a separate private folder, follow [Start a private archive](docs/operations.md#start-a-private-archive). The default `npm start` creates a Git-ignored `family/` folder inside the checkout on first use and starts a local server. Refresh the page after editing archive files. Back up the entire folder, including original documents.

Open the checkout in Codex, Claude Code or another agent with file access. Attach or select the material you want it to use, then paste this.

> Read family/AGENTS.md, family/OURFAMILY.md and family/guides/research.md. Migrate the family history I shared with you into family/. First tell me what you can actually access. Preserve originals, spelling variants, sources, conflicting accounts and failed searches. Run npm run validate -- family --seal, reconcile the records in MIGRATION.md and update OURFAMILY.md. Leave publication off. Finish with the most useful unanswered question and the exact record to check next. Keep this migration local.

If your agent cannot read an earlier chat, export it or paste the relevant parts. Check its data sharing settings before giving it private material. You can also edit the JSON files by hand. The website reads those files and collects suggestions for review.

**Already have a GEDCOM?** Import into a fresh directory. The importer handles a subset of 5.5, 5.5.1 and 7.0. It saves the original and reports unmapped tags. The first dated birth and death events supply short profile dates. Missing names get a localized label. Review relationship types, sources and media before relying on the import.

```sh
npm run import -- ../tree.ged ../imported
npm run validate -- ../imported
npm start -- ../imported
```

### Edit an offline copy

With at least one person in your private preview, choose **Open editor**. To create a standalone HTML file from the command line, choose a new output path outside the software checkout.

```sh
npm run editor -- family ../working-copy.html
```

The copy includes unpublished records. Add `--media` to embed supported pictures. Use **Save copy → Save updated HTML** and reopen the saved file to continue editing. The archive folder and public website stay unchanged. See [Offline editor and branch sharing](docs/editor.md) for what travels with a copy and how to merge changes.

### Continue with your agent

Open the software checkout and use `$ourfamily` in Codex or `/ourfamily` in Claude Code. Try this with the [practice archive](#resume-an-unfinished-search).

> In ../practice/, pick up Rosa Marin’s ship search. What was already checked? Which part of the next page would help distinguish her from another R. Marin? Use only the files we have. Don't change anything.

The [research guide](starter/research.md) covers nine situations, from verifying a parent to reading an unindexed register. It pairs local methods with optional community skills and guides. No third-party skills are installed. Browsing and image inspection depend on your agent.

New archives include the guide at `guides/research.md`. If you already have an archive, point your agent at `starter/research.md` in this checkout. No reimport is needed.

### Find archives to try next

An optional lookup uses [Dan Munz’s genealogy directory](https://gist.github.com/danmunz/85b7725536aed8730d5b7f25018d78c2). For example, compare passenger collections with the ship searches already logged in the practice archive.

```sh
npm run archives -- download
npm run archives -- list
npm run archives -- ../practice '{"question":"crossing","sections":["Italy","United States","Passenger"],"query":"passenger"}'
```

Only `download` contacts GitHub. It fetches a fixed revision, verifies its checksum and saves it under `~/.cache/ourfamily.md/`. Lookups run locally. No family files or search terms go to GitHub. The [research guide](starter/research.md#find-archives-to-try-next) explains how to check coverage and credit the contributors.

## What's in the folder?

| File or directory | What it holds |
| --- | --- |
| OURFAMILY.md | A hand-written introduction and a handoff for the next researcher |
| family.json | Title, starting person, view, interface language, color, contribution settings and media permissions |
| people, relationships | One JSON file per person or direct connection |
| events, places | Shared events, conflicting dates, local names and migration routes |
| sources, media, documents, notes | Citations, file descriptions, original bytes and family accounts |
| translations | Optional English and Hebrew wording for the website and offline copies |
| research | Questions, searches, readings, claims, tasks, organizations and external IDs |
| AGENTS.md, CLAUDE.md, guides, schema | Agent instructions, research methods, field definitions and a fictional example |

For an event with two participants, both profiles and the timeline use the same record. A place with coordinates also works on the globe. A claim can cite the exact page and crop of a document that supports or contradicts it. Review the [format](FORMAT.md), [JSON schemas](web/public/records.json) and [example research](test/study.json).

### Website language

Set `site.language` in the archive’s `family.json` to `"he"` for Hebrew (right to left), `"en"` for English (left to right), or `"auto"` for the default. Automatic mode follows the archive title. Before the title is available, it follows the browser language. Visitors can switch in the header, including on the password screen. Their choice takes priority and is saved in that browser for this site. Family names, accounts and documents stay in their original languages unless the archive translates them.

To translate records on the website and in new offline copies, add `translations/en.json` or `translations/he.json` to the archive. Each entry maps the exact original wording to its translation.

```json
{ "strings": { "רוזה מרין": "Rosa Marin", "סבתא של אדה.": "Ada’s grandmother." } }
```

Visitors see it when they choose that language. Anything without an entry stays in the original. The records themselves do not change. See the [format](FORMAT.md#translations) for details.

### Useful commands

Run from the software directory. Replace `family` with another archive path as needed.

```sh
npm run find -- ../practice "Rosa"
npm run schema -- claims
npm run validate -- family
npm run export -- family ../private-snapshot.json
```

A snapshot contains the private graph and research log. It omits document bytes and site settings. Use a full directory backup to restore everything. Validation checks structure and links. People still need to judge the evidence.

## Invite your family

**Send a file.** [Create a read-only or editable branch](docs/editor.md#share-a-branch) and send it privately with the [bilingual instructions for relatives](docs/relatives.md). The editor uses your export choices independently of website permissions.

**Choose what to publish on the website.** Add `"published": true` to each reviewed record, including relationships, places, sources, files and organizations. Everything starts private. Life status makes no publication decision. Check the whole record, including any dates or names in the text. Run `npm run validate` to compare private and publishable counts.

**Public website.** Run `npm run build` to generate a read-only `site/` from `family/`. Upload only the generated site. It runs under any subdirectory, with permanent links to profiles, events, organizations, places and documents. [Static hosting and redirects](docs/sharing.md#static-website)

Try it with the fictional family first. Its display records are already approved.

```sh
npm run init -- example-family --example
npm run build -- example-family example-site
```

**Password-protected website.** Run `npm run edition -- family edition` and follow the [hosting guide](docs/sharing.md#host-an-edition). It uses the same publication choices. Only this server version supports an inbox and optional Q&A.

**Upgrading an older archive?** Previous editions and media lists need explicit review. Read [how publication changed](docs/sharing.md#choose-the-records) before replacing your existing site.

**Collect a memory or correction.** A relative opens a profile, chooses [Add a memory](docs/contribute.png) and sends a text suggestion. You review it from the terminal. Accepting saves a private note marked `reported`. You decide whether to change a fact or share an updated edition. The read-only demo has no inbox. [Try the full review workflow](docs/sharing.md#review-contributions).

**Work together on the files.** If relatives want to research their own branches with an agent, give trusted collaborators access to a separate private family repository. They can propose changes through pull requests. Everyone with access can read its history. Keep personal records out of this public software repository. [Collaboration guide](docs/sharing.md#private-collaboration)

**Optional family Q&A.** Enable [the assistant](docs/sharing.md#optional-assistant) with your own OpenAI API key. Visitors can ask about the archive and submit suggestions for review. The owner pays for API usage. The assistant has no write access.

## Project

Early release. The archive loads into memory. See [limits and interoperability](FORMAT.md#file-map-and-retrieval) and [contributing](CONTRIBUTING.md). See [operations and maintenance](docs/operations.md) for updates, tests and recovery.

[MIT](LICENSE) covers the software. You retain control of your family records. Check permission to redistribute material from archives. Third-party notices are [included](web/public/notices.txt).
