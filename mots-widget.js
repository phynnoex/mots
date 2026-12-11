// Mots Widget — for the free Scriptable app (iPhone).
// Shows a random French word from your Mots history, with its gender in a capsule underneath.
// Works on the Lock Screen and the Home Screen.
// Name this script exactly: Mots Widget
// Words arrive from Mots: open Mots and tap "Update widget".

const DATA_TYPE = 'mots-widget-v1';
const MOTS_URL = 'https://phynnoex.github.io/mots/';
const fm = FileManager.local();
const dataPath = fm.joinPath(fm.documentsDirectory(), 'mots-words.json');
const lastPath = fm.joinPath(fm.documentsDirectory(), 'mots-last.txt');

const WHITE = Color.white();
// Capsule label: gender for nouns, otherwise the word type (verb, adj…)
const GENDER_LABEL = { m: 'masc', f: 'fem', mf: 'm/f' };
const POS_LABEL = { verb: 'verb', adjective: 'adj', adverb: 'adv', pronoun: 'pron', preposition: 'prep', conjunction: 'conj', interjection: 'interj', determiner: 'det', article: 'art', numeral: 'num', phrase: 'phrase', 'proper noun': 'name', noun: 'noun' };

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
  if (!words || !words.length) return null;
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

function capsuleLabel(word) {
  const gk = genderKey(word.g);
  if (gk) return GENDER_LABEL[gk];
  const pos = (word.p || '').toLowerCase();
  return POS_LABEL[pos] || pos;
}

// Sizes per widget type: [word size, capsule text size, padding]
const SIZES = {
  accessoryRectangular: [26, 12, 0],
  small: [30, 13, 16],
  medium: [40, 14, 20],
  large: [48, 16, 24],
  extraLarge: [56, 18, 28],
};

function addCapsule(parent, label, textSize) {
  const row = parent.addStack();
  row.layoutHorizontally();
  const cap = row.addStack();
  cap.setPadding(Math.round(textSize * 0.2), Math.round(textSize * 0.75), Math.round(textSize * 0.25), Math.round(textSize * 0.75));
  cap.cornerRadius = Math.round(textSize);
  cap.backgroundColor = new Color('#ffffff', 0.32);
  const t = cap.addText(label);
  t.font = Font.systemFont(textSize);
  t.textColor = WHITE;
  t.lineLimit = 1;
  row.addSpacer();
}

function buildWidget(word, family) {
  const w = new ListWidget();
  // iOS decides the exact moment; this asks for a new word roughly every 30 minutes.
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
  w.url = word
    ? `scriptable:///run/${encodeURIComponent(Script.name())}?show=${encodeURIComponent(word.w)}`
    : MOTS_URL;

  // One line above the clock on the Lock Screen
  if (family === 'accessoryInline') {
    w.addText(word ? `${word.w} · ${capsuleLabel(word)}` : 'Mots: tap Update widget');
    return w;
  }

  // Small circle on the Lock Screen: just the word
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    w.addSpacer();
    const t = w.addText(word ? word.w : 'Mots');
    t.font = Font.mediumSystemFont(14);
    t.textColor = WHITE;
    t.minimumScaleFactor = 0.4;
    t.lineLimit = 2;
    t.centerAlignText();
    w.addSpacer();
    return w;
  }

  const [wordSize, capSize, pad] = SIZES[family] || SIZES.medium;
  if (!family || !family.startsWith('accessory')) {
    // Home Screen: plain dark background; iPhone's Clear/Tinted styles turn it see-through.
    w.backgroundColor = new Color('#000000', 0.9);
    w.setPadding(pad, pad + 2, pad, pad);
  }

  w.addSpacer();
  if (!word) {
    const t = w.addText('Open Mots and tap “Update widget”.');
    t.font = Font.systemFont(capSize + 1);
    t.textColor = WHITE;
    w.addSpacer();
    return w;
  }
  const t = w.addText(word.w);
  t.font = Font.systemFont(wordSize);
  t.textColor = WHITE;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.4;
  w.addSpacer(Math.round(wordSize * 0.18));
  const label = capsuleLabel(word);
  if (label) addCapsule(w, label, capSize);
  w.addSpacer();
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
  const gk = genderKey(word.g);
  const bits = [word.p, gk && { m: 'masculine', f: 'feminine', mf: 'masc. or fem.' }[gk]].filter(Boolean).join(' · ');
  const defs = (word.d || []).map((d, i) => `${i + 1}. ${d}`).join('\n');
  const choice = await showAlert(head, `${bits}\n\n${defs}`, ['Hear it', 'Done']);
  if (choice === 0) Speech.speak(head);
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
    const preview = buildWidget(data ? pickWord(data.words) : null, 'small');
    await preview.presentSmall();
  }
}
Script.complete();
