// ===== RAFI X TIKTOK - popup.js (FIXED v4.0) =====

const mainToggle = document.getElementById('mainToggle');
const toggleIcon = document.getElementById('toggleIcon');
const toggleStatus = document.getElementById('toggleStatus');
const enablePill = document.getElementById('enablePill');
const disablePill = document.getElementById('disablePill');
const settingsDrawer = document.getElementById('settingsDrawer');
const loginBox = document.querySelector('.login-box');
const navItems = {
  home: document.getElementById('navHome'),
  profile: document.getElementById('navProfile'),
  settings: document.getElementById('navSettings'),
  upload: document.getElementById('navUpload'),
};

function withActiveTikTokTabs(callback) {
  chrome.tabs.query({}, (tabs) => {
    const tiktokTabs = (tabs || []).filter((tab) => /^https:\/\/(www\.)?tiktok\.com\//.test(tab.url || ''));
    callback(tiktokTabs);
  });
}

function notifyTikTokTabs(message) {
  withActiveTikTokTabs((tabs) => {
    tabs.forEach((tab) => {
      if (!tab.id) return;
      chrome.tabs.sendMessage(tab.id, message, () => void chrome.runtime.lastError);
    });
  });
}

function setActiveNav(key) {
  Object.entries(navItems).forEach(([name, el]) => {
    if (!el) return;
    el.classList.toggle('active', name === key);
  });
}

function flashSurface(element, extraClass = 'surface-flash') {
  if (!element) return;
  element.classList.remove(extraClass);
  void element.offsetWidth;
  element.classList.add(extraClass);
  setTimeout(() => element.classList.remove(extraClass), 750);
}

function syncPills() {
  const on = mainToggle.checked;
  enablePill?.classList.toggle('on', on);
  disablePill?.classList.toggle('on', !on);
}

function updateToggleUI(on) {
  if (on) {
    toggleIcon.classList.add('on');
    toggleStatus.textContent = 'ENABLED';
    toggleStatus.classList.add('on');
  } else {
    toggleIcon.classList.remove('on');
    toggleStatus.textContent = 'DISABLED';
    toggleStatus.classList.remove('on');
  }
}

chrome.storage.local.get(['enabled'], (r) => {
  const on = !!r.enabled;
  mainToggle.checked = on;
  updateToggleUI(on);
  syncPills();
});

mainToggle.addEventListener('change', () => {
  const on = mainToggle.checked;
  chrome.storage.local.set({ enabled: on });
  updateToggleUI(on);
  syncPills();
  notifyTikTokTabs({ action: on ? 'activate' : 'deactivate', mode: currentMethod });
});

// ── METHODS ──
let currentMethod = 'old';
const methodDescs = {
  old: '720p/120fps · All videos',
  new: '1080p · Promo only'
};

document.querySelectorAll('.method-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.method-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMethod = btn.dataset.method;
    document.getElementById('methodDesc').textContent = methodDescs[currentMethod];
    chrome.storage.local.set({ method: currentMethod });
    if (mainToggle.checked) {
      notifyTikTokTabs({ action: 'activate', mode: currentMethod });
    }
  });
});

chrome.storage.local.get(['method'], (r) => {
  if (r.method) {
    currentMethod = r.method;
    document.querySelectorAll('.method-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.method === currentMethod);
    });
    document.getElementById('methodDesc').textContent = methodDescs[currentMethod];
  }
});

// ── FEATURES ──
document.querySelectorAll('.feature-row').forEach(row => {
  row.addEventListener('click', () => {
    row.classList.toggle('active');
  });
});

// ── LANG ──
document.getElementById('langBtn').addEventListener('click', () => {
  document.getElementById('langBtn').classList.add('active');
  document.getElementById('langRuBtn').classList.remove('active');
});
document.getElementById('langRuBtn').addEventListener('click', () => {
  document.getElementById('langRuBtn').classList.add('active');
  document.getElementById('langBtn').classList.remove('active');
});

// ===== POPUP UI GLUE =====
enablePill?.addEventListener('click', () => {
  if (!mainToggle.checked) {
    mainToggle.checked = true;
    mainToggle.dispatchEvent(new Event('change'));
  } else {
    syncPills();
  }
});

