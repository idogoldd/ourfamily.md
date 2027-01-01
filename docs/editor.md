# Offline editor and branch sharing

## Create a working copy

Start with an archive containing at least one person. From the software checkout, run `npm ci` and choose a new output file outside the checkout.

```sh
npm run editor -- family ../working-copy.html
npm run editor -- family ../working-copy-with-pictures.html --media
```

The command refuses to replace an existing file. Both versions include **private records** such as names, stories, citations, and media descriptions. The research log stays in the archive. The second version also embeds local JPEG, PNG and WebP files. Large albums can require substantial browser memory. Keep the original folder and documents backed up.

You can also run `npm start -- family` and choose **Open editor** in the private preview. It starts a fresh working copy with local pictures. Hosted, demo and published views do not provide this editor.

**Save copy** downloads an updated HTML file. Reopen that file to keep editing. Each fresh launch from the archive starts a separate line of copies. Keep the latest owner file for merging contributions. Changes in the editor stay in that line of copies and leave the archive folder and publication settings untouched.

## Explore and edit

- Tap two people to see the relationship and its path. Use **Reset** to clear the comparison. Double-tap a person for their profile.
- In tree settings, choose the center, number of generations and layout, or select two people for **Both families**. **Show in tree** reveals a person without changing the saved center.
- Change languages in the header. Search names and stories in either English or Hebrew. Automatic translation uses a compatible language pack that is already available in the browser. You can enter and correct translations manually.
- Add a story and select everyone it belongs to. Tag people in an uploaded picture, link the picture to a story, and select face regions for portraits. The original picture remains intact.
- Use **Atlas** for places, **Timeline** for family events or an individual line, and **Sources** for records. Map pins require coordinates. External source links require a connection when opened.

## Share a branch

1. Choose **Cut the tree**, then select a person and the part of their line to remove. Inspect the faded people. A relative reachable through a surviving connection can remain in the tree.
2. Open the export review. Inspect the people, stories, sources, pictures and profile details. The option to remove items associated only with excluded people starts checked. Shared items can still include excluded people in the text, translations or image itself. Deselect any such items you want to withhold.
3. Choose a reader or editable copy, supply a filename, and download it. Open the result and check every section before sharing. Reader mode hides editing controls. Anyone with the file can read its embedded data, including names and retained media.
4. For editable copies, ask relatives to use **Download changes** and return the changes file. It can contain new pictures and their metadata. Use a private transfer method.
5. In your latest owner copy, choose **Save copy** and then **Merge changes**. Review matches and conflicting fields, apply the changes and save another copy. You can also import the relative's updated editable HTML as data. The importer reads its changes without running the HTML.

The merge supports new people, links, suggested profile updates, stories and new tagged pictures. It keeps a record of accepted changes so importing the same file again does not duplicate them. Layout, portrait selections, manual translations and edits to existing pictures stay local to each copy.

## Development

`npm run build:viewer` builds the regular site into `dist/` and an empty editor template into `build/`. The editor build uses an explicit list of modules, local fonts, a vector mark and a bundled Atlas frame. Only the local command and private preview insert records. The browser builds a fresh filtered graph for branch exports, and the embedded Atlas reads that graph directly.

Run `npm run verify` for type checking, builds and tests. For a manual check, use a fictional archive created with `npm run init -- practice --example`. Open the working copy offline, switch languages, edit a profile, cut a branch and compare the people in its tree, Atlas and timeline. Return a story from an editable branch twice and check that it appears only once.
