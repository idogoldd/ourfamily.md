# What changed in this fork

## Portable family editor

[View the code changes](https://github.com/tzachyr/ourfamily.md/commit/ce369f7e4480c30735d2b93137c755c84e3c7f92) · [Try it with a fictional family](README.md#try-the-offline-editor) · [מדריך בעברית](docs/editor.he.md)

The original project already had a file-based archive, a website, a fan chart, a timeline, a globe and sources. Commit `ce369f7` builds on `5833b53` and adds a way to edit and exchange family history in a standalone HTML file.

### In the offline editor

| Task | What changed |
| --- | --- |
| [Explore a tree](docs/editor.md#explore-and-edit) | Choose a center or any two people for **Both families**. Change depth and layout, including sideways and fan views. Compare two people using a highlighted path and a relationship sentence. Open a profile without moving the center. |
| [Edit people and stories](docs/editor.md#add-a-shared-story) | Edit profiles, record gender, link relatives and attach one story to several profiles. Search in English or Hebrew, filter by any or all selected people and correct translations by hand. |
| [Organize pictures](docs/editor.md#tag-a-picture-and-choose-portraits) | Upload pictures, link them to stories, tag several faces and use individual crops on tree cards while keeping the original image. |
| [Share part of the tree](docs/editor.md#share-a-branch) | Preview faded branches, check relatives with another connection, review shared content and name a separate read-only or editable download. The exported Atlas, Timeline and Sources use the selected records. |
| [Collect additions](docs/editor.md#merge-returned-changes) | Match people, review suggested fields and merge new links, stories and pictures. Saved copies remember accepted additions so a repeat import can skip them. |

### In the viewer and build tools

- The globe, timeline and source browser gained place navigation, family and individual timelines, multiple source filters and a separate switch for citations without files. The portable editor puts **Atlas**, **Timeline** and **Sources** in its main navigation.
- The private preview has **Open editor**. The CLI has `npm run editor` with optional local pictures. The viewer build also prepares a standalone editor template with local resources.
- [Editor tests](test/editor.test.ts) cover copy generation, branch filtering, relationships and returned additions. [Operations](docs/operations.md) covers installation and release checks.

### Existing archives

No archive format migration is required. The website and its suggestion inbox still run from the archive. **Edits in a downloaded HTML file stay in that file and its saved copies.** Transfer any changes you want on the website to the archive separately. Keep the latest owner HTML for contributions already in progress. [See how the files fit together](docs/operations.md#which-file-do-i-need).
