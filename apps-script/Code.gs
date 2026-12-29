/**
 * รับใบสมัครจากเว็บ หลังจอ Comsci เขียนลงชีตนี้ และเก็บรูปใน Google Drive ของเจ้าของชีต
 * วิธีติดตั้งอยู่ใน apps-script/README.md
 * ใช้ได้ทั้งบัญชี Gmail ส่วนตัวและบัญชีของค่าย ย้ายบัญชีเมื่อไรก็ติดตั้งใหม่ตามขั้นตอนเดิม
 */

const MAIN_TAB = 'ใบสมัคร';
const HEALTH_TAB = 'สุขภาพ';
const FOLDER_NAME = 'รูปผู้สมัคร หลังจอ Comsci';
const DOC_FOLDER_NAME = 'เอกสารผู้สมัคร หลังจอ Comsci';
const UPLOAD_FOLDER = 'กำลังอัปโหลด';
const MAX_DOC_BYTES = 10 * 1024 * 1024;
const TZ = 'Asia/Bangkok';
const ID_PREFIX = 'LJ';
const MAIN_BASE = ['เลขที่', 'อีเมล', 'ชื่อบัญชี Google', 'ส่งครั้งแรก', 'แก้ไขล่าสุด'];
const HEALTH_BASE = ['เลขที่', 'อีเมล', 'แก้ไขล่าสุด'];
const USERS_TAB = 'ผู้ใช้';
const DELETED_TAB = 'ลบแล้ว';
const HEALTH_DELETED_TAB = 'สุขภาพ (ลบแล้ว)';
const LOG_TAB = 'ประวัติการแก้ไข';
const DELETED_FOLDER = 'ลบแล้ว';
const USERS_BASE = ['รหัสผู้ใช้', 'อีเมล', 'ชื่อ', 'บทบาท', 'เข้าครั้งแรก', 'เข้าล่าสุด'];
const LOG_BASE = ['เวลา', 'ผู้ทำ', 'บทบาท', 'การกระทำ', 'เลขที่', 'รายละเอียด'];
const COL = {
  status: 'ระบบ: สถานะ',
  score: 'ระบบ: คะแนน',
  notes: 'ระบบ: ความเห็นผู้คัดเลือก',
  rank: 'ระบบ: ลำดับสำรอง',
  answer: 'ระบบ: ตอบรับสิทธิ์',
  answerAt: 'ระบบ: ตอบรับเมื่อ',
  confirmBy: 'ระบบ: ยืนยันภายใน',
  deletedAt: 'ระบบ: ลบเมื่อ',
  deletedBy: 'ระบบ: ลบโดย',
};
const STATUS_TEXT = { pending: 'รอตรวจ', reviewing: 'กำลังพิจารณา', accepted: 'ผ่านการคัดเลือก', waitlist: 'สำรอง', rejected: 'ไม่ผ่านการคัดเลือก' };
const ANSWER_TEXT = { confirmed: 'ยืนยันสิทธิ์', declined: 'สละสิทธิ์', expired: 'หมดเวลายืนยัน' };
const ROLES = ['applicant', 'reader', 'selector', 'admin'];
const STAFF = ['reader', 'selector', 'admin'];
const DEFAULT_SETTINGS = { open: true, closeAt: '', announce: false, confirmBy: '' };

/** กด Run ฟังก์ชันนี้ครั้งแรกครั้งเดียว: ขอสิทธิ์ สร้างแท็บ สร้างโฟลเดอร์รูป และสร้างรหัสลับ */
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  const book = SpreadsheetApp.getActive();
  tab_(book, MAIN_TAB, MAIN_BASE);
  tab_(healthBook_(book), HEALTH_TAB, HEALTH_BASE);
  tab_(book, USERS_TAB, USERS_BASE);
  tab_(book, DELETED_TAB, MAIN_BASE);
  tab_(healthBook_(book), HEALTH_DELETED_TAB, HEALTH_BASE);
  tab_(book, LOG_TAB, LOG_BASE);
  protectTabs_(book);
  folder_();
  docFolder_();
  Logger.log('APPS_SCRIPT_SECRET = ' + props.getProperty('SECRET'));
}

function doGet() {
  return ContentService.createTextOutput('ok');
}

