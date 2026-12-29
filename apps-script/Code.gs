/**
 * รับใบสมัครจากเว็บ หลังจอ Comsci เขียนลงชีตนี้ และเก็บรูปใน Google Drive ของเจ้าของชีต
 * วิธีติดตั้งอยู่ใน apps-script/README.md
 * ใช้ได้ทั้งบัญชี Gmail ส่วนตัวและบัญชีของค่าย ย้ายบัญชีเมื่อไรก็ติดตั้งใหม่ตามขั้นตอนเดิม
 */

const MAIN_TAB = 'ใบสมัคร';
const HEALTH_TAB = 'สุขภาพ';
const FOLDER_NAME = 'รูปผู้สมัคร หลังจอ Comsci';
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
const PDPA_TAB = 'การยินยอม_PDPA';
const PDPA_BASE = ['user_id', 'อีเมล', 'consent_version', 'accepted', 'accepted_at', 'รายละเอียด'];
const DOCS_TAB = 'เอกสารผู้สมัคร';
const DOCS_BASE = [
  'รหัสเอกสาร', 'เลขที่ใบสมัคร', 'อีเมล', 'ประเภทเอกสาร', 'ชื่อไฟล์', 'ประเภทไฟล์',
  'ขนาดไฟล์', 'Drive File ID', 'ลิงก์ไฟล์', 'สถานะ', 'หมายเหตุ', 'อัปโหลดเมื่อ', 'ตรวจล่าสุด', 'ผู้ตรวจ',
];
const DOCS_FOLDER_NAME = 'เอกสารผู้สมัคร หลังจอ Comsci';
const DOC_STATUS_TEXT = { pending: 'รอตรวจ', approved: 'ผ่าน', needs_revision: 'ต้องแก้ไข' };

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
  tab_(book, PDPA_TAB, PDPA_BASE);
  tab_(book, DOCS_TAB, DOCS_BASE);
  protectTabs_(book);
  folder_();
  docsFolder_();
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
    else if (req.action === 'answers') res = answers_(req);
    else if (req.action === 'confirm') res = confirm_(req);
    else if (req.action === 'login') res = login_(req);
    else if (req.action === 'pdpa.status') res = pdpaStatus_(req);
    else if (req.action === 'pdpa.consent') res = pdpaConsent_(req);
    else if (req.action === 'documents.upload') res = documentsUpload_(req);
    else if (req.action === 'documents.list') res = documentsList_(req);
    else if (req.action === 'documents.get') res = documentsGet_(req);
    else if (req.action === 'documents.file') res = documentsFile_(req);
    else if (req.action === 'documents.status') res = documentsStatus_(req);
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
    return { ok: true, id: id, at: now, updated: existed };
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
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try {
      const f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (err) {}
  }
  const f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', f.getId());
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
  const health = tab_(healthBook_(book), HEALTH_TAB, HEALTH_BASE);
  const healthRow = findBy_(health, 'เลขที่', id);
  if (healthRow) archive_(health, tab_(healthBook_(book), HEALTH_DELETED_TAB, HEALTH_BASE), healthRow, extra);
  archive_(sheet, tab_(book, DELETED_TAB, MAIN_BASE), row, extra);
  log_(actor, 'ลบใบสมัคร', id, 'ย้ายไปแท็บ "' + DELETED_TAB + '"' + (photos ? ' พร้อมรูปถ่าย' : ''));
  rerank_(sheet, waiting_(sheet), actor, id);
  return {};
}

