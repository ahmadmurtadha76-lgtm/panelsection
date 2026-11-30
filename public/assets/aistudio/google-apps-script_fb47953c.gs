// Tempel seluruh kode ini di Google Apps Script (lihat README, bagian "Mencatat pesanan ke Google Sheets").
// Ganti TOKEN dengan kode rahasia buatanmu sendiri (sama persis dengan yang diisi di halaman Kelola harga).
const TOKEN = "GANTI_DENGAN_KODE_RAHASIA";
// Opsional: isi dengan ID spreadsheet (bagian panjang di URL antara /d/ dan /edit) kalau script ini dibuat di luar spreadsheet.
const SPREADSHEET_ID = "";
const SHEET_NAME = "Pesanan";
const HEADERS = ["No Entri","Waktu Submit","Pemesan","Peran","Customer","Waktu Selesai/Pengambilan","No","Jenis Panel","Seri","Daya (kW)","Qty","Sensor Suction","Sensor Discharge","Pompa","Catatan Pompa","Harga List/unit","Diskon/unit","Final/unit","Subtotal","Total Pesanan"];

// Untuk tes cepat: buka URL Web app di browser, harus muncul tulisan "Web app aktif".
function doGet() {
  return reply("Web app aktif. Pesanan dikirim lewat POST dari aplikasi.");
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const d = JSON.parse(e.postData.contents);
    if (d.token !== TOKEN) return reply("token salah");
    const ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return reply("script tidak terhubung ke spreadsheet (isi SPREADSHEET_ID)");
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
    const rows = d.items.map((it, i) => [
      d.no, d.waktu, d.pemesan, d.peran, d.customer, d.selesai, i + 1,
      it.jenis, it.seri, it.kw, it.qty, it.suction, it.discharge, it.pompa, it.catatan,
      it.list, it.diskon, it.final, it.subtotal, i === 0 ? d.total : ""
    ]);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
    return reply("ok");
  } catch (err) {
    return reply("error: " + err);
  } finally {
    lock.releaseLock();
  }
}
function reply(t) { return ContentService.createTextOutput(t); }