function doPost(e) {
  let res;
  try {
    const req = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || req.secret !== secret) res = { ok: false, error: 'forbidden' };
    else if (req.action === 'status') res = status_(String(req.email));
    else if (req.action === 'submit') res = submit_(req);
    else if (req.action === 'upload') res = upload_(req);
    else if (req.action === 'answers') res = answers_(req);
    else if (req.action === 'confirm') res = confirm_(req);
    else if (req.action === 'login') res = login_(req);
    else if (ADMIN_ACTIONS[req.action]) res = admin_(req);
    else res = { ok: false, error: 'unknown_action' };
  } catch (err) {
    res = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function status_(email) {
  const sheet = tab_(SpreadsheetApp.getActive(), MAIN_TAB, MAIN_BASE);
  const row = findRow_(sheet, email);
  const settings = settings_();
  const open = isOpen_(settings);
  if (!row) return { ok: true, submitted: false, open: open, closeAt: settings.closeAt, canEdit: open };
  const head = header_(sheet);
  const values = sheet.getRange(row, 1, 1, head.length).getDisplayValues()[0];
  const record = toObject_(head, values);
  return {
    ok: true, submitted: true, id: values[head.indexOf('เลขที่')], at: values[head.indexOf('แก้ไขล่าสุด')],
    open: open, closeAt: settings.closeAt, canEdit: editable_(record, settings), result: result_(record, settings),
  };
}

/** ส่งซ้ำด้วยอีเมลเดิม = แทนที่ฉบับเดิม เลขที่ใบสมัครคงเดิม */
function submit_(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const book = SpreadsheetApp.getActive();
    const main = tab_(book, MAIN_TAB, MAIN_BASE);
    const now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
    const head = header_(main);
    let row = findRow_(main, req.email);
    const existed = row > 0;
    const settings = settings_();
    if (!isOpen_(settings)) fail_('closed');
    const before = existed ? readRow_(main, row) : {};
    if (existed && !editable_(before, settings)) fail_('locked');
    if (existed && 'base' in req && req.base !== before['แก้ไขล่าสุด']) fail_('stale');
    if (req.keepPhoto && !req.photo && !before[req.keepPhoto]) fail_('photo_missing');
    (req.files || []).forEach(function (f) { if (f.keep && !before[f.label]) fail_('file_missing'); });
    (req.files || []).forEach(function (f) { if (f.upload) joinParts_(req.email, f); });
    let id;
    let first;
    if (existed) {
      id = main.getRange(row, head.indexOf('เลขที่') + 1).getDisplayValue();
      first = main.getRange(row, head.indexOf('ส่งครั้งแรก') + 1).getDisplayValue();
    } else {
      id = nextId_();
      first = now;
      row = main.getLastRow() + 1;
    }

    const record = { 'เลขที่': id, 'อีเมล': req.email, 'ชื่อบัญชี Google': req.name || '', 'ส่งครั้งแรก': first, 'แก้ไขล่าสุด': now };
    req.fields.filter(function (f) { return !f.sensitive; }).forEach(function (f) { record[f.label] = f.value; });
    if (req.photo) record[req.photo.label] = savePhoto_(id, req.photo.data);
    (req.files || []).forEach(function (f) { if (!f.keep) record[f.label] = f.data ? saveDoc_(id, f) : ''; });
    req.consents.forEach(function (c) { record[c.label] = c.given ? 'ใช่' : 'ไม่'; });
    writeRow_(main, row, record);

    const health = req.fields.filter(function (f) { return f.sensitive; });
    let healthChanged = [];
    if (health.length) {
      const sheet = tab_(healthBook_(book), HEALTH_TAB, HEALTH_BASE);
      const h = { 'เลขที่': id, 'อีเมล': req.email, 'แก้ไขล่าสุด': now };
      health.forEach(function (f) { h[f.label] = f.value; });
      const healthRow = findRow_(sheet, req.email);
      const old = healthRow ? readRow_(sheet, healthRow) : {};
      healthChanged = health.map(function (f) { return f.label; }).filter(function (k) { return (old[k] || '') !== String(h[k] || ''); });
      writeRow_(sheet, healthRow || sheet.getLastRow() + 1, h);
    }
    const changed = Object.keys(record).filter(function (k) { return MAIN_BASE.indexOf(k) < 0 && (before[k] || '') !== String(record[k] || ''); }).concat(healthChanged);
    log_({ email: req.email, role: 'applicant' }, existed ? 'ส่งฉบับแก้ไข' : 'ส่งใบสมัคร', id, existed && changed.length ? 'ช่องที่เปลี่ยน: ' + changed.join(', ') : '');
    SpreadsheetApp.flush();
    (req.files || []).forEach(function (f) { if (!f.keep && !f.data) clearDoc_(id, f.key); });
    (req.files || []).forEach(function (f) { if (f.upload) clearParts_(req.email); });
    return { ok: true, id: id, at: now, updated: existed, files: true };
  } finally {
    lock.releaseLock();
  }
}