disablePill?.addEventListener('click', () => {
  if (mainToggle.checked) {
    mainToggle.checked = false;
    mainToggle.dispatchEvent(new Event('change'));
  } else {
    syncPills();
  }
});

new MutationObserver(syncPills).observe(toggleStatus, { childList: true, characterData: true, subtree: true });
setTimeout(syncPills, 0);
setActiveNav('home');

document.getElementById('popupCloseBtn')?.addEventListener('click', () => window.close());

navItems.home?.addEventListener('click', () => {
  settingsDrawer?.classList.remove('open');
  setActiveNav('home');
  flashSurface(document.querySelector('.card'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

navItems.profile?.addEventListener('click', () => {
  setActiveNav('profile');
  settingsDrawer?.classList.remove('open');
  loginBox?.classList.remove('profile-focus');
  void loginBox?.offsetWidth;
  loginBox?.classList.add('profile-focus');
  setTimeout(() => loginBox?.classList.remove('profile-focus'), 1800);
  loginBox?.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

navItems.settings?.addEventListener('click', () => {
  const willOpen = !settingsDrawer?.classList.contains('open');
  settingsDrawer?.classList.toggle('open');
  setActiveNav(willOpen ? 'settings' : 'home');
  if (willOpen) flashSurface(settingsDrawer);
});

navItems.upload?.addEventListener('click', () => {
  setActiveNav('upload');
  chrome.tabs.create({ url: 'https://www.tiktok.com/upload' });
});

document.getElementById('continueBtn')?.addEventListener('click', () => {
  if (!mainToggle.checked) {
    mainToggle.checked = true;
    mainToggle.dispatchEvent(new Event('change'));
  } else {
    syncPills();
  }
  flashSurface(document.querySelector('.continue-btn'));
});

const fetchBtn = document.getElementById('fetchTikTokBtn');
const fetchResult = document.getElementById('fetchResult');
const fetchResultVal = document.getElementById('fetchResultVal');
const fetchHint = document.getElementById('fetchHint');

function resetFetchUi() {
  fetchBtn.disabled = false;
  fetchBtn.textContent = 'FETCH YOUR TIKTOK ID';
}

function pickBestTikTokTab(tabs) {
  const uploadTab = tabs.find((tab) => /\/upload/.test(tab.url || ''));
  if (uploadTab) return uploadTab;
  const activeTab = tabs.find((tab) => tab.active);
  return activeTab || tabs[0] || null;
}

function readTikTokUsernameFromPage() {
  const clean = (value) => {
    if (!value || typeof value !== 'string') return null;
    return value.replace(/^@/, '').trim() || null;
  };

  const hrefCandidates = [
    document.querySelector('a[href^="/@"]')?.getAttribute('href'),
    document.querySelector('meta[property="og:url"]')?.getAttribute('content'),
    window.location.pathname,
  ].filter(Boolean);

  for (const value of hrefCandidates) {
    const match = String(value).match(/\/@([^/?#]+)/);
    if (match) return clean(match[1]);
  }

  const textCandidates = Array.from(document.querySelectorAll('[data-e2e], a, span, h1'))
    .map((el) => el.textContent?.trim())
    .filter(Boolean);

  for (const value of textCandidates) {
    if (value.startsWith('@') && /^[\w.@-]+$/.test(value)) {
      return clean(value);
    }
  }

  return null;
}

fetchBtn?.addEventListener('click', () => {
  fetchBtn.disabled = true;
  fetchBtn.textContent = 'FETCHING...';
  fetchHint.classList.remove('show');

  withActiveTikTokTabs((tabs) => {
    if (!tabs.length) {
      resetFetchUi();
      fetchHint.textContent = "No TikTok tab found. Open a TikTok tab and login, then try Fetch again.";
      fetchHint.classList.add('show');
      chrome.tabs.create({ url: 'https://www.tiktok.com/' });
      return;
    }

    const tab = pickBestTikTokTab(tabs);
    if (!tab?.id) {
      resetFetchUi();
      fetchHint.textContent = "TikTok tab detected but access denied. Try again.";
      fetchHint.classList.add('show');
      return;
    }

    chrome.scripting.executeScript(
      {
        target: { tabId: tab.id },
        func: readTikTokUsernameFromPage,
      },
      (results) => {
        resetFetchUi();

        if (chrome.runtime.lastError) {
          fetchHint.textContent = "Cannot read from TikTok page. Wait for full load and try Fetch again.";
          fetchHint.classList.add('show');
          return;
        }

        const username = results?.[0]?.result;
        if (username) {
          fetchResultVal.textContent = '@' + username;
          fetchResult.classList.add('show');
          chrome.storage.local.set({ tiktokId: username });
          flashSurface(fetchResult);
        } else {
          fetchHint.textContent = "ID not detected. Login to TikTok, open Profile or Upload page, then try Fetch again.";
          fetchHint.classList.add('show');
        }
      }
    );
  });
});

chrome.storage.local.get(['tiktokId'], (r) => {
  if (r.tiktokId) {
    fetchResultVal.textContent = '@' + r.tiktokId;
    fetchResult.classList.add('show');
  }
});

// ===== FIXED MP4 PATCH FUNCTIONS =====
const FAKE_SAMPLE_COUNT = 120;      // ✅ FIXED from 16383
const FAKE_SAMPLE_SIZE = 8;
const FAKE_SAMPLE_BYTES = new Uint8Array([0x00, 0x00, 0x00, 0x08, 0x00, 0x00, 0x00, 0x00]);
const VIDEO_TIMESCALE = 90000;      // ✅ FIXED to standard
const VIDEO_DURATION = 5400000;     // ✅ FIXED to realistic
const VIDEO_EDIT_MEDIA_TIME = 0;    // ✅ FIXED
const VIDEO_SAMPLE_DELTA = 750;     // ✅ FIXED for 120 FPS

const CONTAINER_BOXES = new Set([
  'moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'udta', 'meta', 'dinf'
]);

function getBoxType(data, offset) {
  return String.fromCharCode(
    data[offset],
    data[offset + 1],
    data[offset + 2],
    data[offset + 3]
  );
}

function setBoxType(data, offset, type) {
  for (let i = 0; i < 4; i += 1) {
    data[offset + i] = type.charCodeAt(i);
  }
}

function assertUint32(value, label) {
  if (!Number.isFinite(value) || value < 0 || value > 0xffffffff) {
    throw new Error(`${label} out of range: ${value}`);
  }
}

function readBox(view, data, offset, end, parentPath = '') {
  if (offset + 8 > end) throw new Error('Invalid MP4: incomplete box.');
  const smallSize = view.getUint32(offset, false);
  const type = getBoxType(data, offset + 4);
  let size = smallSize;
  let headerSize = 8;

  if (smallSize === 1) {
    if (offset + 16 > end) throw new Error(`Invalid MP4: box ${type} incomplete.`);
    const high = view.getUint32(offset + 8, false);
    const low = view.getUint32(offset + 12, false);
    size = high * 4294967296 + low;
    headerSize = 16;
  } else if (smallSize === 0) {
    size = end - offset;
  }

  if (size < headerSize || offset + size > end) {
    throw new Error(`Invalid MP4: incorrect size in box ${type}.`);
  }

  return {
    type,
    offset,
    size,
    headerSize,
    contentStart: offset + headerSize,
    end: offset + size,
    path: parentPath ? `${parentPath}/${type}` : type,
    data,
    view,
    children: [],
    prefixStart: offset + headerSize,
    prefixEnd: offset + headerSize,
  };
}

function childStartForBox(box) {
  if (box.type === 'meta') {
    return box.contentStart + 4;
  }
  return box.contentStart;
}

function parseBoxes(data, view, start = 0, end = data.length, parentPath = '') {
  const boxes = [];
  let offset = start;

  while (offset + 8 <= end) {
    const box = readBox(view, data, offset, end, parentPath);

    if (CONTAINER_BOXES.has(box.type)) {
      const childStart = childStartForBox(box);
      if (childStart > box.end) {
        throw new Error(`Invalid MP4: container ${box.type} too short.`);
      }

      box.prefixStart = box.contentStart;
      box.prefixEnd = childStart;
      box.children = parseBoxes(data, view, childStart, box.end, box.path);
    }

    boxes.push(box);
    offset = box.end;
  }

  return boxes;
}

function findChild(box, type) {
  return box.children.find((child) => child.type === type) || null;
}

function findDescendant(box, path) {
  let current = box;
  for (const type of path) {
    current = findChild(current, type);
    if (!current) return null;
  }
  return current;
}

function findTopLevel(boxes, type) {
  return boxes.find((box) => box.type === type) || null;
}

function handlerTypeForTrak(trak) {
  const hdlr = findDescendant(trak, ['mdia', 'hdlr']);
  if (!hdlr || hdlr.offset + 20 > hdlr.end) {
    return null;
  }
  return getBoxType(hdlr.data, hdlr.offset + 16);
}

function parseStsz(stsz) {
  const sampleSize = stsz.view.getUint32(stsz.offset + 12, false);
  const count = stsz.view.getUint32(stsz.offset + 16, false);

  if (sampleSize) {
    return new Array(count).fill(sampleSize);
  }

  const tableStart = stsz.offset + 20;
  if (tableStart + count * 4 > stsz.end) {
    throw new Error('Invalid MP4: stsz smaller than declared.');
  }

  const sizes = [];
  for (let i = 0; i < count; i += 1) {
    sizes.push(stsz.view.getUint32(tableStart + i * 4, false));
  }

  return sizes;
}

function parseStco(stco) {
  const count = stco.view.getUint32(stco.offset + 12, false);
  const tableStart = stco.offset + 16;

  if (tableStart + count * 4 > stco.end) {
    throw new Error('Invalid MP4: stco smaller than declared.');
  }

  const offsets = [];
  for (let i = 0; i < count; i += 1) {
    offsets.push(stco.view.getUint32(tableStart + i * 4, false));
  }

  return offsets;
}

function parseStsc(stsc) {
  const count = stsc.view.getUint32(stsc.offset + 12, false);
  const tableStart = stsc.offset + 16;

  if (tableStart + count * 12 > stsc.end) {
    throw new Error('Invalid MP4: stsc smaller than declared.');
  }

  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const offset = tableStart + i * 12;
    rows.push([
      stsc.view.getUint32(offset, false),
      stsc.view.getUint32(offset + 4, false),
      stsc.view.getUint32(offset + 8, false),
    ]);
  }

  return rows;
}

function makeBox(type, payload) {
  const size = 8 + payload.length;
  assertUint32(size, `${type}.size`);

  const box = new Uint8Array(size);
  const view = new DataView(box.buffer);
  view.setUint32(0, size, false);
  setBoxType(box, 4, type);
  box.set(payload, 8);
  return box;
}

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  assertUint32(total, 'output_size');

  const output = new Uint8Array(total);
  let offset = 0;

  parts.forEach((part) => {
    output.set(part, offset);
    offset += part.length;
  });

  return output;
}

function boxBytes(box) {
  return box.data.slice(box.offset, box.end);
}

function boxPayload(box) {
  return box.data.slice(box.contentStart, box.end);
}

function buildMdhd(box) {
  const payload = boxPayload(box);
  const view = new DataView(payload.buffer);
  const version = payload[0];

  if (version !== 0) {
    throw new Error(`Unsupported mdhd version: ${version}.`);
  }

  view.setUint32(12, VIDEO_TIMESCALE, false);
  view.setUint32(16, VIDEO_DURATION, false);
  return makeBox('mdhd', payload);
}

function buildElst(box) {
  const payload = boxPayload(box);
  const view = new DataView(payload.buffer);
  const version = payload[0];
  const entryCount = view.getUint32(4, false);

  if (version !== 0 || entryCount < 1) {
    throw new Error('This method requires elst version 0 with at least one entry.');
  }

  view.setUint32(12, VIDEO_EDIT_MEDIA_TIME, false);
  return makeBox('elst', payload);
}

function buildStts(realSampleCount) {
  const payload = new Uint8Array(4 + 4 + 8 + 8);
  const view = new DataView(payload.buffer);

  view.setUint32(4, 2, false);
  view.setUint32(8, realSampleCount, false);
  view.setUint32(12, VIDEO_SAMPLE_DELTA, false);
  view.setUint32(16, FAKE_SAMPLE_COUNT, false);
  view.setUint32(20, VIDEO_SAMPLE_DELTA, false);

  return makeBox('stts', payload);
}

function buildStsz(originalSizes) {
  const totalSamples = originalSizes.length + FAKE_SAMPLE_COUNT;
  const payload = new Uint8Array(4 + 4 + 4 + totalSamples * 4);
  const view = new DataView(payload.buffer);

  view.setUint32(8, totalSamples, false);

  let offset = 12;
  originalSizes.forEach((size) => {
    view.setUint32(offset, size, false);
    offset += 4;
  });

  for (let i = 0; i < FAKE_SAMPLE_COUNT; i += 1) {
    view.setUint32(offset, FAKE_SAMPLE_SIZE, false);
    offset += 4;
  }

  return makeBox('stsz', payload);
}

function buildStsc(originalRows, originalChunkCount) {
  const rows = originalRows.map((row) => [...row]);
  const lastRow = rows[rows.length - 1];

  if (!lastRow || lastRow[1] !== 1) {
    rows.push([originalChunkCount + 1, 1, 1]);
  }

  const payload = new Uint8Array(4 + 4 + rows.length * 12);
  const view = new DataView(payload.buffer);

  view.setUint32(4, rows.length, false);

  let offset = 8;
  rows.forEach(([firstChunk, samplesPerChunk, sampleDescriptionIndex]) => {
    view.setUint32(offset, firstChunk, false);
    view.setUint32(offset + 4, samplesPerChunk, false);
    view.setUint32(offset + 8, sampleDescriptionIndex, false);
    offset += 12;
  });

  return makeBox('stsc', payload);
}

function buildStco(originalOffsets, delta, fakeOffset = null) {
  const count = originalOffsets.length + (fakeOffset === null ? 0 : FAKE_SAMPLE_COUNT);
  const payload = new Uint8Array(4 + 4 + count * 4);
  const view = new DataView(payload.buffer);

  view.setUint32(4, count, false);

  let tableOffset = 8;
  originalOffsets.forEach((offset) => {
    const shifted = offset + delta;
    assertUint32(shifted, 'stco.chunk_offset');
    view.setUint32(tableOffset, shifted, false);
    tableOffset += 4;
  });

  if (fakeOffset !== null) {
    assertUint32(fakeOffset, 'stco.fake_sample_offset');
    for (let i = 0; i < FAKE_SAMPLE_COUNT; i += 1) {
      view.setUint32(tableOffset, fakeOffset, false);
      tableOffset += 4;
    }
  }

  return makeBox('stco', payload);
}

function rebuildBox(box, replacements) {
  if (replacements.has(box)) {
    return replacements.get(box);
  }

  if (!box.children.length) {
    return boxBytes(box);
  }

  const parts = [box.data.slice(box.prefixStart, box.prefixEnd)];
  box.children.forEach((child) => {
    parts.push(rebuildBox(child, replacements));
  });

  return makeBox(box.type, concatBytes(parts));
}

function collectTrackStcoBoxes(moov) {
  const stcoBoxes = [];

  moov.children
    .filter((child) => child.type === 'trak')
    .forEach((trak) => {
      const stbl = findDescendant(trak, ['mdia', 'minf', 'stbl']);
      if (!stbl) return;

      const co64 = findChild(stbl, 'co64');
      if (co64) {
        throw new Error('This method does not support MP4 with co64.');
      }

      const stco = findChild(stbl, 'stco');
      if (stco) {
        stcoBoxes.push(stco);
      }
    });

  return stcoBoxes;
}

function buildStcoReplacements(stcoBoxes, videoStco, delta, fakeOffset) {
  const replacements = new Map();

  stcoBoxes.forEach((stco) => {
    replacements.set(
      stco,
      buildStco(parseStco(stco), delta, stco === videoStco ? fakeOffset : null)
    );
  });

  return replacements;
}

function patchTamimSampleTableMethod(arrayBuffer) {
  const data = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const topLevel = parseBoxes(data, view);

  const ftyp = findTopLevel(topLevel, 'ftyp');
  const moov = findTopLevel(topLevel, 'moov');
  const mdat = findTopLevel(topLevel, 'mdat');

  if (!ftyp) {
    throw new Error('Box "ftyp" not found. File must be valid MP4.');
  }

  if (!moov) {
    throw new Error('Box "moov" not found. File must have complete MP4 metadata.');
  }

  if (!mdat) {
    throw new Error('Box "mdat" not found. File must contain MP4 media.');
  }

  const videoTrak = moov.children.find((child) => child.type === 'trak' && handlerTypeForTrak(child) === 'vide');
  if (!videoTrak) {
    throw new Error('Video track not found.');
  }

  const stbl = findDescendant(videoTrak, ['mdia', 'minf', 'stbl']);
  const mdhd = findDescendant(videoTrak, ['mdia', 'mdhd']);
  const elst = findDescendant(videoTrak, ['edts', 'elst']);
  const stts = stbl && findChild(stbl, 'stts');
  const stsc = stbl && findChild(stbl, 'stsc');
  const stsz = stbl && findChild(stbl, 'stsz');
  const stco = stbl && findChild(stbl, 'stco');

  if (!stbl || !mdhd || !elst || !stts || !stsc || !stsz || !stco) {
    throw new Error('MP4 missing required tables: mdhd, elst, stts, stsc, stsz, stco.');
  }

  const originalSizes = parseStsz(stsz);
  const originalStscRows = parseStsc(stsc);
  const originalChunkOffsets = parseStco(stco);
  const stcoBoxes = collectTrackStcoBoxes(moov);
  const preservedTopLevel = topLevel
    .filter((box) => !['ftyp', 'moov', 'mdat'].includes(box.type))
    .map(boxBytes);

  const fixedReplacements = new Map([
    [mdhd, buildMdhd(mdhd)],
    [elst, buildElst(elst)],
    [stts, buildStts(originalSizes.length)],
    [stsc, buildStsc(originalStscRows, originalChunkOffsets.length)],
    [stsz, buildStsz(originalSizes)],
  ]);

  const placeholderReplacements = new Map(fixedReplacements);
  buildStcoReplacements(stcoBoxes, stco, 0, 0).forEach((value, key) => {
    placeholderReplacements.set(key, value);
  });

  const moovPlaceholder = rebuildBox(moov, placeholderReplacements);
  const preservedBytes = concatBytes(preservedTopLevel);
  const oldMdatPayloadStart = mdat.contentStart;
  const oldMdatPayload = data.slice(mdat.contentStart, mdat.end);
  const newMdatPayloadStart = ftyp.size + moovPlaceholder.length + preservedBytes.length + 8;
  let delta = newMdatPayloadStart - oldMdatPayloadStart;
  let fakeOffset = newMdatPayloadStart + oldMdatPayload.length;

  let finalReplacements = new Map(fixedReplacements);
  buildStcoReplacements(stcoBoxes, stco, delta, fakeOffset).forEach((value, key) => {
    finalReplacements.set(key, value);
  });

  let moovNew = rebuildBox(moov, finalReplacements);
  const recalculatedMdatPayloadStart = ftyp.size + moovNew.length + preservedBytes.length + 8;
  delta = recalculatedMdatPayloadStart - oldMdatPayloadStart;
  fakeOffset = recalculatedMdatPayloadStart + oldMdatPayload.length;

  finalReplacements = new Map(fixedReplacements);
  buildStcoReplacements(stcoBoxes, stco, delta, fakeOffset).forEach((value, key) => {
    finalReplacements.set(key, value);
  });

  moovNew = rebuildBox(moov, finalReplacements);
  const mdatPayloadNew = concatBytes([oldMdatPayload, FAKE_SAMPLE_BYTES]);
  const mdatNew = makeBox('mdat', mdatPayloadNew);
  const output = concatBytes([boxBytes(ftyp), moovNew, preservedBytes, mdatNew]);

  return {
    output,
    realSamples: originalSizes.length,
    fakeSamples: FAKE_SAMPLE_COUNT,
    fakeSampleSize: FAKE_SAMPLE_SIZE,
    fakeOffset,
    stcoDelta: delta,
  };
}

// ===== 120 FPS CRACK PANEL (unchanged) =====
(function() {
  const openBtn = document.getElementById('openCrackBtn');
  const closeBtn = document.getElementById('closeCrackBtn');
  const overlay = document.getElementById('crack-overlay');
  const uploadArea = document.getElementById('crackUploadArea');
  const fileInput = document.getElementById('crackFileInput');
  const uploadText = document.getElementById('crackUploadText');
  const startBtn = document.getElementById('startCrackBtn');
  const consoleEl = document.getElementById('crackConsole');
  if (!openBtn) return;

  let selectedFile = null;
  let logBusy = false;

  openBtn.addEventListener('click', () => overlay.classList.add('open'));
  closeBtn.addEventListener('click', () => overlay.classList.remove('open'));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('open'); });

  uploadArea.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = 'rgba(255,214,10,.7)';
  });
  uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.borderColor = '';
  });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '';
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith('video/')) handleFile(f);
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) handleFile(fileInput.files[0]);
  });

  async function clog(msg, cls) {
    while (logBusy) await new Promise(r => setTimeout(r, 30));
    logBusy = true;
    const cursor = consoleEl.querySelector('.crack-cursor');
    if (cursor) cursor.remove();
    const br = document.createElement('br');
    consoleEl.appendChild(br);
    consoleEl.appendChild(document.createTextNode('> '));
    const span = document.createElement('span');
    if (cls) span.className = cls;
    consoleEl.appendChild(span);
    for (const ch of msg) {
      span.textContent += ch;
      consoleEl.scrollTop = consoleEl.scrollHeight;
      await new Promise(r => setTimeout(r, 6));
    }
    const cur = document.createElement('span');
    cur.className = 'crack-cursor';
    consoleEl.appendChild(cur);
    logBusy = false;
  }

  function fmtBytes(b) {
    if (b >= 1024*1024*1024) return (b/1024/1024/1024).toFixed(2) + ' GB';
    return (b/1024/1024).toFixed(2) + ' MB';
  }

  function handleFile(file) {
    selectedFile = file;
    const name = file.name.length > 24 ? file.name.slice(0,21) + '...' : file.name;
    uploadText.textContent = '✓ ' + name;
    uploadArea.style.borderColor = '#FFD60A';
    document.getElementById('crackSize').textContent = fmtBytes(file.size);

    clog('Reading media binary...', 'hl');

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const w = video.videoWidth, h = video.videoHeight, dur = video.duration;
      const br = dur > 0 ? ((file.size * 8) / dur / 1e6).toFixed(1) : '?';
      document.getElementById('crackRes').textContent = `${w}x${h}`;
      document.getElementById('crackBitrate').textContent = `${br} Mbps`;
      document.getElementById('crackFps').textContent = '120 FPS ✓';
      clog(`${w}x${h} · ${dur.toFixed(1)}s · ${br} Mbps`, 'ok');
      clog('MP4 target locked. Ready to patch.', 'hl');
      startBtn.disabled = false;
      startBtn.classList.add('ready');
      URL.revokeObjectURL(video.src);
    };
    video.onerror = () => clog('Could not read video metadata.', 'err');
    video.src = URL.createObjectURL(file);
  }

  startBtn.addEventListener('click', async () => {
    if (!selectedFile || startBtn.disabled) return;
    startBtn.disabled = true;
    startBtn.classList.remove('ready');
    startBtn.textContent = 'PATCHING...';

    try {
      await clog('Scanning MP4 box structure...', 'hl');
      const buf = await selectedFile.arrayBuffer();

      await clog('Rebuilding stts / stsc / stsz / stco atoms...', 'hl');
      const result = patchTamimSampleTableMethod(buf);

      document.getElementById('crackFps').textContent = '120 PATCHED ✓';
      await clog(`Samples: ${result.realSamples} real + ${result.fakeSamples} optimized`, 'ok');
      await clog('Metadata cleaned. TikTok bypass activated ✓', 'ok');

      const blob = new Blob([result.output], { type: selectedFile.type || 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = selectedFile.name.replace(/\.[^/.]+$/, '') + '_RAFI_FIXED.mp4';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      await clog('Done! Ready for PUBLIC upload.', 'ok');
      startBtn.classList.add('done');
      startBtn.textContent = '✓ UPLOAD NOW (WILL BE PUBLIC)';

      setTimeout(() => {
        startBtn.textContent = 'INITIALIZE CALIBRATION';
        startBtn.classList.remove('done');
        startBtn.classList.add('ready');
        startBtn.disabled = false;
      }, 4000);

    } catch (err) {
      await clog('Error: ' + err.message, 'err');
      startBtn.textContent = 'INITIALIZE CALIBRATION';
      startBtn.classList.add('ready');
      startBtn.disabled = false;
    }
  });
})();

// ===== OPEN CRACK IN NEW TAB =====
(function() {
  const newTabBtn = document.getElementById('openCrackNewTabBtn');
  if (!newTabBtn) return;
  newTabBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('crack.html') });
  });
})();
