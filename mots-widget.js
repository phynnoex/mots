// Mots Widget — for the free Scriptable app (iPhone).
// Shows a random word from your Mots history on the Home Screen.
// Name this script exactly: Mots Widget
// Words arrive from Mots: open Mots and tap "Update widget".

const DATA_TYPE = 'mots-widget-v1';
const MOTS_URL = 'https://phynnoex.github.io/mots/';
const fm = FileManager.local();
const dataPath = fm.joinPath(fm.documentsDirectory(), 'mots-words.json');
const lastPath = fm.joinPath(fm.documentsDirectory(), 'mots-last.txt');

const COLORS = {
  bgTop: new Color('#1d2440'),
  bgBottom: new Color('#0e1018'),
  text: new Color('#eef0f6'),
  muted: new Color('#9aa1b5'),
  faint: new Color('#6b7287'),
  m: new Color('#6f95ff'),
  f: new Color('#ff7a86'),
  mf: new Color('#c69cff'),
};
const GENDER = { m: 'masc.', f: 'fem.', mf: 'm/f' };

function loadData() {
  if (!fm.fileExists(dataPath)) return null;
  try { return JSON.parse(fm.readString(dataPath)); } catch (e) { return null; }
}

function readClipboardData() {
  try {
    const data = JSON.parse(Pasteboard.paste() || '');
    return data && data.type === DATA_TYPE && Array.isArray(data.words) ? data : null;
  } catch (e) { return null; }
}

function pickWord(words) {
  if (!words.length) return null;
  const last = fm.fileExists(lastPath) ? fm.readString(lastPath) : '';
  const pool = words.length > 1 ? words.filter((x) => x.w !== last) : words;
  const word = pool[Math.floor(Math.random() * pool.length)];
  fm.writeString(lastPath, word.w);
  return word;
}

function genderKey(g) {
  if (!g) return '';
  if (g.startsWith('mf')) return 'mf';
  if (g.startsWith('m')) return 'm';
  if (g.startsWith('f')) return 'f';
  return '';
}

// Lock Screen widgets are small and one-colour: iPhone tints them to match the clock.
function buildLockScreen(word, family) {
  const w = new ListWidget();
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
  if (!word) {
    const t = w.addText(family === 'accessoryCircular' ? 'Mots' : 'Mots: tap “Update widget”');
    t.font = Font.systemFont(12);
    w.url = MOTS_URL;
    return w;
  }
  w.url = `scriptable:///run/${encodeURIComponent(Script.name())}?show=${encodeURIComponent(word.w)}`;
  const gk = genderKey(word.g);
  // "l'" hides the gender, so add it: l'été (m)
  const head = `${word.art || ''}${word.w}${word.art === "l'" && gk ? ` (${gk === 'mf' ? 'm/f' : gk})` : ''}`;
  const meaning = (word.d && word.d[0]) || '';

  if (family === 'accessoryInline') {
    w.addText(`${head} · ${meaning}`);
    return w;
  }
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    w.addSpacer();
    const t = w.addText(word.w);
    t.font = Font.boldSystemFont(14);
    t.minimumScaleFactor = 0.4;
    t.lineLimit = 2;
    t.centerAlignText();
    w.addSpacer();
    return w;
  }
  // accessoryRectangular: word on top, meaning underneath
  const t1 = w.addText(head);
  t1.font = new Font('Georgia-Bold', 17);
  t1.lineLimit = 1;
  t1.minimumScaleFactor = 0.6;
  const t2 = w.addText(meaning);
  t2.font = Font.systemFont(13);
  t2.lineLimit = 2;
  t2.textOpacity = 0.85;
  return w;
}

