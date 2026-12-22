/**
 * The library and collection a folder import goes into.
 *
 * Which accessors ZoteroPane offers depends on the Zotero version: the plural
 * ones (getSelectedCollections / getSelectedLibraryIDs) came with multiple
 * selection, older versions only have the singular ones. Every source is tried
 * in turn, so a missing one means a fallback rather than a silent import into
 * the library root.
 *
 * A menu opened on the collections list says which rows it is for. Since
 * Zotero 11 these need not be the selected ones (right-clicking a row leaves
 * the selection alone), so the selection only counts without such rows.
 */

/** @param {() => any} fn */
function attempt(fn) {
	try {
		// ZoteroPane's menu contexts have properties that throw when they do not apply.
		return fn() ?? null;
	}
	catch {
		return null;
	}
}

const collectionOf = (row) => (row?.isCollection?.() ? row.ref ?? null : null);

/**
 * The rows of the collections list a menu was opened on: `collectionTreeRows`,
 * or the single `collectionTreeRow` of Zotero versions without it.
 * @returns {any[]}
 */
function menuRows(context) {
	const rows = attempt(() => context?.collectionTreeRows) ?? [attempt(() => context?.collectionTreeRow)];
	return rows.filter((row) => row?.ref);
}

/**
 * `collections` are all collections a command applies to (several when the menu
 * was opened on several); `collection` is the first, for commands that need one
 * target. Both are empty when a library, or another row that is not a
 * collection, is among the rows: the command is then about the library.
 * @param {any} Zotero
 * @param {any} [context] Menu context of the collection context menu, if any.
 * @returns {{ window: any, pane: any, libraryID: number, collection: any | null, collections: any[], source: string }}
 */
export function resolveImportTarget(Zotero, context) {
	const window = attempt(() => Zotero.getMainWindow?.());
	const pane = attempt(() => Zotero.getActiveZoteroPane?.())
		?? attempt(() => window?.ZoteroPane)
		?? attempt(() => window?.ZoteroPane_Local);

	const rows = menuRows(context);
	if (rows.length) {
		const other = rows.find((row) => !collectionOf(row));
		const collections = other ? [] : rows.map(collectionOf);
		const libraryID = (other ?? rows[0]).ref.libraryID ?? Zotero.Libraries.userLibraryID;
		return { window, pane, libraryID, collection: collections[0] ?? null, collections, source: "menu context" };
	}

	/** @type {Array<{ name: string, get: () => any }>} */
	const sources = [
		{ name: "getSelectedCollections", get: () => pane?.getSelectedCollections?.()?.[0] },
		{ name: "getSelectedCollection", get: () => pane?.getSelectedCollection?.() || null },
		{ name: "selectedTreeRow", get: () => collectionOf(pane?.collectionsView?.selectedTreeRow) },
	];
	let collection = null;
	let source = "none";
	for (const { name, get } of sources) {
		collection = attempt(get);
		if (collection) {
			source = name;
			break;
		}
	}

	const libraryID = collection?.libraryID
		?? attempt(() => pane?.getSelectedLibraryIDs?.()?.[0])
		?? attempt(() => pane?.getSelectedLibraryID?.() || null)
		?? attempt(() => pane?.collectionsView?.selectedTreeRow?.ref?.libraryID)
		?? Zotero.Libraries.userLibraryID;

	return { window, pane, libraryID, collection, collections: collection ? [collection] : [], source };
}