/** ถ้าตั้ง HEALTH_SHEET_ID ไว้ ข้อมูลสุขภาพจะไปอยู่อีกไฟล์ แชร์ให้เฉพาะฝ่ายพยาบาลได้ */
function healthBook_(book) {
  const id = PropertiesService.getScriptProperties().getProperty('HEALTH_SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : book;
}

function tab_(book, name, base) {
  let sheet = book.getSheetByName(name);
  if (!sheet) sheet = book.insertSheet(name);
  if (sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, base.length).setValues([base]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    textColumns_(sheet, 1, base.length);
  }
  return sheet;
}

function header_(sheet) {
  return sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getDisplayValues()[0];
}

function findRow_(sheet, email) {
  const last = sheet.getLastRow();
  const col = header_(sheet).indexOf('อีเมล') + 1;
  if (last < 2 || col < 1) return 0;
  const emails = sheet.getRange(2, col, last - 1, 1).getDisplayValues();
  for (let i = 0; i < emails.length; i++) if (emails[i][0] === email) return i + 2;
  return 0;
}

/** คอลัมน์ของเว็บเป็นข้อความล้วน เบอร์ 08x จะไม่กลายเป็นตัวเลข */
function textColumns_(sheet, from, count) {
  if (sheet.getMaxRows() < 2) sheet.insertRowsAfter(1, 999);
  sheet.getRange(2, from, sheet.getMaxRows() - 1, count).setNumberFormat('@');
}

/**
 * เขียนเฉพาะคอลัมน์ของเว็บ คอลัมน์ที่ทีมงานเพิ่มเอง (เช่น ผลคัดเลือก) จะไม่ถูกแตะ
 * หัวข้อคอลัมน์ไหนยังไม่มี จะเพิ่มต่อท้ายให้ เปลี่ยนคำถามในเว็บแล้วไม่ต้องแก้สคริปต์
 */
function writeRow_(sheet, row, record) {
  let head = header_(sheet);
  const missing = Object.keys(record).filter(function (k) { return head.indexOf(k) < 0; });
  if (missing.length) {
    const from = sheet.getLastColumn() + 1;
    if (sheet.getMaxColumns() < from + missing.length - 1) sheet.insertColumnsAfter(sheet.getMaxColumns(), from + missing.length - 1 - sheet.getMaxColumns());
    sheet.getRange(1, from, 1, missing.length).setValues([missing]).setFontWeight('bold');
    textColumns_(sheet, from, missing.length);
    head = head.concat(missing);
  }
  if (row > sheet.getMaxRows()) {
    const from = sheet.getMaxRows() + 1;
    sheet.insertRowsAfter(sheet.getMaxRows(), 100);
    sheet.getRange(from, 1, 100, head.length).setNumberFormat('@');
  }
  const cols = Object.keys(record).map(function (k) { return head.indexOf(k) + 1; }).sort(function (a, b) { return a - b; });
  const byCol = {};
  Object.keys(record).forEach(function (k) { byCol[head.indexOf(k) + 1] = safe_(record[k]); });
  // เขียนทีละช่วงคอลัมน์ที่ติดกัน
  for (let i = 0; i < cols.length; ) {
    let j = i;
    while (j + 1 < cols.length && cols[j + 1] === cols[j] + 1) j++;
    const run = cols.slice(i, j + 1).map(function (c) { return byCol[c]; });
    sheet.getRange(row, cols[i], 1, run.length).setValues([run]);
    i = j + 1;
  }
}

/** กันข้อความที่ขึ้นต้นด้วย = + - @ ไม่ให้ชีตตีความเป็นสูตร */
function safe_(value) {
  const s = value == null ? '' : String(value);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function nextId_() {
  const props = PropertiesService.getScriptProperties();
  const n = Number(props.getProperty('NEXT_ID') || '1');
  props.setProperty('NEXT_ID', String(n + 1));
  return ID_PREFIX + ('000' + n).slice(-4);
}

function folder_() {
  return ownFolder_('FOLDER_ID', FOLDER_NAME);
}

function docFolder_() {
  return ownFolder_('DOC_FOLDER_ID', DOC_FOLDER_NAME);
}

function ownFolder_(key, name) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(key);
  if (id) {
    try {
      const f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (err) {}
  }
  const f = DriveApp.createFolder(name);
  props.setProperty(key, f.getId());
  return f;
}

/** รูปเป็นไฟล์ส่วนตัวในโฟลเดอร์ แชร์โฟลเดอร์ให้ทีมงานเอง ห้ามเปิดให้ทุกคนที่มีลิงก์ */
function savePhoto_(id, base64) {
  const folder = folder_();
  const old = folder.getFilesByName(id + '.jpg');
  while (old.hasNext()) old.next().setTrashed(true);
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', id + '.jpg');
  return folder.createFile(blob).getUrl();
}

function fail_(code) {
  throw new Error(code);
}

function now_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
}

function today_() {
  return now_().slice(0, 10);
}

function locked_(run) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const out = run();
    SpreadsheetApp.flush();
    return out;
  } finally {
    lock.releaseLock();
  }
}

function main_() {
  return tab_(SpreadsheetApp.getActive(), MAIN_TAB, MAIN_BASE);
}

function toObject_(head, values) {
  const out = {};
  head.forEach(function (k, i) { if (k && !(k in out)) out[k] = values[i]; });
  return out;
}

function readRow_(sheet, row) {
  const head = header_(sheet);
  return toObject_(head, sheet.getRange(row, 1, 1, head.length).getDisplayValues()[0]);
}

function readAll_(sheet) {
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const head = header_(sheet);
  return sheet.getRange(2, 1, last - 1, head.length).getDisplayValues().map(function (values, i) {
    return { row: i + 2, data: toObject_(head, values) };
  });
}

function applicants_(sheet) {
  return readAll_(sheet).filter(function (r) { return r.data['เลขที่']; });
}

function findBy_(sheet, column, value) {
  if (!value) return 0;
  const hit = readAll_(sheet).filter(function (r) { return r.data[column] === value; })[0];
  return hit ? hit.row : 0;
}

function needRow_(sheet, id) {
  return findBy_(sheet, 'เลขที่', String(id || '')) || fail_('not_found');
}

function pick_(data, columns) {
  const out = {};
  columns.forEach(function (k) { out[k] = data[k] || ''; });
  return out;
}

