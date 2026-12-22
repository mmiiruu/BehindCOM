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

/** กด Run ฟังก์ชันนี้ครั้งแรกครั้งเดียว: ขอสิทธิ์ สร้างแท็บ สร้างโฟลเดอร์รูป และสร้างรหัสลับ */
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  const book = SpreadsheetApp.getActive();
  tab_(book, MAIN_TAB, MAIN_BASE);
  tab_(healthBook_(book), HEALTH_TAB, HEALTH_BASE);
  folder_();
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
    else res = { ok: false, error: 'unknown_action' };
  } catch (err) {
    res = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function status_(email) {
  const sheet = tab_(SpreadsheetApp.getActive(), MAIN_TAB, MAIN_BASE);
  const row = findRow_(sheet, email);
  if (!row) return { ok: true, submitted: false };
  const head = header_(sheet);
  const values = sheet.getRange(row, 1, 1, head.length).getDisplayValues()[0];
  return { ok: true, submitted: true, id: values[head.indexOf('เลขที่')], at: values[head.indexOf('แก้ไขล่าสุด')] };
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
    if (health.length) {
      const sheet = tab_(healthBook_(book), HEALTH_TAB, HEALTH_BASE);
      const h = { 'เลขที่': id, 'อีเมล': req.email, 'แก้ไขล่าสุด': now };
      health.forEach(function (f) { h[f.label] = f.value; });
      writeRow_(sheet, findRow_(sheet, req.email) || sheet.getLastRow() + 1, h);
    }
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
