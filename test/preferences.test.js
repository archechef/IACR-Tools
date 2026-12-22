/**
 * The script of the preference pane, which Zotero runs before the pane's
 * markup is in the document.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import { PLUGIN } from "../src/config.js";

test("the Update button works although the script runs before the pane's markup exists", () => {
	const source = readFileSync(new URL("../addon/content/preferences.js", import.meta.url), "utf8")
		.replaceAll("__L10N_PREFIX__", PLUGIN.l10nPrefix)
		.replaceAll("__GLOBAL_NAME__", PLUGIN.globalName);
	const document = Object.assign(new EventTarget(), { getElementById: () => null });
	let updates = 0;
	vm.runInNewContext(source, { document, Zotero: { [PLUGIN.globalName]: { updateCryptoBib: () => updates++ } } });

	const command = (id) => {
		const event = new Event("command");
		Object.defineProperty(event, "target", { value: { id } });
		document.dispatchEvent(event);
	};
	command("some-checkbox");
	assert.equal(updates, 0);
	command(`${PLUGIN.l10nPrefix}-update-cryptobib`);
	assert.equal(updates, 1);
});