function statusOf_(record) {
  const text = record[COL.status] || '';
  return Object.keys(STATUS_TEXT).filter(function (k) { return STATUS_TEXT[k] === text || k === text; })[0] || 'pending';
}

function answerOf_(record) {
  const text = record[COL.answer] || '';
  return Object.keys(ANSWER_TEXT).filter(function (k) { return ANSWER_TEXT[k] === text; })[0] || '';
}

function decided_(status) {
  return status === 'accepted' || status === 'waitlist' || status === 'rejected';
}

function log_(actor, action, target, detail) {
  logs_(actor, [{ action: action, target: target, detail: detail }]);
}

function logs_(actor, entries) {
  if (!entries.length) return;
  const sheet = tab_(SpreadsheetApp.getActive(), LOG_TAB, LOG_BASE);
  const at = now_();
  entries.forEach(function (e) {
    writeRow_(sheet, sheet.getLastRow() + 1, {
      'เวลา': at, 'ผู้ทำ': actor.email, 'บทบาท': actor.role, 'การกระทำ': e.action, 'เลขที่': e.target || '', 'รายละเอียด': e.detail || '',
    });
  });
}

function settings_() {
  const saved = JSON.parse(PropertiesService.getScriptProperties().getProperty('SETTINGS') || '{}');
  const out = {};
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) { out[k] = k in saved ? saved[k] : DEFAULT_SETTINGS[k]; });
  return out;
}

function isOpen_(settings) {
  return settings.open && (!settings.closeAt || today_() <= settings.closeAt);
}

/** ก่อนประกาศผล ทุกคนต้องได้คำตอบเหมือนกัน ไม่งั้นน้องจะเดาได้ว่าใบของตัวเองถูกตัดสินแล้ว */
function editable_(record, settings) {
  return isOpen_(settings) && !(settings.announce && decided_(statusOf_(record)));
}

function deadline_(record, settings) {
  const own = record[COL.confirmBy] || '';
  if (!own) return settings.confirmBy;
  return settings.confirmBy > own ? settings.confirmBy : own;
}

function result_(record, settings) {
  if (!settings.announce) return null;
  const status = statusOf_(record);
  if (!decided_(status)) return { status: 'pending' };
  if (status === 'waitlist') return { status: status, waitlistRank: Number(record[COL.rank]) || null };
  if (status === 'rejected') return { status: status };
  const by = deadline_(record, settings);
  const answer = answerOf_(record);
  return { status: status, answer: answer, answerAt: record[COL.answerAt] || '', confirmBy: by, canAnswer: answer !== 'declined' && answer !== 'expired' && (!by || today_() <= by) };
}

function confirm_(req) {
  return locked_(function () {
    if (req.answer !== 'confirmed' && req.answer !== 'declined') fail_('bad_request');
    const settings = settings_();
    const sheet = main_();
    const row = findRow_(sheet, String(req.email));
    if (!row) fail_('not_found');
    const record = readRow_(sheet, row);
    const result = result_(record, settings);
    if (!result || result.status !== 'accepted') fail_('not_accepted');
    if (result.answer !== req.answer) {
      if (result.answer === 'declined') fail_('already_declined');
      if (!result.canAnswer) fail_('confirm_closed');
      const patch = {};
      patch[COL.answer] = ANSWER_TEXT[req.answer];
      patch[COL.answerAt] = now_();
      writeRow_(sheet, row, patch);
      log_({ email: req.email, role: 'applicant' }, ANSWER_TEXT[req.answer], record['เลขที่'], '');
    }
    return { ok: true, result: result_(readRow_(sheet, row), settings) };
  });
}

function users_() {
  return tab_(SpreadsheetApp.getActive(), USERS_TAB, USERS_BASE);
}

function saveUser_(user, login) {
  return locked_(function () {
    const sheet = users_();
    const email = String(user.email);
    const row = findRow_(sheet, email);
    const now = now_();
    if (row) {
      if (login) writeRow_(sheet, row, { 'ชื่อ': user.name || '', 'เข้าล่าสุด': now });
    } else {
      writeRow_(sheet, sheet.getLastRow() + 1, {
        'รหัสผู้ใช้': 'usr-' + Utilities.getUuid().slice(0, 8), 'อีเมล': email, 'ชื่อ': user.name || '', 'บทบาท': 'applicant', 'เข้าครั้งแรก': now, 'เข้าล่าสุด': now,
      });
    }
    return readRow_(sheet, row || findRow_(sheet, email));
  });
}

function login_(req) {
  saveUser_(req.user, true);
  return { ok: true };
}

function toUser_(data, owners) {
  const owner = owners.indexOf(data['อีเมล']) >= 0;
  const role = ROLES.indexOf(data['บทบาท']) >= 0 ? data['บทบาท'] : 'applicant';
  return {
    id: data['รหัสผู้ใช้'], email: data['อีเมล'], name: data['ชื่อ'], role: owner ? 'admin' : role,
    createdAt: data['เข้าครั้งแรก'], lastLoginAt: data['เข้าล่าสุด'], owner: owner,
  };
}

