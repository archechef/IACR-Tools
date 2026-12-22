/* global Zotero, document */
// Script of the preference pane: wires the button that is not a plain preference.
// Zotero runs it before it inserts the pane's markup, so the button does not
// exist yet: listen on the document instead.
document.addEventListener("command", (event) => {
	if (event.target.id === "__L10N_PREFIX__-update-cryptobib") Zotero.__GLOBAL_NAME__?.updateCryptoBib();
});
