// Mots Widget — for the free Scriptable app (iPhone).
// Name this script exactly: Mots Widget
// This short script fetches the latest widget design from your Mots site each time it runs,
// so you never need to paste it again. Without internet it uses the last copy it saved.
const SOURCE = 'https://phynnoex.github.io/mots/mots-widget.js';
const fm = FileManager.local();
const codePath = fm.joinPath(fm.documentsDirectory(), 'mots-widget-code.js');

let code = null;
try {
  const req = new Request(`${SOURCE}?t=${Date.now()}`);
  req.timeoutInterval = 10;
  const text = await req.loadString();
  if (text.includes('mots-widget-v1')) {
    code = text;
    fm.writeString(codePath, text);
  }
} catch (e) {}
if (!code && fm.fileExists(codePath)) code = fm.readString(codePath);

if (code) {
  await eval(`(async () => {\n${code}\n})()`);
} else {
  const w = new ListWidget();
  const t = w.addText('Mots: connect to the internet once to finish setup.');
  t.font = Font.systemFont(12);
  if (config.runsInWidget) Script.setWidget(w); else await w.presentSmall();
  Script.complete();
}