const ADMIN_ACTIONS = {
  'admin.me': { roles: ROLES, run: function (req, actor) { return { user: actor }; } },
  'admin.list': { roles: STAFF, run: adminList_ },
  'admin.get': { roles: STAFF, run: adminGet_ },
  'admin.history': { roles: STAFF, run: adminHistory_ },
  'admin.file': { roles: ['admin'], run: adminFile_ },
  'admin.photo': { roles: STAFF, run: adminPhoto_ },
  'admin.review': { roles: ['selector', 'admin'], write: true, run: adminReview_ },
  'admin.status': { roles: ['admin'], write: true, run: adminStatus_ },
  'admin.expire': { roles: ['admin'], write: true, run: adminExpire_ },
  'admin.promote': { roles: ['admin'], write: true, run: adminPromote_ },
  'admin.values': { roles: ['admin'], write: true, run: adminValues_ },
  'admin.delete': { roles: ['admin'], write: true, run: adminDelete_ },
  'admin.deleted': { roles: ['admin'], run: adminDeleted_ },
  'admin.users': { roles: ['admin'], run: adminUsers_ },
  'admin.role': { roles: ['admin'], write: true, run: adminRole_ },
  'admin.settings': { roles: STAFF, run: function () { return { settings: settings_() }; } },
  'admin.saveSettings': { roles: ['admin'], write: true, run: adminSaveSettings_ },
};

function admin_(req) {
  const rule = ADMIN_ACTIONS[req.action];
  const owners = req.owners || [];
  if (!req.actor || !req.actor.email) fail_('signed_out');
  const sheet = users_();
  const row = findRow_(sheet, req.actor.email);
  const actor = toUser_(row ? readRow_(sheet, row) : saveUser_(req.actor, true), owners);
  if (rule.roles.indexOf(actor.role) < 0) fail_('no_permission');
  const out = rule.write ? locked_(function () { return rule.run(req, actor); }) : rule.run(req, actor);
  out.ok = true;
  return out;
}

function systemColumns_() {
  return MAIN_BASE.concat(Object.keys(COL).map(function (k) { return COL[k]; }));
}

function adminList_(req) {
  const columns = systemColumns_().concat(req.columns || []);
  const settings = settings_();
  return { rows: applicants_(main_()).map(function (r) { return listed_(r.data, columns, settings); }) };
}

function adminDeleted_(req) {
  const columns = systemColumns_().concat(req.columns || []);
  const sheet = tab_(SpreadsheetApp.getActive(), DELETED_TAB, MAIN_BASE);
  return { rows: applicants_(sheet).map(function (r) { return pick_(r.data, columns); }).reverse() };
}

function lapsed_(data, settings) {
  const by = deadline_(data, settings);
  return settings.announce && statusOf_(data) === 'accepted' && !answerOf_(data) && !!by && today_() > by;
}

function listed_(data, columns, settings) {
  const out = pick_(data, columns);
  if (lapsed_(data, settings)) out[COL.answer] = ANSWER_TEXT.expired;
  return out;
}

function one_(id) {
  const sheet = main_();
  const data = readRow_(sheet, needRow_(sheet, id));
  const health = tab_(healthBook_(SpreadsheetApp.getActive()), HEALTH_TAB, HEALTH_BASE);
  const row = findBy_(health, 'เลขที่', id);
  if (row) {
    const extra = readRow_(health, row);
    Object.keys(extra).forEach(function (k) { if (HEALTH_BASE.indexOf(k) < 0) data[k] = extra[k]; });
  }
  if (lapsed_(data, settings_())) data[COL.answer] = ANSWER_TEXT.expired;
  return data;
}

function adminGet_(req) {
  const columns = systemColumns_().concat(req.columns || []);
  return {
    row: one_(String(req.id)),
    peers: applicants_(main_()).map(function (r) { return pick_(r.data, columns); }),
  };
}

function adminHistory_(req) {
  const sheet = tab_(SpreadsheetApp.getActive(), LOG_TAB, LOG_BASE);
  const items = readAll_(sheet).filter(function (r) { return r.data['เลขที่'] === String(req.id); }).reverse().slice(0, 100);
  return {
    items: items.map(function (r) {
      const d = r.data;
      return { at: d['เวลา'], actor: d['ผู้ทำ'], role: d['บทบาท'], action: d['การกระทำ'], detail: d['รายละเอียด'] };
    }),
  };
}

function adminPhoto_(req) {
  const id = String(req.id);
  needRow_(main_(), id);
  const files = folder_().getFilesByName(id + '.jpg');
  if (!files.hasNext()) fail_('no_photo');
  return { data: Utilities.base64Encode(files.next().getBlob().getBytes()) };
}

function adminReview_(req, actor) {
  const sheet = main_();
  const row = needRow_(sheet, req.id);
  const before = readRow_(sheet, row);
  if ('baseScore' in req && (before[COL.score] || '') !== req.baseScore) fail_('review_changed');
  if ('baseNotes' in req && (before[COL.notes] || '') !== req.baseNotes) fail_('review_changed');
  const patch = {};
  const notes = [];
  if ('score' in req) {
    patch[COL.score] = req.score === null ? '' : String(req.score);
    if ((before[COL.score] || '') !== patch[COL.score]) notes.push('คะแนน: ' + (before[COL.score] || '-') + ' → ' + (patch[COL.score] || '-'));
  }
  if ('notes' in req) {
    patch[COL.notes] = String(req.notes);
    if ((before[COL.notes] || '') !== patch[COL.notes]) notes.push('แก้ความเห็นผู้คัดเลือก');
  }
  if (notes.length) {
    writeRow_(sheet, row, patch);
    log_(actor, 'ให้คะแนน', req.id, notes.join('\n'));
  }
  return { row: one_(req.id) };
}