function buildWidget(word, family) {
  if (family && family.startsWith('accessory')) return buildLockScreen(word, family);
  const w = new ListWidget();
  const bg = new LinearGradient();
  bg.colors = [COLORS.bgTop, COLORS.bgBottom];
  bg.locations = [0, 1];
  bg.startPoint = new Point(0, 0);
  bg.endPoint = new Point(1, 1);
  w.backgroundGradient = bg;
  const small = family === 'small';
  w.setPadding(small ? 14 : 16, 16, small ? 14 : 16, 16);
  // iOS decides the exact moment; this asks for a new word roughly every 30 minutes.
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  // Header: MOTS · part of speech · gender
  const head = w.addStack();
  head.layoutHorizontally();
  head.centerAlignContent();
  const brand = head.addText('MOTS');
  brand.font = Font.semiboldSystemFont(10);
  brand.textColor = COLORS.faint;
  if (word && word.p && !small) {
    head.addSpacer(6);
    const pos = head.addText(word.p.toLowerCase());
    pos.font = Font.systemFont(10);
    pos.textColor = COLORS.faint;
  }
  head.addSpacer();
  const gk = word ? genderKey(word.g) : '';
  if (gk) {
    const tag = head.addStack();
    tag.setPadding(2, 6, 2, 6);
    tag.cornerRadius = 8;
    tag.backgroundColor = new Color({ m: '#6f95ff', f: '#ff7a86', mf: '#c69cff' }[gk], 0.18);
    const t = tag.addText(GENDER[gk]);
    t.font = Font.semiboldSystemFont(10);
    t.textColor = COLORS[gk];
  }

  w.addSpacer();

  if (!word) {
    const t = w.addText('Open Mots and tap “Update widget”.');
    t.font = Font.mediumSystemFont(14);
    t.textColor = COLORS.muted;
    w.url = MOTS_URL;
    w.addSpacer();
    return w;
  }

  const line = w.addStack();
  line.layoutHorizontally();
  line.bottomAlignContent();
  if (word.art) {
    const a = line.addText(word.art);
    a.font = new Font('Georgia', small ? 18 : 22);
    a.textColor = COLORS.faint;
    a.lineLimit = 1;
  }
  const big = line.addText(word.w);
  big.font = new Font('Georgia-Bold', small ? 24 : 30);
  big.textColor = COLORS.text;
  big.lineLimit = 1;
  big.minimumScaleFactor = 0.5;

  w.addSpacer(4);
  const meaning = w.addText((word.d && word.d[0]) || '');
  meaning.font = Font.systemFont(small ? 12 : 14);
  meaning.textColor = COLORS.muted;
  meaning.lineLimit = small ? 3 : 2;

  w.addSpacer();
  // Tapping the widget opens this script, which shows the full meaning.
  w.url = `scriptable:///run/${encodeURIComponent(Script.name())}?show=${encodeURIComponent(word.w)}`;
  return w;
}

async function showAlert(title, message, actions = ['OK']) {
  const a = new Alert();
  a.title = title;
  a.message = message;
  actions.forEach((x) => a.addAction(x));
  return a.present();
}

async function showWord(words, name) {
  const word = words.find((x) => x.w === name);
  if (!word) return;
  const head = `${word.art || ''}${word.w}`;
  const bits = [word.p, word.g && GENDER[genderKey(word.g)]].filter(Boolean).join(' · ');
  const defs = (word.d || []).map((d, i) => `${i + 1}. ${d}`).join('\n');
  const choice = await showAlert(head, `${bits}\n\n${defs}`, ['Hear it', 'Done']);
  if (choice === 0) {
    Speech.speak(head);
  }
}

// ---------- Run ----------
const params = args.queryParameters || {};

if (config.runsInWidget) {
  const data = loadData();
  Script.setWidget(buildWidget(data ? pickWord(data.words) : null, config.widgetFamily));
} else {
  const incoming = readClipboardData();
  const data = loadData();
  if (incoming) {
    fm.writeString(dataPath, JSON.stringify(incoming));
    await showAlert('Widget updated ✓', `${incoming.words.length} word${incoming.words.length === 1 ? '' : 's'} saved. Your widget will show one at random.`);
  } else if (params.show && data) {
    await showWord(data.words, params.show);
  } else if (params.import) {
    await showAlert('Nothing to import', 'In Mots, tap “Update widget” again, then come back here.');
  } else {
    // Run by hand in Scriptable: preview the widget.
    const preview = buildWidget(data ? pickWord(data.words) : null, 'medium');
    await preview.presentMedium();
  }
}
Script.complete();