function deletedFolder_() {
  const parent = folder_();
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
    [book, MAIN_TAB], [book, USERS_TAB], [book, DELETED_TAB], [book, LOG_TAB], [book, PDPA_TAB], [book, DOCS_TAB], [health, HEALTH_TAB], [health, HEALTH_DELETED_TAB],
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

function pdpa_() {
  return tab_(SpreadsheetApp.getActive(), PDPA_TAB, PDPA_BASE);
}

function pdpaStatus_(req) {
  const email = String(req.email || '').toLowerCase();
  if (!email) fail_('bad_request');
  const currentVersion = String(req.current_version || '2026-01-v1');
  const rows = readAll_(pdpa_()).filter(function (r) { return r.data['อีเมล'] === email; });
  const last = rows.length ? rows[rows.length - 1].data : null;
  const latest = last ? {
    user_id: last['user_id'] || '',
    email: last['อีเมล'] || email,
    consent_version: last['consent_version'] || '',
    accepted: last['accepted'] === 'ใช่' || last['accepted'] === 'true',
    accepted_at: last['accepted_at'] || '',
  } : null;
  const accepted = Boolean(latest && latest.accepted && latest.consent_version === currentVersion);
  return {
    ok: true,
    current_version: currentVersion,
    accepted: accepted,
    requires_reconsent: !accepted,
    latest_consent: latest,
  };
}

function pdpaConsent_(req) {
  const email = String(req.email || '').toLowerCase();
  if (!email || typeof req.accepted !== 'boolean') fail_('bad_request');
  const currentVersion = String(req.current_version || '2026-01-v1');
  const version = String(req.consent_version || currentVersion);
  const userRow = saveUser_({ email: email, name: req.name || '' }, false);
  const userId = userRow['รหัสผู้ใช้'] || email;
  const now = now_();
  locked_(function () {
    const sheet = pdpa_();
    writeRow_(sheet, sheet.getLastRow() + 1, {
      user_id: userId,
      'อีเมล': email,
      consent_version: version,
      accepted: req.accepted ? 'ใช่' : 'ไม่',
      accepted_at: now,
      'รายละเอียด': String(req.user_agent || '').slice(0, 200),
    });
    log_({ email: email, role: 'applicant' }, 'บันทึก PDPA', '', version + ': ' + (req.accepted ? 'ยินยอม' : 'ไม่ยินยอม'));
  });
  return pdpaStatus_({ email: email, current_version: currentVersion });
}

function docsFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('DOCS_FOLDER_ID');
  if (id) {
    try {
      const f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (err) {}
  }
  const f = DriveApp.createFolder(DOCS_FOLDER_NAME);
  props.setProperty('DOCS_FOLDER_ID', f.getId());
  return f;
}

function docsTab_() {
  return tab_(SpreadsheetApp.getActive(), DOCS_TAB, DOCS_BASE);
}

function docStatusKey_(text) {
  return Object.keys(DOC_STATUS_TEXT).filter(function (k) {
    return DOC_STATUS_TEXT[k] === text || k === text;
  })[0] || 'pending';
}

function toDoc_(data) {
  return {
    id: data['รหัสเอกสาร'] || '',
    application_id: data['เลขที่ใบสมัคร'] || '',
    email: data['อีเมล'] || '',
    doc_type: data['ประเภทเอกสาร'] || '',
    file_name: data['ชื่อไฟล์'] || '',
    mime_type: data['ประเภทไฟล์'] || '',
    size_bytes: Number(data['ขนาดไฟล์'] || 0),
    status: docStatusKey_(data['สถานะ'] || ''),
    note: data['หมายเหตุ'] || '',
    uploaded_at: data['อัปโหลดเมื่อ'] || '',
    reviewed_at: data['ตรวจล่าสุด'] || '',
    reviewed_by: data['ผู้ตรวจ'] || '',
  };
}

function actorOf_(req) {
  const saved = saveUser_(req.actor, false);
  return toUser_(saved, req.owners || []);
}

function documentsUpload_(req) {
  const actor = actorOf_(req);
  const main = main_();
  const row = findRow_(main, actor.email);
  if (!row) fail_('not_found');
  const app = readRow_(main, row);
  if (statusOf_(app) !== 'accepted') fail_('not_accepted');
  if (answerOf_(app) !== 'confirmed') fail_('not_confirmed');

  const appId = app['เลขที่'];
  const docId = 'DOC-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  const safeName = String(req.file_name || 'document').replace(/[\\/:*?"<>|]/g, '_');
  const bytes = Utilities.base64Decode(String(req.data_base64 || ''));
  const blob = Utilities.newBlob(bytes, String(req.mime_type || 'application/octet-stream'), appId + '_' + docId + '_' + safeName);
  const file = docsFolder_().createFile(blob);
  const now = now_();

  const record = {
    'รหัสเอกสาร': docId,
    'เลขที่ใบสมัคร': appId,
    'อีเมล': actor.email,
    'ประเภทเอกสาร': String(req.doc_type || ''),
    'ชื่อไฟล์': safeName,
    'ประเภทไฟล์': String(req.mime_type || ''),
    'ขนาดไฟล์': String(req.size_bytes || bytes.length),
    'Drive File ID': file.getId(),
    'ลิงก์ไฟล์': file.getUrl(),
    'สถานะ': DOC_STATUS_TEXT.pending,
    'หมายเหตุ': '',
    'อัปโหลดเมื่อ': now,
    'ตรวจล่าสุด': '',
    'ผู้ตรวจ': '',
  };

  locked_(function () {
    const sheet = docsTab_();
    writeRow_(sheet, sheet.getLastRow() + 1, record);
    log_(actor, 'อัปโหลดเอกสาร', appId, docId + ' (' + record['ประเภทเอกสาร'] + ')');
  });

  return { ok: true, document: toDoc_(record) };
}

function documentsList_(req) {
  const actor = actorOf_(req);
  const isStaff = STAFF.indexOf(actor.role) >= 0;
  const rows = readAll_(docsTab_()).filter(function (r) { return r.data['รหัสเอกสาร']; });
  const filtered = rows.filter(function (r) {
    if (!isStaff && r.data['อีเมล'] !== actor.email) return false;
    if (req.application_id && r.data['เลขที่ใบสมัคร'] !== req.application_id) return false;
    if (req.status && docStatusKey_(r.data['สถานะ']) !== req.status) return false;
    return true;
  });
  return {
    ok: true,
    scope: isStaff ? 'staff' : 'self',
    documents: filtered.map(function (r) { return toDoc_(r.data); }),
  };
}

function findDocRow_(id) {
  const sheet = docsTab_();
  const row = findBy_(sheet, 'รหัสเอกสาร', String(id || ''));
  if (!row) fail_('not_found');
  return { sheet: sheet, row: row, data: readRow_(sheet, row) };
}

function documentsGet_(req) {
  const actor = actorOf_(req);
  const found = findDocRow_(req.id);
  const isStaff = STAFF.indexOf(actor.role) >= 0;
  if (!isStaff && found.data['อีเมล'] !== actor.email) fail_('no_permission');
  return { ok: true, document: toDoc_(found.data) };
}

function documentsFile_(req) {
  const actor = actorOf_(req);
  const found = findDocRow_(req.id);
  const isStaff = STAFF.indexOf(actor.role) >= 0;
  if (!isStaff && found.data['อีเมล'] !== actor.email) fail_('no_permission');
  const fileId = found.data['Drive File ID'];
  if (!fileId) fail_('not_found');
  const file = DriveApp.getFileById(fileId);
  const blob = file.getBlob();
  return {
    ok: true,
    file_name: found.data['ชื่อไฟล์'] || file.getName(),
    mime_type: found.data['ประเภทไฟล์'] || blob.getContentType(),
    data_base64: Utilities.base64Encode(blob.getBytes()),
  };
}

function documentsStatus_(req) {
  const actor = actorOf_(req);
  if (actor.role !== 'selector' && actor.role !== 'admin') fail_('no_permission');
  if (!(req.status in DOC_STATUS_TEXT)) fail_('bad_request');
  const found = findDocRow_(req.id);
  const now = now_();
  const oldStatus = docStatusKey_(found.data['สถานะ']);
  locked_(function () {
    writeRow_(found.sheet, found.row, {
      'สถานะ': DOC_STATUS_TEXT[req.status],
      'หมายเหตุ': String(req.note || ''),
      'ตรวจล่าสุด': now,
      'ผู้ตรวจ': actor.email,
    });
    log_(actor, 'ตรวจเอกสาร', found.data['เลขที่ใบสมัคร'], found.data['รหัสเอกสาร'] + ': ' + oldStatus + ' → ' + req.status);
  });
  return { ok: true, document: toDoc_(readRow_(found.sheet, found.row)) };
}