function waiting_(sheet) {
  return applicants_(sheet)
    .filter(function (r) { return statusOf_(r.data) === 'waitlist'; })
    .sort(function (a, b) {
      return (Number(a.data[COL.rank]) || 1e9) - (Number(b.data[COL.rank]) || 1e9) || a.data['เลขที่'].localeCompare(b.data['เลขที่']);
    });
}

function rerank_(sheet, queue, actor, skip) {
  const entries = [];
  queue.forEach(function (r, i) {
    const rank = String(i + 1);
    const old = r.data[COL.rank] || '';
    if (old === rank) return;
    const patch = {};
    patch[COL.rank] = rank;
    writeRow_(sheet, r.row, patch);
    if (r.data['เลขที่'] !== skip) entries.push({ action: 'เลื่อนลำดับสำรอง', target: r.data['เลขที่'], detail: (old || '-') + ' → ' + rank });
  });
  logs_(actor, entries);
}

function setStatus_(id, next, rank, confirmBy, actor, action) {
  const sheet = main_();
  const row = needRow_(sheet, id);
  const before = readRow_(sheet, row);
  const old = statusOf_(before);
  const settings = settings_();
  // ตัดสินได้หลังปิดรับ น้องจะได้ไม่แก้คำตอบหลังถูกตัดสิน
  if (old !== next && decided_(next) && isOpen_(settings) && !settings.announce) fail_('still_open');
  const oldRank = before[COL.rank] || '';
  const queue = waiting_(sheet).filter(function (r) { return r.data['เลขที่'] !== id; });
  const patch = {};
  patch[COL.status] = STATUS_TEXT[next];
  if (old !== next) {
    patch[COL.answer] = '';
    patch[COL.answerAt] = '';
    patch[COL.confirmBy] = confirmBy || '';
  }
  if (next !== 'waitlist') patch[COL.rank] = '';
  writeRow_(sheet, row, patch);
  let position = 0;
  if (next === 'waitlist') {
    position = Math.min(Math.max(rank || Number(oldRank) || queue.length + 1, 1), queue.length + 1);
    queue.splice(position - 1, 0, { row: row, data: readRow_(sheet, row) });
  }
  const text = [];
  if (old !== next) text.push(STATUS_TEXT[old] + ' → ' + STATUS_TEXT[next]);
  if (position && String(position) !== oldRank) text.push('ลำดับสำรอง: ' + (oldRank || '-') + ' → ' + position);
  if (old !== next && confirmBy) text.push('ยืนยันภายใน ' + confirmBy);
  if (text.length) log_(actor, action || 'เปลี่ยนสถานะ', id, text.join('\n'));
  rerank_(sheet, queue, actor, id);
}

function adminStatus_(req, actor) {
  if (Object.keys(STATUS_TEXT).indexOf(req.status) < 0) fail_('bad_request');
  const settings = settings_();
  const current = statusOf_(readRow_(main_(), needRow_(main_(), String(req.id))));
  if (req.status === 'accepted' && current !== 'accepted' && settings.announce && settings.confirmBy && settings.confirmBy < today_()) fail_('accept_late');
  setStatus_(String(req.id), req.status, Number(req.rank) || 0, '', actor);
  return { row: one_(req.id) };
}

function adminExpire_(req, actor) {
  const sheet = main_();
  const settings = settings_();
  const late = applicants_(sheet).filter(function (r) { return lapsed_(r.data, settings); });
  late.forEach(function (r) {
    const patch = {};
    patch[COL.answer] = ANSWER_TEXT.expired;
    patch[COL.answerAt] = now_();
    writeRow_(sheet, r.row, patch);
  });
  logs_(actor, late.map(function (r) { return { action: 'ปิดสิทธิ์ที่เลยกำหนด', target: r.data['เลขที่'], detail: 'ไม่ยืนยันภายใน ' + deadline_(r.data, settings) }; }));
  return { ids: late.map(function (r) { return r.data['เลขที่']; }) };
}

function adminPromote_(req, actor) {
  const first = waiting_(main_())[0];
  if (!first) fail_('waitlist_empty');
  const by = req.confirmBy || '';
  const global = settings_().confirmBy;
  const today = today_();
  if (by && by < today) fail_('deadline_past');
  if (global && global < today && !by) fail_('deadline_required');
  const id = first.data['เลขที่'];
  setStatus_(id, 'accepted', 0, by, actor, 'เรียกตัวสำรอง');
  return { row: one_(id) };
}

