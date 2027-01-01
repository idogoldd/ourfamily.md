# Offline editor and branch sharing

[עברית](editor.he.md) · [Instructions to send relatives](relatives.md) · [Setup and troubleshooting](operations.md) · [What changed](../CHANGELOG.md)

If you already have a trusted HTML file, open it in a browser. No installation or server is needed. A read-only branch has viewing controls only. Use an owner file or an editable branch to make changes.

**Save before closing or reloading.** Saving a profile or story updates the open tab. Choose **Save copy → Save updated HTML**, find the download and open that file next time. Keep your previous version until you check the new one. **Undo** reverses the last change in the current tab. The language switch is at the top right.

[Start a copy](#create-a-working-copy) · [Tree and profiles](#explore-and-edit) · [Stories](#add-a-shared-story) · [Pictures](#tag-a-picture-and-choose-portraits) · [Atlas and records](#find-places-events-and-sources) · [Share](#share-a-branch) · [Merge](#merge-returned-changes)

## Create a working copy

Start with the [fictional example](../README.md#try-the-offline-editor) or [a private archive](operations.md#start-a-private-archive) containing at least one person. From the installed software directory, use a fresh filename outside it.

```sh
npm run editor -- ../my-archive ../owner.html --media
```

Omit `--media` for a smaller file without the local pictures. With the flag, the file embeds local JPEG, PNG and WebP images. Keep PDFs, audio, video and other originals in the archive. External links need a connection.

Alternatively, run `npm start -- ../my-archive` and choose **Open editor** in the private preview. This includes supported local pictures. Download an owner file immediately. The demo, published site and hosted edition do not offer this action.

**Keep the owner file private.** It contains the archive’s display records, including unpublished people, notes, citations and media descriptions. The research log stays in the archive. Website publication flags do not limit this copy.

### Which file should I open tomorrow?

- **To continue editing or merge replies**, open your latest saved owner HTML. Each run of `npm run editor` or fresh launch of **Open editor** creates a new identifier, even for the same archive. Replies belong to the owner file that produced the branch and its saved copies.
- **To update the website**, edit and validate the archive folder. The HTML editor has no automatic write-back to that folder. Regenerating an HTML file from the folder leaves earlier offline edits behind.
- **To recover from a mistake**, keep dated backups of the folder and the saved HTML separately. Avoid editing two owner files at once. [See the recovery guide](operations.md#backups-and-recovery).

## Explore and edit

| To do this | Use these controls |
| --- | --- |
| Compare relatives | Tap each person once. Read the sentence above the tree and follow the green line. **Fit path** brings it into view. **Reset** clears the selection. Hover over a person to highlight immediate family. |
| Open a profile | Double-click or double-tap a tree card, search **People**, or follow a linked name in a story, Atlas, Timeline or Sources. On a focused tree card, Space selects and Enter opens. |
| Find someone without changing the center | In their profile choose **Show in tree**. If the view expands temporarily, **Reset** returns to the previous view. |
| Change the center and title | Choose **Center tree here** on a profile or **Tree settings → Center the tree on**. The choice changes the view and leaves relationships intact. |
| Change the layout | In **Tree settings** choose **Generations**, **Sideways**, **Fan chart** or **Connections**. The fan shows ancestors. Use the generation controls, **Show all generations** or **Automatic with zoom** where available. The center counts as generation one. |
| See two families | In the top dropdown choose **Both families**. Select **First person** and **Second person**, then **Show both families**. Use **Change pair** to replace them. Each fan shows one person’s ancestors. Choosing a pair creates no family link. |
| Browse other branches | Choose **Centered tree**, **Everyone** or a branch from the dropdown. **Show bar** adds a scrollable row. **Hide bar** leaves the dropdown available. |

### Explore Connections

1. Choose **Everyone** for the whole archive, **Both families** for a pair or a branch from the top menu. Open **Tree settings → Layout → Connections**. This view is useful when there are several paths between relatives.
2. Search the list in the settings panel in either language. People with more links appear first and have larger circles. Gold lines join partners.
3. Drag a circle to separate overlapping names. Drag the background to move around, or zoom in. Positions can reset when the view changes. Moving a circle leaves family relationships intact.
4. Tap two people to compare them or double-tap one to open their profile. On the website, choose **Connections** in the layout menu and click once to open a profile.

### Record confidence

In **Edit profile**, choose **Profile confidence**. Expand **Relationship confidence** to assess each direct link separately. For example, a birth record might document someone's identity while the relationship to a proposed parent is still **Likely**. Add the reason to the notes. When you add a relative, check the suggested **Reported** rating.

Use **Tree settings → Confidence** to find records at one level or **Unrated**. The tree keeps both ends of matching links visible. Dotted lines indicate **Likely**. Dashed lines indicate **Possible** or **Disputed**. Choose **All levels** to reset. A filter only dims records. Use **Cut the tree** to control who gets a copy of which records.

Read-only copies can filter. Editable copies can suggest new ratings. Keep profile details selected when sharing a person's rating. Check suggested ratings during the [merge](#merge-returned-changes).

### Correct a profile or add a relative

1. Open a person and choose **Edit profile**. Keep spelling variants in the previous-name field. Set **Gender** to **Male**, **Female** or **Non**. Add the dates, place, notes and source you know. Choose **Save profile**.
2. To connect someone, choose **Add relative**. Check **Relative of** and **Relationship** before saving. Search both languages for an existing person first. Use **New person** only for a distinct person. Record only known parent links.
3. Reopen the profile and check the connection on the tree. Save an updated HTML file.

## Add a shared story

1. Choose **Stories → Add story**. Search in English or Hebrew and select each person involved. Write the account once. It appears on each selected profile.
2. Use **Add your own translation** if you have the other version. Choose **Save story**. Switch languages in the header to check the result.
3. In **Stories**, search the wording or use **Filter by person**. **Any selected person** finds stories involving at least one selected person. **Everyone selected** requires all of them. Use **Clear filters** before a new search.

Automatic translation of supported story and profile text depends on a compatible language pack already available in the browser. The editor sends no text to an external translation service. If a translation is missing or inaccurate, use **Edit translation** or **Edit translations**, then **Save translations**. Recheck a translation when you change its original wording. Save the updated HTML to keep it.

### Format text and reuse translations

Select words in a story, profile note or its translation and choose **Bold** or **Italic**. Use **Ctrl+B** or **Ctrl+I** on a keyboard, or **⌘B** and **⌘I** on a Mac. The editor saves `**bold**` and `*italic*` as plain text. Place the marks within one line. Linked names still open profiles.

An archive can include `translations/en.json` and `translations/he.json`. The editor checks the whole field first, then individual lines. An exact manual translation for that field takes priority. If the original changes, review the new wording in both languages.

1. In the owner file, open **Save copy → Export translations** and choose a language. Save the updated HTML separately to keep working.
2. Review the downloaded JSON privately. It contains matching dictionary entries and reusable manual translations. Conflicting translations of the same text, oversized entries and automatic suggestions alone are omitted. Field-specific edits remain in the saved HTML.
3. Merge approved entries into the corresponding [archive dictionary](../FORMAT.md#translations). Preserve any other entries already there. Generating a new editor or website reads the updated file. Downloading the JSON leaves the archive unchanged.

### Check imported people

An unnamed record appears as **Unknown person**. Compare events and relatives before adding a name. The same label can refer to several people. The profile keeps the date qualifiers **about**, **before** and **after**. For a previous import, [preview possible repairs](operations.md#repair-an-earlier-gedcom-import).

## Tag a picture and choose portraits

1. Open **Stories → Pictures → Upload picture**. Choose a JPEG, PNG or WebP up to 16 MB. Add a caption, use **Tag people** for everyone shown and **Link to stories** for related accounts.
2. For face crops, choose **Tag faces**, tap a face and choose the name. Drag the frame or its corners. Repeat for other faces. Use the star to select a crop as that person’s tree portrait. Check the preview.
3. Choose **Apply to picture → Save picture** for a new upload or **Save tags and portraits** when editing face tags on a saved picture. The original picture stays intact. A portrait crop does not conceal other faces in the full picture.
4. Save an updated HTML file. Reopen it and check the tree cards. Find pictures later by filtering **Stories → Pictures** or opening **Pictures and documents** on a profile.

## Find places, events and sources

- **Atlas** opens the globe. **World map** gives a flat view. A place needs coordinates for a pin. A typed birthplace alone may lack them.
- **Timeline** starts with a family view. Choose **All family** or **One person** and search for a name. Inspect their family line and toggle **Include family events** to change the event list. A story or year on a profile may have no corresponding event record.
- **Sources** separates **Files** and **Citations**. Search the text, filter by person and combine types. **Citations without files** selects citations without a linked file record. A linked file may still lack an embedded local copy.

## Share a branch

**First download and keep your latest owner HTML.** A branch is a separate file. Share the reviewed export privately and keep the owner file for yourself.

1. Choose **Cut the tree**. Check **Starting person**. In the two-family view, check which person comes first. Choose **Current view** for the people shown at the current depth, or **Entire archive** to start with everyone. Changing scope clears pending cuts.
2. Tap a person to fade their side. Select **Only this person** for a single exclusion or choose a line such as **Person and ancestors**, **Disconnect parent** or **Person and descendants**. Choose **Apply**. Use **Restore branch** to undo a cut.
3. Inspect **Included** and **Left out**, then **Preview copy**. A person reachable through another remaining connection can stay. Check shared ancestors and people with more than one relationship.
4. Choose **Cut and export**. In **Review copy**, check **Review people**, profile details, portraits, photos, stories and sources. Choose **Read-only copy** for viewing or **Editable copy** to request additions.
5. The suggested name uses the starting person and local date. Edit **Exported tree name** to change it. Choose **Download copy**. Keep a distinct filename and decline any browser prompt to replace an older file.
6. Open the download. Check people, stories, pictures, Atlas, Timeline and Sources in both languages before sending it with the [instructions for relatives](relatives.md).

### What can still be visible?

**Remove content linked only to people left out** starts checked. A story tagged to two people remains eligible if one stays. Clearing the box can include items with no remaining person under the starting profile. **Names and relationships only** clears optional content. Names, gender and family connections can still identify people.

A branch carries dictionary entries that match the remaining text. Review repeated phrases, text and translations and inspect the whole image. A removed person can still be mentioned or visible. Deselect the entire item if necessary. To share a face crop alone, keep its **Portraits** entry and deselect the full group photo under **Photos**. Read-only mode hides editing controls. Anyone with the file can inspect its embedded data.

## Merge returned changes

1. Ask the relative to use **Download changes** on their editable branch and send the JSON privately. It can contain pictures and metadata. They should also save their HTML to continue later.
2. Open your latest matching **owner HTML**. Keep a backup. Choose **Save copy → Merge changes**, select the returned JSON and choose **Review file**. You can also select the relative’s saved editable HTML here. The importer reads its changes as data without running the returned page.
3. If prompted to **Match people**, compare names, dates and relatives. Select an existing person or **Create new person**. Similar names are suggestions. Use **Preview merge** when shown.
4. Check suggested fields and choose **Keep mine** or **Accept incoming fields**. Choose **Merge changes**. Inspect the result. Use **Undo** immediately if necessary.
5. Choose **Save copy → Save updated HTML** and reopen the new owner file. Importing the same accepted changes again should show **Nothing new to merge**.

| Included in a return | Stays local or needs a separate message |
| --- | --- |
| New people and relationships, profile and relationship ratings, suggested display and Hebrew names, birth and death text, profile notes | Deletions, cleared fields, gender, birthplace events and source changes |
| New stories and new tagged pictures with captions | Edits to existing stories or pictures, manual translations, face frames, portrait choices and layout |

### Try the full exchange in five minutes

With the [Marin example](../README.md#try-the-offline-editor), compare Nina Serra and Marta Serra. The tree shows they are siblings. Choose **Reset**. Save and reopen the owner HTML. Start from **Cut the tree → Entire archive**, remove **Only this person** for Aldo Bellini and check that 10 of 11 people remain. Export an editable file. In that file add one story for Rosa and Ben Marin, then download changes. Return to the owner, merge, save and reopen. Both profiles should show the same story. Import the reply again and check that the story appears only once.

## Development

See [Running and maintaining the project](operations.md) for directory setup, software updates, build outputs, tests and troubleshooting.