function adminValues_(req, actor) {
  const id = String(req.id);
  const sheet = main_();
  const row = needRow_(sheet, id);
  const before = one_(id);
  const now = now_();
  const plain = {};
  const health = {};
  const notes = [];
  req.fields.forEach(function (f) {
    const old = before[f.label] || '';
    if (old === f.value) return;
    (f.sensitive ? health : plain)[f.label] = f.value;
    notes.push(f.sensitive ? f.label + ': แก้ข้อมูลสุขภาพ (ไม่บันทึกค่าไว้ในประวัติ)' : f.label + ': ' + short_(old) + ' → ' + short_(f.value));
  });
  if (notes.length) {
    plain['แก้ไขล่าสุด'] = now;
    writeRow_(sheet, row, plain);
    if (Object.keys(health).length) {
      const other = tab_(healthBook_(SpreadsheetApp.getActive()), HEALTH_TAB, HEALTH_BASE);
      health['เลขที่'] = id;
      health['อีเมล'] = before['อีเมล'];
      health['แก้ไขล่าสุด'] = now;
      writeRow_(other, findBy_(other, 'เลขที่', id) || other.getLastRow() + 1, health);
    }
    log_(actor, 'แก้ไขคำตอบ', id, notes.join('\n'));
  }
  return { row: one_(id) };
}

function short_(text) {
  const s = String(text || '-');
  return s.length > 120 ? s.slice(0, 120) + '…' : s;
}

function archive_(from, to, row, extra) {
  const data = readRow_(from, row);
  Object.keys(extra).forEach(function (k) { data[k] = extra[k]; });
  writeRow_(to, to.getLastRow() + 1, data);
  SpreadsheetApp.flush();
  from.deleteRow(row);
}

function adminDelete_(req, actor) {
  const id = String(req.id);
  const book = SpreadsheetApp.getActive();
  const sheet = main_();
  const row = needRow_(sheet, id);
  const extra = {};
  extra[COL.deletedAt] = now_();
  extra[COL.deletedBy] = actor.email;

  const files = folder_().getFilesByName(id + '.jpg');
  let photos = 0;
  while (files.hasNext()) {
    files.next().moveTo(deletedFolder_());
    photos++;
  }
  const docs = docFolder_().getFoldersByName(id);
  let papers = 0;
  while (docs.hasNext()) {
    docs.next().moveTo(deletedIn_(docFolder_()));
    papers++;
  }
  const health = tab_(healthBook_(book), HEALTH_TAB, HEALTH_BASE);
  const healthRow = findBy_(health, 'เลขที่', id);
  if (healthRow) archive_(health, tab_(healthBook_(book), HEALTH_DELETED_TAB, HEALTH_BASE), healthRow, extra);
  archive_(sheet, tab_(book, DELETED_TAB, MAIN_BASE), row, extra);
  log_(actor, 'ลบใบสมัคร', id, 'ย้ายไปแท็บ "' + DELETED_TAB + '"' + (photos ? ' พร้อมรูปถ่าย' : '') + (papers ? ' พร้อมเอกสาร' : ''));
  rerank_(sheet, waiting_(sheet), actor, id);
  return {};
}

function deletedFolder_() {
  return deletedIn_(folder_());
}

function deletedIn_(parent) {
  const found = parent.getFoldersByName(DELETED_FOLDER);
  return found.hasNext() ? found.next() : parent.createFolder(DELETED_FOLDER);
}

function adminUsers_(req) {
  return {
    users: readAll_(users_()).filter(function (r) { return r.data['อีเมล']; }).map(function (r) { return toUser_(r.data, req.owners || []); }),
  };
}

function adminRole_(req, actor) {
  if (ROLES.indexOf(req.role) < 0) fail_('bad_request');
  const sheet = users_();
  const row = findBy_(sheet, 'รหัสผู้ใช้', String(req.id)) || fail_('not_found');
  const user = toUser_(readRow_(sheet, row), req.owners || []);
  if (user.email === actor.email) fail_('own_role');
  if (user.owner) fail_('owner_role');
  if (user.role !== req.role) {
    writeRow_(sheet, row, { 'บทบาท': req.role });
    log_(actor, 'เปลี่ยนบทบาทผู้ใช้', '', user.email + ': ' + user.role + ' → ' + req.role);
  }
  return { user: toUser_(readRow_(sheet, row), req.owners || []) };
}

function adminSaveSettings_(req, actor) {
  const old = settings_();
  const next = {};
  const notes = [];
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    next[k] = req.settings && k in req.settings ? req.settings[k] : old[k];
    if (typeof next[k] !== typeof DEFAULT_SETTINGS[k]) fail_('bad_request');
    if (next[k] !== old[k]) notes.push(k + ': ' + (old[k] === '' ? '-' : old[k]) + ' → ' + (next[k] === '' ? '-' : next[k]));
  });
  if (next.announce && !old.announce && next.confirmBy && next.confirmBy < today_()) fail_('deadline_past');
  if (notes.length) {
    PropertiesService.getScriptProperties().setProperty('SETTINGS', JSON.stringify(next));
    log_(actor, 'แก้ตั้งค่าค่าย', '', notes.join('\n'));
  }
  return { settings: next };
}

function answers_(req) {
  const sheet = main_();
  const row = findRow_(sheet, String(req.email));
  if (!row) fail_('not_found');
  const data = readRow_(sheet, row);
  const settings = settings_();
  if (!isOpen_(settings)) fail_('closed');
  if (!editable_(data, settings)) fail_('locked');
  const record = one_(data['เลขที่']);
  Object.keys(COL).forEach(function (k) { delete record[COL[k]]; });
  return { ok: true, row: record };
}

function protectTabs_(book) {
  const health = healthBook_(book);
  [
    [book, MAIN_TAB], [book, USERS_TAB], [book, DELETED_TAB], [book, LOG_TAB], [health, HEALTH_TAB], [health, HEALTH_DELETED_TAB],
  ].forEach(function (pair) {
    const sheet = pair[0].getSheetByName(pair[1]);
    const guard = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET)[0] || sheet.protect();
    guard.setDescription('แก้ผ่านหน้า /admin เท่านั้น');
    guard.setWarningOnly(false);
    guard.removeEditors(guard.getEditors());
    if (guard.canDomainEdit()) guard.setDomainEdit(false);
  });
}

function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const name = sheet.getName();
  if ([MAIN_TAB, HEALTH_TAB, USERS_TAB, DELETED_TAB, HEALTH_DELETED_TAB].indexOf(name) < 0) return;
  const id = e.range.getRow() > 1 ? sheet.getRange(e.range.getRow(), 1).getDisplayValue() : '';
  log_({ email: (e.user && e.user.getEmail()) || 'เจ้าของชีต', role: 'แก้ในชีต' }, 'แก้ในชีตโดยตรง', id, 'แท็บ ' + name + ' ช่อง ' + e.range.getA1Notation());
}

function docFiles_(id, key) {
  const out = [];
  const folders = docFolder_().getFoldersByName(id);
  while (folders.hasNext()) {
    const folder = folders.next();
    ['pdf', 'jpg'].forEach(function (ext) {
      const files = folder.getFilesByName(key + '.' + ext);
      while (files.hasNext()) out.push({ file: files.next(), ext: ext });
    });
  }
  return out;
}

function uploadFolder_() {
  const found = docFolder_().getFoldersByName(UPLOAD_FOLDER);
  return found.hasNext() ? found.next() : docFolder_().createFolder(UPLOAD_FOLDER);
}

/** ไฟล์ใหญ่ส่งมาทีละส่วน เก็บเป็นไฟล์พักไว้จนกว่าจะส่งใบสมัคร */
function upload_(req) {
  const email = String(req.email);
  locked_(function () {
    const main = main_();
    const settings = settings_();
    if (!isOpen_(settings)) fail_('closed');
    const row = findRow_(main, email);
    if (row && !editable_(readRow_(main, row), settings)) fail_('locked');
    clearParts_(email, req.upload, req.index);
    uploadFolder_().createFile(Utilities.newBlob(String(req.data), 'text/plain', partName_(email, req.upload, req.index)));
  });
  return { ok: true };
}

function partName_(email, upload, index) {
  return email + ' ' + upload + ' ' + index;
}

function joinParts_(email, f) {
  const folder = uploadFolder_();
  let data = '';
  for (let i = 0; i < f.upload.parts; i++) {
    const found = folder.getFilesByName(partName_(email, f.upload.id, i));
    if (!found.hasNext()) fail_('file_missing');
    data += found.next().getBlob().getDataAsString();
  }
  // JVBERi0 คือ %PDF- ในรูป base64
  if (data.indexOf('JVBERi0') !== 0 || data.length > Math.ceil(MAX_DOC_BYTES / 3) * 4) fail_('file_bad');
  f.data = data;
  f.mime = 'application/pdf';
}

/** ลบส่วนที่พักไว้ของน้องคนนี้ และของคนอื่นที่ค้างเกิน 1 วันเพราะไม่ได้กดส่งต่อ ถ้าระบุ upload จะเหลือเฉพาะส่วนอื่นของไฟล์นั้น หนึ่งคนจึงพักไว้ได้ไฟล์เดียว */
function clearParts_(email, upload, index) {
  const files = uploadFolder_().getFiles();
  const old = Date.now() - 24 * 60 * 60 * 1000;
  while (files.hasNext()) {
    const file = files.next();
    const name = file.getName();
    const current = upload && name.indexOf(email + ' ' + upload + ' ') === 0 && name !== partName_(email, upload, index);
    if ((name.indexOf(email + ' ') === 0 && !current) || file.getDateCreated().getTime() < old) file.setTrashed(true);
  }
}

function clearDoc_(id, key) {
  docFiles_(id, key).forEach(function (d) { d.file.setTrashed(true); });
}

function saveDoc_(id, f) {
  const old = docFiles_(id, f.key);
  const folders = docFolder_().getFoldersByName(id);
  const folder = folders.hasNext() ? folders.next() : docFolder_().createFolder(id);
  const ext = f.mime === 'application/pdf' ? 'pdf' : 'jpg';
  const url = folder.createFile(Utilities.newBlob(Utilities.base64Decode(f.data), f.mime, f.key + '.' + ext)).getUrl();
  old.forEach(function (d) { d.file.setTrashed(true); });
  return url;
}

function adminFile_(req) {
  const id = String(req.id);
  needRow_(main_(), id);
  const found = docFiles_(id, String(req.key))[0] || fail_('no_file');
  return { data: Utilities.base64Encode(found.file.getBlob().getBytes()), ext: found.ext };
}
