import {
  FIREBASE_PROJECT_ID,
  auth,
  loadCloudData,
  saveCloudData,
  signOutGoogleAdmin,
  subscribeCloudData,
  type CloudPricelistData,
  type CloudSettingsData,
} from './firebase';
import {
  generateFullPricelistPdf,
  type PricelistOptionKey,
} from './pricelistPdf';

// Exact 1:1 port of the original Panel Sizing Calculator script without modifying any logic.
export function initPanelCalculator(): () => void {
  const DEF: any = {
    DOL: {
      1: [
        [0.37, 16890000], [0.55, 16890000], [0.75, 16890000], [1.1, 16890000],
        [1.5, 16890000], [2.2, 16890000], [3, 16896000], [3.7, 16890000],
        [4, 16890000], [5.5, 17112000], [7.5, 17316000], [9.2, 17408000],
        [11, 17950000], [15, 19922000]
      ],
      2: [
        [0.37, 27658052], [0.55, 27658052], [0.75, 27658052], [1.1, 27658052],
        [1.5, 27658052], [2.2, 27658052], [3, 27658052], [3.7, 27658052],
        [4, 27658052], [5.5, 27885494], [7.5, 28166997], [9.2, 28220262],
        [11, 28781130], [15, 32491999]
      ]
    },
    SD: {
      1: [
        [7.5, 19301958], [9.2, 19270203], [11, 20077860], [15, 23355450],
        [18.5, 25698563], [22, 26016155], [30, 29335915], [37, 72704000]
      ],
      2: [
        [7.5, 31956658], [9.2, 31903733], [11, 33567920], [15, 38150448],
        [18.5, 57615725], [22, 58650907], [30, 64093277], [37, 72704000]
      ]
    },
    VSD: {
      1: [
        [0.55, 27370646], [0.75, 28163771], [1.1, 29212952], [1.5, 30605200],
        [2.2, 31308734], [3, 33071755], [4, 34570952], [5.5, 37963708],
        [7.5, 40153621], [9.2, 64445181], [11, 66050071], [15, 73063325],
        [18.5, 83898856], [22, 90450218], [30, 100753430], [37, 140678756],
        [45, 144197146], [55, 165496960], [75, 189120579], [90, 229916228],
        [110, 279822174], [132, 324304564], [160, 406982323], [200, 497043835],
        [250, 575073935]
      ],
      2: [
        [0.55, 50652489], [0.75, 50652489], [1.1, 54750852], [1.5, 55535348],
        [2.2, 56991817], [3, 60521194], [4, 63522423], [5.5, 107273526],
        [7.5, 76087420], [9.2, 138280740], [11, 113084272], [15, 156477250]
      ]
    }
  };
  const N: Record<string, string> = { DOL: "DOL", SD: "Star Delta", VSD: "VSD" };
  const S: Record<number, string> = { 1: "Single Pump", 2: "Double Booster Pump" };
  const cp = (o: any) => JSON.parse(JSON.stringify(o));
  const SN = ["Sensor Elektroda", "Floating Switch", "Pressure Switch", "Pressure Transmitter"];
  const SEN: Record<string, string> = { suction: "Sensor Suction", discharge: "Sensor Discharge" };
  const mkS = () => ({
    suction: Object.fromEntries(SN.map(n => [n, 0])),
    discharge: Object.fromEntries(SN.map(n => [n, 0]))
  });
  const mkI = () => ({
    abb: DEF.VSD[1].map((r: number[]) => [r[0], "", 0]),
    cue: DEF.VSD[1].map((r: number[]) => [r[0], "", 0])
  });
  function normInv(raw: any) {
    if (!raw) return mkI();
    if (Array.isArray(raw)) {
      return {
        abb: raw.map((r: any[]) => [Number(r[0]) || 0, "", Number(r[1]) || 0]),
        cue: raw.map((r: any[]) => [Number(r[0]) || 0, "", Number(r[2]) || 0])
      };
    }
    const normList = (list: any) => Array.isArray(list)
      ? list.map((r: any[]) => [Number(r[0]) || 0, String(r[1] ?? ""), Number(r[2]) || 0])
      : DEF.VSD[1].map((r: number[]) => [r[0], "", 0]);
    return { abb: normList(raw.abb), cue: normList(raw.cue) };
  }
  DEF.SENSOR = mkS();
  DEF.INV = mkI();

  let D = cp(DEF), W = cp(DEF), src = "def", ready = false;
  let t = "DOL", s = 1, k = 0.37, msg = "", bad = false, dirty = false, upd = "";
  let su = { t: "", q: 1 }, di = { t: "", q: 1 }, tier = "standard";
  const TN: Record<string, string> = { standard: "Standard", premium: "Premium", custom: "Custom" };
  let qs = { n: "", c: "", x: "" }, copied = "", cok = false;
  let cart: any[] = [], pq = 1;
  let cfgOpen = false, cartOpen = false, editIdx: number | null = null;
  let cfgExpanded = false, cartExpanded = false, cfgAnim = false, cartAnim = false;
  let closingTimer: number | null = null;
  let ignoreClickUntil = 0;
  let inv = "abb", admInv: "abb" | "cue" = "abb";
  const IVN: Record<string, string> = { abb: "ABB (ACS 380/580)", cue: "CUE (Grundfos)" };
  const IVB: Record<string, string> = { abb: "ABB", cue: "CUE" };
  let pastePanel: "" | "panel" | "inv" = "";
  let pasteText = "";
  let pasteNotice = "";
  let pasteNoticeTarget: "" | "panel" | "inv" = "";
  let pasteNoticeBad = false;
  let pastedPanelRows = new Set<number>();
  let pastedInvRows = new Set<number>();
  let role = "", who = "", lerr = "", aerr = "", pub = false;
  let savingCloud = false;
  let unauthDomain = "";
  let plOpen = false;
  let plBusy = false;
  let plErr = "";
  let plSel: Record<PricelistOptionKey, boolean> = {
    DOL: true,
    SD: true,
    VSD_ABB: true,
    VSD_CUE: true,
  };
  let disposed = false;
  let unsubCloud: (() => void) | null = null;
  let A: { disc: number; sales: Array<{ n: string; h: string }> } = { disc: 0, sales: [] };
  let AW: { disc: number; sales: Array<{ n: string; h: string }>; adm?: string } = { disc: 0, sales: [] };
  const dp = () => 0;
  const P = (n: number) => n;
  let ADMH = "66713c1ff027d5f68cda780006b51459260a5344a9a70cec6a86e5db8ab3cf48";

  const SS = {
    get() {
      try { return JSON.parse(sessionStorage.getItem("rs") || "null"); } catch { return null; }
    },
    set(v: any) {
      try {
        if (v) sessionStorage.setItem("rs", JSON.stringify(v));
        else sessionStorage.removeItem("rs");
      } catch { /* ignore */ }
    }
  };

  const LS = {
    key: "panel_pricelist_draft_v1",
    get() {
      try { return JSON.parse(localStorage.getItem(this.key) || "null"); } catch { return null; }
    },
    set(v: any) {
      try {
        if (v) localStorage.setItem(this.key, JSON.stringify(v));
        else localStorage.removeItem(this.key);
      } catch { /* ignore */ }
    }
  };

  function syncDraftToLive(savedAt?: string) {
    const stamp = savedAt || new Date().toISOString();
    const out = {
      DOL: W.DOL,
      SD: W.SD,
      VSD: W.VSD,
      SENSOR: W.SENSOR,
      INV: W.INV,
      disc: AW.disc,
      sales: AW.sales,
      adm: AW.adm || ADMH,
      sheetUrl: SHEET.url,
      sheetToken: SHEET.token,
      updatedAt: stamp
    };
    D = cp(out);
    A = { disc: out.disc, sales: out.sales };
    ADMH = out.adm;
    upd = stamp;
    LS.set(out);
  }

  async function hs(x: string) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("panel:" + x));
    return [...new Uint8Array(b)].map(c => c.toString(16).padStart(2, "0")).join("");
  }

  const esc = (x: any) => String(x).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const $ = (id: string) => document.getElementById(id) as any;
  const rp = (n: number) => "Rp " + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fmtNum = (n: number) => (n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "");
  function parseIdKw(raw: string): number {
    const cleaned = String(raw || "")
      .replace(/kw/gi, "")
      .replace(/\s+/g, "")
      .replace(",", ".");
    const num = parseFloat(cleaned);
    return Number.isFinite(num) && num > 0 ? Math.round(num * 1000) / 1000 : 0;
  }
  function parseIdPrice(raw: string): number {
    let sVal = String(raw || "").trim();
    if (!sVal || sVal === "-" || sVal === "–" || sVal === "—") return 0;
    sVal = sVal.replace(/^(rp|idr)\.?\s*/i, "").trim();
    if (/,\d{1,2}$/.test(sVal) && !/^\d{1,3}(,\d{3})+$/.test(sVal)) {
      sVal = sVal.replace(/,\d{1,2}$/, "");
    } else if (/\.\d{1,2}$/.test(sVal) && !/^\d{1,3}(\.\d{3})+$/.test(sVal)) {
      sVal = sVal.replace(/\.\d{1,2}$/, "");
    }
    const digits = sVal.replace(/\D/g, "");
    return parseInt(digits, 10) || 0;
  }
  function splitClipboardGrid(raw: string): string[][] {
    const normalized = String(raw || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const lines = normalized.split("\n");
    while (lines.length > 1 && lines[lines.length - 1].trim() === "") lines.pop();
    return lines.map(line => line.split("\t"));
  }
  function isHeaderCells(cells: string[]): boolean {
    const joined = cells.join(" ").replace(/\b(rp|idr)\.?(?=\s|\d|$)/gi, "").replace(/(^|\d|\s)kw\b/gi, "").trim();
    return /[a-z]/i.test(joined);
  }
  function parseBulkExcelRows(raw: string): Array<{ k: number; c1: number; c2: number | null }> {
    const normalized = String(raw || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const out: Array<{ k: number; c1: number; c2: number | null }> = [];
    for (const rawLine of normalized.split("\n")) {
      const line = rawLine.trim();
      if (!line) continue;
      let cells: string[];
      if (line.includes("\t")) cells = rawLine.split("\t").map(c => c.trim());
      else if (line.includes(";")) cells = rawLine.split(";").map(c => c.trim());
      else if (line.includes("|")) cells = rawLine.split("|").map(c => c.trim());
      else cells = line.replace(/\b(rp|idr)\.?\s+/gi, "$1").split(/\s+/);
      if (isHeaderCells(cells) && parseIdKw(cells[0] || "") === 0) continue;
      const kVal = parseIdKw(cells[0] || "");
      if (kVal <= 0) continue;
      const c1Val = cells.length > 1 ? parseIdPrice(cells[1] || "") : 0;
      const c2Val = cells.length > 2 ? parseIdPrice(cells[2] || "") : null;
      out.push({ k: kVal, c1: c1Val, c2: c2Val });
    }
    return out;
  }
  function isPurePriceCell(raw: string): boolean {
    const sVal = String(raw || "").trim();
    if (!sVal || sVal === "-" || sVal === "–" || sVal === "—") return true;
    const stripped = sVal.replace(/^(rp|idr)\.?\s*/i, "").trim();
    return /^[0-9.,\s]+$/.test(stripped) && /\d/.test(stripped);
  }
  function parseBulkInvRows(raw: string): Array<{ k: number; name: string | null; price: number }> {
    const normalized = String(raw || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const out: Array<{ k: number; name: string | null; price: number }> = [];
    for (const rawLine of normalized.split("\n")) {
      const line = rawLine.trim();
      if (!line) continue;
      let cells: string[];
      if (line.includes("\t")) cells = rawLine.split("\t").map(c => c.trim());
      else if (line.includes(";")) cells = rawLine.split(";").map(c => c.trim());
      else if (line.includes("|")) cells = rawLine.split("|").map(c => c.trim());
      else cells = line.replace(/\b(rp|idr)\.?\s+/gi, "$1").split(/\s+/);
      if (isHeaderCells(cells) && parseIdKw(cells[0] || "") === 0) continue;
      const kVal = parseIdKw(cells[0] || "");
      if (kVal <= 0) continue;
      if (cells.length >= 3) {
        out.push({ k: kVal, name: (cells[1] || "").trim(), price: parseIdPrice(cells[2] || "") });
      } else if (cells.length === 2) {
        if (isPurePriceCell(cells[1] || "")) out.push({ k: kVal, name: null, price: parseIdPrice(cells[1] || "") });
        else out.push({ k: kVal, name: (cells[1] || "").trim(), price: 0 });
      } else {
        out.push({ k: kVal, name: null, price: 0 });
      }
    }
    return out;
  }
  function pastePreviewHtml(rawText: string, target: "" | "panel" | "inv"): string {
    if (!rawText.trim()) {
      return '<span class="sm">Belum ada data ditempel. Format kolom: ' + (target === "inv" ? 'kW, Nama Barang, Price (Nett)' : 'Daya (kW), Standard, Premium') + '.</span>';
    }
    if (target === "inv") {
      const rows = parseBulkInvRows(rawText);
      if (!rows.length) {
        return '<span class="sm" style="color:#b91c1c">Format tidak terbaca. Pastikan tiap baris diawali kW diikuti Nama Barang dan/atau Price (Nett) (dipisah Tab dari Excel).</span>';
      }
      const sample = rows.slice(0, 3).map(r =>
        kw(r.k) + " kW → " + (r.name ? r.name + " · " : "") + rp(r.price)
      ).join("  |  ");
      return '<span><b>' + rows.length + ' baris siap diterapkan ke ' + IVB[admInv] + ':</b> ' + esc(sample) + (rows.length > 3 ? ' …' : '') + '</span>';
    }
    const rows = parseBulkExcelRows(rawText);
    if (!rows.length) {
      return '<span class="sm" style="color:#b91c1c">Format tidak terbaca. Pastikan tiap baris diawali Daya (kW) diikuti harga (dipisah Tab dari Excel).</span>';
    }
    const sample = rows.slice(0, 3).map(r =>
      kw(r.k) + " kW → Std " + rp(r.c1) + (r.c2 !== null && r.c2 > 0 ? " · Prem " + rp(r.c2) : "")
    ).join("  |  ");
    return '<span><b>' + rows.length + ' baris siap diterapkan:</b> ' + esc(sample) + (rows.length > 3 ? ' …' : '') + '</span>';
  }
  function pasteBoxHtml(target: "panel" | "inv"): string {
    if (pastePanel !== target) return "";
    const colsDesc = target === "inv" ? "kW  |  Nama Barang  |  Price (Nett)" : "Daya (kW)  |  Standard (Rp)  |  Premium (Rp, opsional)";
    const heading = target === "inv" ? "Tempel Baris " + IVB[admInv] + " dari Excel" : "Tempel Baris dari Excel";
    return '<div class="adm-paste-box">'
      + '<div class="adm-paste-top"><strong>' + heading + '</strong><span>Kolom: ' + colsDesc + '</span></div>'
      + '<textarea id="adm-paste-ta" data-adm-paste rows="4" placeholder="Copy 1 atau beberapa baris di Excel lalu tempel di sini (Ctrl+V)...">' + esc(pasteText) + '</textarea>'
      + '<div id="adm-paste-prev" class="adm-paste-prev">' + pastePreviewHtml(pasteText, target) + '</div>'
      + '<div class="adm-paste-acts">'
      + '<button type="button" class="btn pri sm-btn" data-a="apply-paste-merge">Update / Tambah per kW</button>'
      + '<button type="button" class="btn sm-btn" data-a="apply-paste-replace">Ganti Semua Baris</button>'
      + '<button type="button" class="btn sm-btn" data-a="close-paste">Tutup</button>'
      + '</div></div>';
  }
  function fmtIntInput(el: HTMLInputElement): number {
    const raw = el.value;
    const sel = el.selectionStart;
    const digitsBefore = sel == null ? null : raw.slice(0, sel).replace(/\D/g, "").length;
    const num = parseInt(raw.replace(/\D/g, ""), 10) || 0;
    const formatted = fmtNum(num);
    if (el.value !== formatted) {
      el.value = formatted;
      if (digitsBefore !== null) {
        let seen = 0;
        let pos = 0;
        while (pos < formatted.length && seen < digitsBefore) {
          if (/\d/.test(formatted[pos])) seen++;
          pos++;
        }
        try { el.setSelectionRange(pos, pos); } catch { /* ignore */ }
      }
    }
    return num;
  }
  const kw = (v: any) => String(v).replace(".", ",");
  const isAdm = () => location.hash === "#admin";

  function seg(a: string, opts: Array<[any, string]>, cur: any) {
    return '<div class="seg">' + opts.map(([v, l]) => '<button data-a="' + a + '" data-v="' + v + '" class="' + (v == cur ? "on" : "") + '">' + l + '</button>').join("") + '</div>';
  }

  function kwRange(type: string) {
    const all = ([] as number[][]).concat((D[type] && D[type][1]) || [], (D[type] && D[type][2]) || []).map(r => r[0]).filter(Boolean);
    if (!all.length) return "";
    const min = Math.min(...all), max = Math.max(...all);
    return min === max ? kw(min) + " kW" : kw(min) + " – " + kw(max) + " kW";
  }

  function minStartPrice(type: string) {
    const s1 = ((D[type] && D[type][1]) || []) as number[][];
    const s2 = ((D[type] && D[type][2]) || []) as number[][];
    if (type !== "VSD") {
      const all = ([] as number[][]).concat(s1, s2).map(r => r[1]).filter((x: number) => x > 0);
      return all.length ? P(Math.min(...all)) : 0;
    }
    const withDrive: number[] = [];
    const baseOnly: number[] = [];
    for (const [series, list] of ([[1, s1], [2, s2]] as Array<[number, number[][]]>)) {
      for (const r of list) {
        const kVal = Number(r[0]) || 0;
        const base = Number(r[1]) || 0;
        if (base <= 0) continue;
        baseOnly.push(P(base));
        for (const brand of (["abb", "cue"] as const)) {
          const ivPrice = invInfo(kVal, brand).price;
          if (ivPrice > 0) withDrive.push(P(base + ivPrice * series));
        }
      }
    }
    const pool = withDrive.length ? withDrive : baseOnly;
    return pool.length ? Math.min(...pool) : 0;
  }

  function cfgPick(rows: number[][]) {
    const kSelect = '<div><label for="k">Daya motor</label><select id="k">' + rows.map((x: number[]) => '<option value="' + x[0] + '"' + (x[0] == k ? " selected" : "") + '>' + kw(x[0]) + ' kW</option>').join("") + '</select></div>';
    if (t === "VSD") {
      return '<div class="cfg-grid-2 cfg-grid-vsd"><div><label>Jenis Inverter</label>' + seg("iv", [["abb", IVN.abb], ["cue", IVN.cue]], inv) + '</div>' + kSelect + '</div>';
    }
    return kSelect;
  }

  function tryRestore() {
    if (role) return;
    const x = SS.get(); if (!x) return;
    if (x.r === "admin" && x.h === ADMH) role = "admin";
    else if (x.r === "sales" && A.sales.some(a => a.n === x.n && a.h === x.h)) { role = "sales"; who = x.n; qs.n = x.n; }
  }

  async function loginSales() {
    const n = $("ln") ? $("ln").value : "", p = $("lp") ? $("lp").value : "";
    if (!n || !p) { lerr = "Pilih nama dan isi password."; render(); return; }
    let h = ""; try { h = await hs(n + ":" + p); } catch { /* ignore */ }
    if (h && A.sales.some(a => a.n === n && a.h === h)) {
      role = "sales"; who = n; qs.n = n; lerr = ""; SS.set({ r: "sales", n, h });
    } else lerr = "Nama atau password salah.";
    render();
  }

  async function addAcc() {
    const n = ($("an").value || "").trim(), p = $("ap").value || "";
    if (!n || p.length < 6) { msg = "Isi nama dan password (minimal 6 karakter)."; bad = true; render(); return; }
    if (AW.sales.some(a => a.n === n)) { msg = "Nama sales sudah ada."; bad = true; render(); return; }
    try {
      AW.sales.push({ n, h: await hs(n + ":" + p) });
      dirty = true; syncDraftToLive(); msg = "Akun ditambahkan. Tekan Simpan untuk menyimpan permanen ke server."; bad = false;
    } catch {
      msg = "Gagal membuat akun."; bad = true;
    }
    render();
  }

  async function loginAdmin() {
    const u = ($("lau") ? $("lau").value : "").trim(), p = $("lap") ? $("lap").value : "";
    let h = ""; try { h = await hs(u + ":" + p); } catch { /* ignore */ }
    if (u === "admin" && h === ADMH) { role = "admin"; aerr = ""; SS.set({ r: "admin", h }); }
    else aerr = "Username atau password salah.";
    render();
  }

  async function setAdm() {
    const p = $("apw") ? $("apw").value : "";
    if (p.length < 8) { msg = "Password admin minimal 8 karakter."; bad = true; render(); return; }
    try {
      AW.adm = await hs("admin:" + p);
      dirty = true; syncDraftToLive(); msg = "Password admin diganti. Tekan Simpan untuk menyimpan permanen ke server."; bad = false;
    } catch {
      msg = "Gagal mengganti password."; bad = true;
    }
    render();
  }

  function userBar() {
    const nm = role === "sales" ? "Sales: " + esc(who) : "Admin";
    return '<div class="ub"><span class="ub-info">' + nm + '</span>'
      + '<div class="ub-actions">'
      + '<button type="button" class="btn sm-btn pl-dl-btn" data-a="open-pl">Download Full Pricelist</button>'
      + (role === "admin" ? '<a class="ub-link" href="#admin">Kelola harga</a>' : '')
      + '<button class="btn sm-btn" data-a="out">Keluar</button></div></div>';
  }

  let lsel = "";
  const av = (id: string, src: string, alt: string) =>
    '<span class="rc-av rc-av-' + id + '"><img src="' + src + '" alt="' + alt + '" loading="eager"></span>';
  function roleCard(id: string, ttl: string, sub: string, imgSrc: string, bg: string) {
    const on = lsel === id;
    return '<button class="rc' + (on ? " on" : "") + '" data-a="selrole" data-v="' + id + '" style="--rb:' + bg + '" aria-pressed="' + on + '">'
      + av(id, imgSrc, ttl) + '<span class="rt"><b>' + ttl + '</b><span>' + sub + '</span></span>'
      + (on ? '<span class="chk">✓</span>' : '') + '</button>';
  }

  function loginView2() {
    let f = "";
    if (lsel === "sales") f = (A.sales.length ? '<label for="ln">Nama</label><select id="ln">' + A.sales.map(a => '<option>' + esc(a.n) + '</option>').join("") + '</select><label for="lp">Password</label><input id="lp" type="password" autocomplete="current-password"><div class="bar"><button class="btn pri" data-a="lsales">Masuk</button></div>' : '<p class="note">Belum ada akun sales. Hubungi admin.</p>') + (lerr ? '<div class="msg bad">' + esc(lerr) + '</div>' : '');
    else if (lsel === "admin") f = '<label for="lau">Username</label><input id="lau" autocomplete="username"><label for="lap">Password</label><input id="lap" type="password" autocomplete="current-password"><div class="bar"><button class="btn pri" data-a="ladm">Masuk sebagai Admin</button></div>' + (aerr ? '<div class="msg bad">' + esc(aerr) + '</div>' : '');
    return '<div class="login-wrap"><h1 class="big">Pilih tipe pengguna</h1><p class="sub">Pilih cara kamu masuk.</p>'
      + roleCard("sales", "Sales", "Hitung harga & buat pesanan", "/assets/aistudio/1795427376209_a884f39b.jpg", "#EAF0FA")
      + roleCard("admin", "Admin", "Kelola harga dan akun", "/assets/aistudio/1795427456641_2e74bee4.jpg", "#DCE4F2")
      + (f ? '<div class="lf">' + f + '</div>' : '') + '</div>';
  }

  function accAdmin() {
    return '<section class="ac"><h2>Akun sales &amp; Admin</h2>'
      + '<label style="margin-top:0">Akun sales</label>' + (AW.sales.length ? AW.sales.map((a, i) => '<div class="er3"><span>' + esc(a.n) + '</span><button class="btn" data-a="delacc" data-v="' + i + '">Hapus</button></div>').join("") : '<p class="note">Belum ada akun sales.</p>')
      + '<div class="er5"><input id="an" placeholder="Nama sales" aria-label="Nama sales baru" autocomplete="off"><input id="ap" type="password" placeholder="Password" aria-label="Password sales baru" autocomplete="new-password"><button class="btn" data-a="addacc">Tambah</button></div>'
      + '<label for="apw">Password admin baru (opsional)</label><input id="apw" type="password" autocomplete="new-password"><div class="bar"><button class="btn" data-a="setadm">Terapkan password admin</button></div><p class="note">Pakai password yang panjang dan unik untuk admin dan tiap sales.</p></section>'
      + '<section class="ac"><h2>Spreadsheet pesanan</h2><label for="shu">URL Google Apps Script</label><input id="shu" data-sh="url" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(SHEET.url) + '"><label for="sht">Kode rahasia (token)</label><input id="sht" data-sh="token" value="' + esc(SHEET.token) + '"><div class="bar"><button class="btn" data-a="shtest">Tes kirim ke spreadsheet</button></div><p class="note">Hasil tes muncul di bagian paling bawah halaman. Kosongkan URL kalau tidak memakai spreadsheet.</p></section>';
  }

  function invInfo(kVal: number, iv: string): { name: string; price: number } {
    const list = (D.INV && D.INV[iv]) || [];
    const target = Number(kVal) || 0;
    const row = Array.isArray(list)
      ? list.find((r: any[]) => Math.abs((Number(r[0]) || 0) - target) < 0.001)
      : null;
    return row ? { name: String(row[1] || "").trim(), price: Number(row[2]) || 0 } : { name: "", price: 0 };
  }

  function ivLine() {
    if (t !== "VSD") return { h: "", v: 0 };
    const info = invInfo(k, inv), r = info.price, n = s;
    const nm = info.name ? ' · ' + esc(info.name) : '';
    return { h: '<div class="ln"><span>Inverter ' + IVN[inv] + nm + ' \u00b7 ' + kw(k) + ' kW x ' + n + ' unit' + (r ? '' : ' (harga belum diisi)') + '</span><span>' + rp(P(r) * n) + '</span></div>', v: P(r) * n };
  }

  function invAdmin() {
    if (t !== "VSD") return "";
    const rows = (W.INV && W.INV[admInv]) || [];
    return '<section class="ac"><div class="as-row"><h2>Harga Inverter (per Unit)</h2><button type="button" class="btn sm-btn' + (pastePanel === "inv" ? ' active-paste' : '') + '" data-a="toggle-paste" data-v="inv">Tempel dari Excel</button></div>'
      + '<div class="inv-brand-tabs">' + seg("admi", [["abb", "ABB"], ["cue", "CUE"]], admInv) + '</div>'
      + (pasteNotice && pasteNoticeTarget === "inv" ? '<div class="msg ' + (pasteNoticeBad ? 'bad' : 'ok') + '" style="margin:0 0 12px">' + esc(pasteNotice) + '</div>' : '')
      + pasteBoxHtml("inv")
      + '<div class="er-head er-inv-head"><span>kW</span><span>Nama Barang</span><span>Price (Nett)</span><span></span></div>'
      + '<div>' + rows.map((r: any[], i: number) => '<div class="er er-inv' + (pastedInvRows.has(i) ? ' just-pasted' : '') + '"><input data-ji="' + i + '" data-jf="k" inputmode="decimal" aria-label="Daya kW" placeholder="0,55" value="' + (r[0] ? kw(r[0]) : "") + '"><input data-ji="' + i + '" data-jf="n" type="text" aria-label="Nama Barang" placeholder="Tipe / nama inverter" value="' + esc(r[1] || "") + '"><input data-ji="' + i + '" data-jf="p" inputmode="numeric" aria-label="Price Nett (Rp)" placeholder="0" value="' + fmtNum(Number(r[2]) || 0) + '"><button class="btn" data-a="deli" data-v="' + i + '">Hapus</button></div>').join("") + '</div>'
      + '<div class="bar"><button class="btn" data-a="addi">Tambah baris</button></div>'
      + '<p class="adm-tip">Tips: Bisa langsung tekan Ctrl+V dari Excel di sel tabel mana saja (1 atau banyak baris sekaligus).</p>'
      + '<p class="note">Dihitung otomatis: Single memakai 1 unit inverter, Double Booster memakai 2 unit, dengan daya mengikuti daya motor.</p></section>';
  }

  function unit(it: any) {
    const row = D[it.t][it.s].find((r: number[]) => r[0] == it.k);
    const pnl = row ? row[1] : 0;
    const pn = P(pnl);
    const sul = it.su.t ? ((D.SENSOR.suction[it.su.t]) || 0) * it.su.q : 0;
    const a = it.su.t ? P((D.SENSOR.suction[it.su.t]) || 0) * it.su.q : 0;
    const dil = it.di.t ? ((D.SENSOR.discharge[it.di.t]) || 0) * it.di.q : 0;
    const b = it.di.t ? P((D.SENSOR.discharge[it.di.t]) || 0) * it.di.q : 0;
    const l = pnl + sul + dil;
    const ivData = it.iv ? invInfo(it.k, it.iv) : { name: "", price: 0 };
    const ivr = ivData.price, ivn = it.iv ? it.s : 0, ivl = ivr * ivn, c = P(ivr) * ivn;
    return { pn, su: a, di: b, iv: c, ivr, ivName: ivData.name, pnl, sul, dil, ivl, u: pn + a + b + c, l: l + ivl, ok: !!row };
  }

  function resetCfgFields() {
    pq = 1;
    su = { t: "", q: 1 };
    di = { t: "", q: 1 };
    pm = { t: "grundfos", pn: "", br: "", rpm: "", fr: "", ct: "" };
    pmErr = "";
  }

  function closeCfgAnimated(restoreCart = false) {
    if (closingTimer !== null) { window.clearTimeout(closingTimer); closingTimer = null; }
    const ovEl = document.querySelector(".cfg-ov") as HTMLElement | null;
    if (!ovEl) {
      cfgOpen = false; cfgExpanded = false; editIdx = null;
      if (restoreCart && cart.length) { cartOpen = true; cartAnim = true; }
      render();
      return;
    }
    ovEl.classList.add("is-closing");
    closingTimer = window.setTimeout(() => {
      closingTimer = null;
      cfgOpen = false; cfgExpanded = false; editIdx = null;
      if (restoreCart && cart.length) { cartOpen = true; cartAnim = true; }
      render();
    }, 210);
  }

  function closeCartAnimated() {
    if (closingTimer !== null) { window.clearTimeout(closingTimer); closingTimer = null; }
    const ovEl = document.querySelector(".cd-ov") as HTMLElement | null;
    if (!ovEl) {
      cartOpen = false; cartExpanded = false;
      render();
      return;
    }
    ovEl.classList.add("is-closing");
    closingTimer = window.setTimeout(() => {
      closingTimer = null;
      cartOpen = false; cartExpanded = false;
      render();
    }, 210);
  }

  function addCart(): boolean {
    if (!D[t][s].some((r: number[]) => r[0] == k)) return false;
    const pe = pumpOk();
    if (pe) { pmErr = pe; return false; }
    pmErr = "";
    const wasEdit = editIdx !== null && !!cart[editIdx];
    const it = { t, s, k, su: { t: su.t, q: su.t ? su.q : 1 }, di: { t: di.t, q: di.t ? di.q : 1 }, pm: pmv(), iv: t === "VSD" ? inv : "", qty: pq };
    if (wasEdit && editIdx !== null) {
      cart[editIdx] = it;
    } else {
      const m = cart.find(x => x.t === it.t && x.s === it.s && x.k == it.k && x.su.t === it.su.t && x.su.q === it.su.q && x.di.t === it.di.t && x.di.q === it.di.q && JSON.stringify(x.pm) === JSON.stringify(it.pm) && (x.iv || "") === it.iv);
      if (m) m.qty += it.qty; else cart.push(it);
    }
    resetCfgFields();
    closeCfgAnimated(wasEdit);
    return true;
  }

  function bdHtml(it: any, p: any) {
    const parts = [
      '<div class="ln"><span>Panel Standard' + (p.ok ? '' : ' (tidak tersedia)') + '</span><span>' + rp(p.pnl) + '</span></div>',
      it.iv ? '<div class="ln"><span>Inverter ' + IVN[it.iv] + (p.ivName ? ' · ' + esc(p.ivName) : '') + ' x ' + it.s + ' unit' + (p.ivr ? '' : ' (harga belum diisi)') + '</span><span>' + rp(p.ivl) + '</span></div>' : '',
      it.su.t ? '<div class="ln"><span>Sensor Suction · ' + it.su.t + ' x ' + it.su.q + (p.sul ? '' : ' (harga belum diisi)') + '</span><span>' + rp(p.sul) + '</span></div>' : '',
      it.di.t ? '<div class="ln"><span>Sensor Discharge · ' + it.di.t + ' x ' + it.di.q + (p.dil ? '' : ' (harga belum diisi)') + '</span><span>' + rp(p.dil) + '</span></div>' : ''
    ].filter(Boolean).join("");
    return '<div class="bd">'
      + '<div class="bd-items">' + parts + '</div>'
      + '<div class="ln"><b>Harga / unit</b><b>' + rp(p.u) + '</b></div></div>';
  }

  function floatingCartBar() {
    if (!cart.length) return "";
    const totalQty = cart.reduce((a, x) => a + x.qty, 0);
    const totalFinal = cart.reduce((a, it) => a + unit(it).u * it.qty, 0);
    const starterList = Array.from(new Set(cart.map(it => N[it.t]))).join(", ");
    return '<div class="fcb-wrap">'
      + '<button type="button" class="fcb" data-a="open-cart" aria-label="Buka rincian pesanan tersimpan">'
      + '<div class="fcb-l">'
      + '<span class="fcb-badge">' + totalQty + '</span>'
      + '<div class="fcb-txt"><strong>Pesanan Tersimpan</strong><span>' + cart.length + ' item · ' + esc(starterList) + '</span></div>'
      + '</div>'
      + '<div class="fcb-r">'
      + '<div class="fcb-tot"><small>Total Estimasi</small><b>' + rp(totalFinal) + '</b></div>'
      + '<span class="fcb-cta">Lihat Rincian</span>'
      + '</div>'
      + '</button></div>';
  }

  function cartDrawer() {
    if (!cartOpen || !cart.length) return "";
    let g = 0;
    const items = cart.map((it, i) => {
      const p = unit(it), sub = p.u * it.qty; g += sub;
      return '<div class="ci"><div class="ci-top"><div><b>' + N[it.t] + ' · ' + S[it.s] + '</b><div class="ci-kw">' + it.s + ' x ' + kw(it.k) + ' kW' + (p.ok ? '' : ' (tidak tersedia)') + '</div></div>'
        + '<div class="ci-acts"><button type="button" class="btn sm-btn" data-a="edit" data-v="' + i + '">Edit</button><button type="button" class="btn sm-btn danger-btn" data-a="rm" data-v="' + i + '">Hapus</button></div></div>'
        + pmHtml(it.pm)
        + bdHtml(it, p) + '<div class="cr"><div class="qt"><button type="button" class="btn" data-a="dec" data-v="' + i + '" aria-label="Kurangi">−</button><span>' + it.qty + '</span><button type="button" class="btn" data-a="inc" data-v="' + i + '" aria-label="Tambah">+</button></div>'
        + '<div class="ci-sub"><div class="sm">Subtotal</div><b>' + rp(sub) + '</b></div></div></div>';
    }).join("");
    const totalQty = cart.reduce((a, x) => a + x.qty, 0);
    return '<div class="ov cd-ov' + (cartAnim ? ' anim-in' : '') + '" data-a="close-cart-bg">'
      + '<div class="cd-sheet' + (cartExpanded ? ' is-expanded' : '') + '" role="dialog" aria-modal="true" aria-label="Rincian Pesanan Tersimpan">'
      + '<div class="sheet-strip" data-sheet-strip="cart" data-a="toggle-cart-snap" role="button" tabindex="0" aria-label="' + (cartExpanded ? 'Perkecil tampilan pesanan' : 'Perluas tampilan pesanan') + '">'
      + '<span class="sheet-pill"></span>'
      + '<span class="sheet-hint">' + (cartExpanded ? 'Turunkan ▾' : 'Naikkan ▴') + '</span>'
      + '</div>'
      + '<div class="cd-head"><div><h3>Pesanan Tersimpan</h3><p class="sm" style="margin:2px 0 0">' + cart.length + ' item · ' + totalQty + ' panel tersimpan</p></div>'
      + '<button type="button" class="md-x" data-a="close-cart" aria-label="Tutup">&times;</button></div>'
      + '<div class="cd-layout">'
      + '<div class="cd-body" data-scroll-keep="cd-body">' + items + '</div>'
      + '<div class="cd-foot">'
      + '<div><div class="cd-sum-title">Ringkasan Total Pesanan</div>'
      + '<div class="res tot"><small>Total (' + cart.length + ' item · ' + totalQty + ' panel)</small>'
      + '<div class="tl" style="margin-top:8px;padding-top:10px"><small>Total Harga</small><div class="p">' + rp(g) + '</div></div></div></div>'
      + '<div class="cd-actions"><button type="button" class="btn" data-a="close-cart">+ Tambah Item</button><button type="button" class="btn pri" data-a="order">Pesan Sekarang</button></div>'
      + '</div></div></div></div>';
  }

  let ord: any = null, busy = false, ofm: any = null;
  let SHEET = { url: "", token: "" };
  const MAIL = "admin.engineer01@falentra.com";

  function entryNo() {
    const d = new Date(), z = (n: number) => String(n).padStart(2, "0"), r = Math.random().toString(36).slice(2, 5).toUpperCase();
    return "FML-" + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()) + "-" + r;
  }

  function buildPdf(no: string, F: any) {
    const J = (window as any).jspdf && (window as any).jspdf.jsPDF; if (!J) throw new Error("jspdf");
    const doc = new J({ orientation: "landscape", unit: "mm", format: "a4" });
    const PW = 297, m = 12; let y: number;
    const T = (str: any, x: number, yy: number, o?: any) => doc.text(Array.isArray(str) ? str : String(str), x, yy, o);
    doc.setFillColor(21, 30, 50); doc.rect(0, 0, PW, 24, "F");
    doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(16); T("CV. FAMILI", m, 11);
    doc.setFontSize(11); T("FORM PERMINTAAN PERAKITAN PANEL", m, 18);
    doc.setFontSize(10); T("No. Entri: " + no, PW - m, 11, { align: "right" });
    T(new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }), PW - m, 18, { align: "right" });
    doc.setTextColor(21, 30, 50); doc.setFont("helvetica", "normal");
    y = 33;
    T("Nama Customer: " + F.c, m, y);
    T("Nama Pemesan: " + F.p + " (" + (role === "sales" ? "Sales" : role === "admin" ? "Admin" : "Umum") + ")", PW / 2, y);
    y += 7;
    T("Waktu selesai / pengambilan: " + new Date(F.d + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }), m, y);
    y += 8;
    const cols: Array<[string, number]> = [["No", 10], ["Spesifikasi Panel", 76], ["Sensor", 76], ["Qty", 18], ["Harga/unit", 46], ["Subtotal", 47]];
    const head = () => {
      let x = m; doc.setFillColor(220, 228, 242); doc.rect(m, y, 273, 8, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8.5);
      cols.forEach(c => { T(c[0], x + 2, y + 5.3); x += c[1]; });
      y += 8; doc.setFont("helvetica", "normal");
    };
    head();
    let g = 0;
    doc.setDrawColor(203, 213, 225);
    cart.forEach((it, i) => {
      if (y > 178) { doc.addPage(); y = 16; head(); }
      const p = unit(it), sub = p.u * it.qty; g += sub;
      const cells = [
        String(i + 1),
        doc.splitTextToSize(N[it.t] + " - " + S[it.s] + " - " + it.s + " x " + kw(it.k) + " kW", 72),
        [it.su.t ? "Suction: " + it.su.t + " x " + it.su.q : "Suction: -", it.di.t ? "Discharge: " + it.di.t + " x " + it.di.q : "Discharge: -"],
        String(it.qty), rp(p.u), rp(sub)
      ];
      let x = m; doc.setFontSize(8.5);
      cells.forEach((c, j) => { T(c, x + 2, y + 5); x += cols[j][1]; });
      y += 14;
      const pl = (it.iv ? ["Inverter: " + IVN[it.iv] + (p.ivName ? " - " + p.ivName : "") + " x " + it.s + " unit"] : []).concat(pmLines(it.pm));
      if (pl.length) {
        doc.setFontSize(8); doc.setTextColor(71, 85, 105);
        const ps = doc.splitTextToSize(pl.join("  |  "), 265);
        T(ps, m + 2, y - 1); y += ps.length * 3.6;
        doc.setTextColor(21, 30, 50); doc.setFontSize(8.5);
      }
      doc.line(m, y, m + 273, y);
    });
    y += 8; if (y > 165) { doc.addPage(); y = 20; }
    const tx = PW - m - 90;
    doc.setFont("helvetica", "bold"); doc.setFontSize(12); T("TOTAL HARGA", tx, y + 2); T(rp(g), PW - m, y + 2, { align: "right" });
    y += 18; if (y > 165) { doc.addPage(); y = 20; }
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    T("Dibuat oleh,", m + 10, y); T("Diterima Admin Engineer,", PW - m - 70, y);
    doc.line(m + 10, y + 22, m + 70, y + 22); doc.line(PW - m - 70, y + 22, PW - m - 10, y + 22);
    doc.setFontSize(8); doc.setTextColor(100, 116, 139);
    T("Form ini dibuat otomatis dari aplikasi Pricelist Panel CV. Famili. No. Entri " + no + ".", m, 203);
    return doc.output("arraybuffer");
  }

  async function order(F: any) {
    if (busy || !cart.length) return;
    busy = true; const no = entryNo();
    try {
      const bl = new Blob([buildPdf(no, F)], { type: "application/pdf" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "Permintaan-Perakitan-Panel-" + no + ".pdf"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      let sent: any = { st: "none" };
      if (SHEET.url) { try { sent = await sheetPost(no, F); } catch { sent = { st: "fail" }; } }
      ord = { no, st: "ok", sent };
    } catch (e: any) {
      ord = { no, st: (e && e.code === "declined") ? "declined" : "err" };
    }
    busy = false; render();
  }

  function minDate() {
    const d = new Date(); d.setDate(d.getDate() + 7);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function submitOrder() {
    const f = ofm; f.c = (f.c || "").trim(); f.p = (f.p || "").trim();
    if (!f.c || !f.p) { f.e = "Isi nama customer dan nama pemesan."; render(); return; }
    if (!f.d || f.d < minDate()) { f.e = "Pilih tanggal selesai minimal 1 minggu dari hari ini."; render(); return; }
    const F = { c: f.c, p: f.p, d: f.d }; ofm = null; render(); order(F);
  }

  function ordForm() {
    if (!ofm) return "";
    const md = minDate();
    return '<div class="ov"><div class="md" role="dialog" aria-modal="true"><p><b>Form permintaan perakitan panel</b></p>'
      + '<label for="oc">Nama customer</label><input id="oc" data-of="c" maxlength="60" value="' + esc(ofm.c) + '">'
      + '<label for="op">Nama pemesan</label><input id="op" data-of="p" maxlength="60" value="' + esc(ofm.p) + '"' + (role === "sales" ? ' readonly' : '') + '>'
      + '<label for="od">Waktu selesai / pengambilan</label><input id="od" type="date" data-of="d" min="' + md + '" value="' + esc(ofm.d) + '">'
      + '<p class="note">Minimal 1 minggu dari hari ini (mulai ' + md.split("-").reverse().join("-") + ').</p>'
      + (ofm.e ? '<div class="msg bad">' + esc(ofm.e) + '</div>' : '')
      + '<div class="bar"><button class="btn" data-a="ocancel">Batal</button><button class="btn pri" data-a="osubmit">Submit permintaan</button></div></div></div>';
  }

  async function sheetSend(payload: any) {
    try {
      const r = await fetch(SHEET.url, { method: "POST", body: JSON.stringify(payload) });
      const txt = (await r.text()).trim();
      return txt === "ok" ? { st: "ok" } : { st: "err", t: txt.slice(0, 140) };
    } catch {
      return { st: navigator.onLine === false ? "fail" : "unk" };
    }
  }

  function sheetPost(no: string, F: any) {
    const items = cart.map(it => {
      const p = unit(it);
      return {
        jenis: N[it.t], seri: S[it.s], kw: it.k, qty: it.qty,
        inverter: it.iv ? IVN[it.iv] + (p.ivName ? " - " + p.ivName : "") + " x " + it.s + " unit" : "",
        suction: it.su.t ? it.su.t + " x " + it.su.q : "-",
        discharge: it.di.t ? it.di.t + " x " + it.di.q : "-",
        pompa: pmLines(it.pm).filter(l => l.indexOf("Catatan") !== 0).join("; "),
        catatan: it.pm.ct || "",
        list: p.l, diskon: p.l - p.u, final: p.u, subtotal: p.u * it.qty
      };
    });
    return sheetSend({
      token: SHEET.token, no, waktu: new Date().toLocaleString("id-ID"), pemesan: F.p,
      peran: role === "sales" ? "Sales" : role === "admin" ? "Admin" : "Umum",
      customer: F.c, selesai: F.d, items, total: items.reduce((a, x) => a + x.subtotal, 0)
    });
  }

  async function shTest() {
    if (!SHEET.url) { msg = "Isi URL Google Apps Script dulu."; bad = true; render(); return; }
    msg = "Mengirim tes..."; bad = false; render();
    const r = await sheetSend({
      token: SHEET.token, no: "TES-" + Date.now(), waktu: new Date().toLocaleString("id-ID"),
      pemesan: "Tes", peran: "Admin", customer: "Tes koneksi", selesai: "",
      items: [{ jenis: "TES", seri: "-", kw: 0, qty: 1, suction: "-", discharge: "-", pompa: "-", catatan: "", list: 0, diskon: 0, final: 0, subtotal: 0 }],
      total: 0
    });
    if (r.st === "ok") { msg = "Tes berhasil. Cek sheet Pesanan: harus ada baris baru bertanda TES."; bad = false; }
    else if (r.st === "err") { msg = "Spreadsheet menjawab: " + r.t; bad = true; }
    else if (r.st === "unk") { msg = "Tes dikirim, tapi balasannya tidak bisa dibaca. Cek sheet Pesanan: kalau ada baris TES, berarti berhasil."; bad = false; }
    else { msg = "Tes gagal terkirim. Periksa koneksi internet dan URL."; bad = true; }
    render();
  }

  function ordModal() {
    if (!ord) return "";
    return '<div class="ov"><div class="md" role="dialog" aria-modal="true">'
      + (ord.st === "ok" ? '<p><b>Terima kasih telah memesan panel dari CV. Famili.</b></p><p>Silakan email file PDF yang terdownload ke <b>' + MAIL + '</b>.</p><p class="sm">No. Entri: ' + ord.no + '</p>' + (ord.sent.st === "ok" ? '<p class="sm">Data pesanan tercatat di spreadsheet admin.</p>' : ord.sent.st === "err" ? '<p class="sm">Spreadsheet menolak data (' + esc(ord.sent.t) + '). Beri tahu admin.</p>' : ord.sent.st === "unk" ? '<p class="sm">Data dikirim ke spreadsheet, tetapi tidak bisa dipastikan masuk. Admin mohon cek.</p>' : ord.sent.st === "fail" ? '<p class="sm">Data pesanan belum terkirim ke spreadsheet. Periksa koneksi internet dan beri tahu admin.</p>' : '')
        : ord.st === "declined" ? '<p><b>Unduhan PDF dibatalkan.</b></p><p>Tekan Pesan sekarang lagi dan izinkan unduhan, lalu email file PDF ke <b>' + MAIL + '</b>.</p>'
          : '<p><b>PDF belum bisa dibuat atau diunduh.</b></p><p>Coba lagi, atau hubungi admin engineer di ' + MAIL + '.</p>')
      + '<div class="bar"><button class="btn pri" data-a="closeo">OK</button></div></div></div>';
  }

  let pm: any = { t: "grundfos", pn: "", br: "", rpm: "", fr: "", ct: "" }, pmErr = "";
  function pmv() {
    const c = (x: any) => String(x || "").trim();
    return pm.t === "grundfos" ? { t: "grundfos", pn: c(pm.pn), ct: c(pm.ct) } : { t: "nongrundfos", br: c(pm.br), rpm: c(pm.rpm), fr: c(pm.fr), ct: c(pm.ct) };
  }
  function pumpOk() {
    const v = pmv();
    if (v.t === "grundfos") return v.pn ? "" : "Isi Part Number Pompa.";
    return v.br && v.rpm && v.fr ? "" : "Isi Brand Pompa, RPM Motor, dan Frequency.";
  }
  function pmLines(p: any) {
    if (!p) return [];
    const o: string[] = [];
    if (p.t === "grundfos") { o.push("Pompa: Grundfos"); if (p.pn) o.push("Part Number: " + p.pn); }
    else { o.push("Pompa: Non Grundfos"); if (p.br) o.push("Brand: " + p.br); if (p.rpm) o.push("RPM Motor: " + p.rpm); if (p.fr) o.push("Frequency: " + p.fr); }
    if (p.ct) o.push("Catatan Pompa: " + p.ct);
    return o;
  }
  function pmHtml(p: any) { return '<div class="sm">' + esc(pmLines(p).join(" · ")) + '</div>'; }
  function pumpBlock() {
    const g = pm.t === "grundfos";
    const I = (f: string, lb: string, ph: string) => '<div><label for="pm-' + f + '">' + lb + '</label><input id="pm-' + f + '" data-pm="' + f + '" maxlength="60" placeholder="' + ph + '" value="' + esc(pm[f]) + '"></div>';
    return '<div class="pmb"><div class="cfg-grid-2"><div><label>Type Pompa</label><div class="rd"><label><input type="radio" name="ptype" value="grundfos"' + (g ? " checked" : "") + '>Grundfos</label><label><input type="radio" name="ptype" value="nongrundfos"' + (g ? "" : " checked") + '>Non Grundfos</label></div></div>'
      + (g ? I("pn", "Part Number Pompa", "Contoh: 1234567") : I("br", "Brand Pompa", "Contoh: Ebara"))
      + '</div>'
      + (g ? '' : '<div class="pg">' + I("rpm", "RPM Motor", "Contoh: 2900") + I("fr", "Frequency", "Contoh: 50 Hz") + '</div>')
      + '<label for="pm-ct">Tambahkan Catatan (opsional)</label><textarea id="pm-ct" data-pm="ct" maxlength="200" rows="1" placeholder="Catatan tambahan spesifikasi...">' + esc(pm.ct) + '</textarea>'
      + (pmErr ? '<div class="msg bad">' + esc(pmErr) + '</div>' : '') + '</div>';
  }

  const GUIDE_HTML = "<h2 class=\"gg\">Transfer Mechanism</h2><section class=\"gc\"><h3>1. Normal Transfer</h3><svg viewBox=\"0 20 600 260\" role=\"img\" aria-label=\"Normal transfer\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"32\" y=\"118\" width=\"146\" height=\"148\" fill=\"#d9ecf5\"/><line x1=\"30\" y1=\"118\" x2=\"180\" y2=\"118\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M30 78V268H180V78\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"402\" y=\"165\" width=\"146\" height=\"101\" fill=\"#d9ecf5\"/><line x1=\"400\" y1=\"165\" x2=\"550\" y2=\"165\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M400 110V268H550V110\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"270\" y=\"185\" width=\"46\" height=\"18\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M252 242L238 260M288 242L302 260\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"230\" y=\"260\" width=\"80\" height=\"8\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><circle cx=\"270\" cy=\"215\" r=\"30\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><circle cx=\"270\" cy=\"215\" r=\"11\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M180 215H248\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"250,215 239,208 239,222\" fill=\"#151E32\"/><path d=\"M316 194H336Q352 194 352 178V104Q352 88 368 88H420Q436 88 436 104V152\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"436,158 429,147 443,147\" fill=\"#151E32\"/><line x1=\"125\" y1=\"44\" x2=\"125\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"125\" cy=\"44\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"152\" cy=\"44\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"152\" y=\"50\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><line x1=\"510\" y1=\"76\" x2=\"510\" y2=\"215\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"510\" cy=\"76\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"536\" cy=\"76\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"536\" y=\"82\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch / Electrode</span></li><li class=\"nt\">Suction Reservoir: menggunakan output dengan pipa</li><li class=\"nt\">Discharge Reservoir: output langsung pipa tanpa solenoid valve / floating valve</li></ul></section><section class=\"gc\"><h3>2. Discharge Reservoir Menggunakan Floating Valve / Ball Tap</h3><svg viewBox=\"0 20 600 260\" role=\"img\" aria-label=\"Discharge reservoir dengan floating valve\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"22\" y=\"118\" width=\"126\" height=\"148\" fill=\"#d9ecf5\"/><line x1=\"20\" y1=\"118\" x2=\"150\" y2=\"118\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M20 78V268H150V78\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"215\" y=\"185\" width=\"46\" height=\"18\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M197 242L183 260M233 242L247 260\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"175\" y=\"260\" width=\"80\" height=\"8\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><circle cx=\"215\" cy=\"215\" r=\"30\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><circle cx=\"215\" cy=\"215\" r=\"11\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M150 215H193\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"195,215 184,208 184,222\" fill=\"#151E32\"/><rect x=\"262\" y=\"96\" width=\"52\" height=\"84\" rx=\"12\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><line x1=\"270\" y1=\"172\" x2=\"306\" y2=\"104\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M288 180V194\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"345\" y1=\"150\" x2=\"345\" y2=\"194\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"345\" cy=\"150\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"372\" cy=\"150\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"372\" y=\"156\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">2</text><line x1=\"105\" y1=\"44\" x2=\"105\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"105\" cy=\"44\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"131\" cy=\"44\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"131\" y=\"50\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><circle cx=\"288\" cy=\"74\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"288\" y=\"80\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">3</text><rect x=\"432\" y=\"170\" width=\"146\" height=\"96\" fill=\"#d9ecf5\"/><line x1=\"430\" y1=\"170\" x2=\"580\" y2=\"170\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M430 110V268H580V110\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M261 194H395Q412 194 412 178V72Q412 56 428 56H470Q486 56 486 72V112\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"486\" y1=\"124\" x2=\"538\" y2=\"170\" stroke=\"#f28c28\" stroke-width=\"4\"/><rect x=\"479\" y=\"117\" width=\"14\" height=\"14\" fill=\"#f28c28\"/><circle cx=\"538\" cy=\"170\" r=\"13\" fill=\"#f28c28\"/><circle cx=\"458\" cy=\"96\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"458\" y=\"102\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">4</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch / Electrode</span></li><li><span class=\"mk\">2</span><span>Sensor Discharge: Pressure Switch / Pressure Transmitter</span></li><li><span class=\"mk\">3</span><span>Pressure Tank</span></li><li><span class=\"mk\">4</span><span>Floating valve / ball tap pada input discharge reservoir</span></li><li class=\"nt\">Suction Reservoir: menggunakan output dengan pipa</li><li class=\"nt\">Discharge Reservoir: input reservoir menggunakan floating valve</li></ul></section><section class=\"gc\"><h3>3. Discharge Reservoir Menggunakan Solenoid Valve</h3><svg viewBox=\"0 20 600 280\" role=\"img\" aria-label=\"Discharge reservoir dengan solenoid valve\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"22\" y=\"118\" width=\"126\" height=\"148\" fill=\"#d9ecf5\"/><line x1=\"20\" y1=\"118\" x2=\"150\" y2=\"118\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M20 78V268H150V78\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"215\" y=\"185\" width=\"46\" height=\"18\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M197 242L183 260M233 242L247 260\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"175\" y=\"260\" width=\"80\" height=\"8\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><circle cx=\"215\" cy=\"215\" r=\"30\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><circle cx=\"215\" cy=\"215\" r=\"11\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M150 215H193\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"195,215 184,208 184,222\" fill=\"#151E32\"/><rect x=\"262\" y=\"96\" width=\"52\" height=\"84\" rx=\"12\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><line x1=\"270\" y1=\"172\" x2=\"306\" y2=\"104\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M288 180V194\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"345\" y1=\"150\" x2=\"345\" y2=\"194\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"345\" cy=\"150\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"372\" cy=\"150\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"372\" y=\"156\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">2</text><line x1=\"105\" y1=\"44\" x2=\"105\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"105\" cy=\"44\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"131\" cy=\"44\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"131\" y=\"50\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><circle cx=\"288\" cy=\"74\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"288\" y=\"80\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">3</text><rect x=\"432\" y=\"170\" width=\"146\" height=\"96\" fill=\"#d9ecf5\"/><line x1=\"430\" y1=\"170\" x2=\"580\" y2=\"170\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M430 110V268H580V110\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M261 194H395Q412 194 412 178V72Q412 56 428 56H470Q486 56 486 72V150\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"486,160 479,149 493,149\" fill=\"#151E32\"/><polygon points=\"429,42 449,56 429,70\" fill=\"#f28c28\"/><polygon points=\"469,42 449,56 469,70\" fill=\"#f28c28\"/><line x1=\"449\" y1=\"34\" x2=\"449\" y2=\"56\" stroke=\"#f28c28\" stroke-width=\"4\"/><rect x=\"435\" y=\"12\" width=\"28\" height=\"22\" fill=\"#f28c28\"/><text x=\"449\" y=\"28\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"700\" fill=\"#fff\" font-family=\"system-ui,sans-serif\">SV</text><circle cx=\"494\" cy=\"26\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"494\" y=\"32\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">4</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch / Electrode</span></li><li><span class=\"mk\">2</span><span>Sensor Discharge: Pressure Switch / Pressure Transmitter</span></li><li><span class=\"mk\">3</span><span>Pressure Tank</span></li><li><span class=\"mk\">4</span><span>Solenoid valve (SV) pada input discharge reservoir</span></li><li class=\"nt\">Suction Reservoir: menggunakan output dengan pipa</li><li class=\"nt\">Discharge Reservoir: input reservoir menggunakan solenoid valve</li></ul></section><section class=\"gc\"><h3>4. Discharge Multi Connecting Reservoir</h3><svg viewBox=\"0 20 600 260\" role=\"img\" aria-label=\"Multi reservoir saling berhubungan\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"22\" y=\"118\" width=\"126\" height=\"148\" fill=\"#d9ecf5\"/><line x1=\"20\" y1=\"118\" x2=\"150\" y2=\"118\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M20 78V268H150V78\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"215\" y=\"185\" width=\"46\" height=\"18\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M197 242L183 260M233 242L247 260\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"175\" y=\"260\" width=\"80\" height=\"8\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><circle cx=\"215\" cy=\"215\" r=\"30\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><circle cx=\"215\" cy=\"215\" r=\"11\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M150 215H193\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"195,215 184,208 184,222\" fill=\"#151E32\"/><rect x=\"262\" y=\"96\" width=\"52\" height=\"84\" rx=\"12\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><line x1=\"270\" y1=\"172\" x2=\"306\" y2=\"104\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M288 180V194\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"345\" y1=\"150\" x2=\"345\" y2=\"194\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"345\" cy=\"150\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"372\" cy=\"150\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"372\" y=\"156\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">2</text><line x1=\"105\" y1=\"44\" x2=\"105\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"105\" cy=\"44\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"131\" cy=\"44\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"131\" y=\"50\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><circle cx=\"288\" cy=\"74\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"288\" y=\"80\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">3</text><rect x=\"410\" y=\"170\" width=\"78\" height=\"96\" fill=\"#d9ecf5\"/><line x1=\"408\" y1=\"170\" x2=\"490\" y2=\"170\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M408 110V268H490V110\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"510\" y=\"170\" width=\"78\" height=\"96\" fill=\"#d9ecf5\"/><line x1=\"508\" y1=\"170\" x2=\"590\" y2=\"170\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M508 110V268H590V110\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"488\" y=\"242\" width=\"22\" height=\"12\" fill=\"#f28c28\"/><path d=\"M261 194H375Q392 194 392 178V72Q392 56 408 56H449V150\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"449,160 442,149 456,149\" fill=\"#151E32\"/><path d=\"M449 56H549V150\" fill=\"none\" stroke=\"#f28c28\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"549,160 542,149 556,149\" fill=\"#f28c28\"/><line x1=\"572\" y1=\"84\" x2=\"572\" y2=\"215\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"572\" cy=\"84\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"572\" cy=\"52\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"572\" y=\"58\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch / Electrode (suction reservoir dan reservoir discharge)</span></li><li><span class=\"mk\">2</span><span>Sensor Discharge: Pressure Switch / Pressure Transmitter</span></li><li><span class=\"mk\">3</span><span>Pressure Tank</span></li><li class=\"nt\">Suction Reservoir: menggunakan output dengan pipa</li><li class=\"nt\">Discharge Reservoir: input langsung pipa untuk lebih dari satu reservoir yang saling berhubungan</li></ul></section><section class=\"gc\"><h3>5. Discharge Multi Reservoir Tidak Saling Berhubungan</h3><svg viewBox=\"0 20 600 260\" role=\"img\" aria-label=\"Multi reservoir tidak saling berhubungan\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"22\" y=\"118\" width=\"126\" height=\"148\" fill=\"#d9ecf5\"/><line x1=\"20\" y1=\"118\" x2=\"150\" y2=\"118\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M20 78V268H150V78\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"215\" y=\"185\" width=\"46\" height=\"18\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M197 242L183 260M233 242L247 260\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"175\" y=\"260\" width=\"80\" height=\"8\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><circle cx=\"215\" cy=\"215\" r=\"30\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><circle cx=\"215\" cy=\"215\" r=\"11\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M150 215H193\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"195,215 184,208 184,222\" fill=\"#151E32\"/><rect x=\"262\" y=\"96\" width=\"52\" height=\"84\" rx=\"12\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><line x1=\"270\" y1=\"172\" x2=\"306\" y2=\"104\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M288 180V194\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"345\" y1=\"150\" x2=\"345\" y2=\"194\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"345\" cy=\"150\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"372\" cy=\"150\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"372\" y=\"156\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">2</text><line x1=\"105\" y1=\"44\" x2=\"105\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"105\" cy=\"44\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"131\" cy=\"44\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"131\" y=\"50\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><circle cx=\"288\" cy=\"74\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"288\" y=\"80\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">3</text><rect x=\"410\" y=\"170\" width=\"78\" height=\"96\" fill=\"#d9ecf5\"/><line x1=\"408\" y1=\"170\" x2=\"490\" y2=\"170\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M408 110V268H490V110\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"510\" y=\"170\" width=\"78\" height=\"96\" fill=\"#d9ecf5\"/><line x1=\"508\" y1=\"170\" x2=\"590\" y2=\"170\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M508 110V268H590V110\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M261 194H375Q392 194 392 178V72Q392 56 408 56H449V112\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"449\" y1=\"124\" x2=\"470\" y2=\"170\" stroke=\"#f28c28\" stroke-width=\"4\"/><rect x=\"442\" y=\"117\" width=\"14\" height=\"14\" fill=\"#f28c28\"/><circle cx=\"470\" cy=\"170\" r=\"13\" fill=\"#f28c28\"/><path d=\"M449 56H549V112\" fill=\"none\" stroke=\"#f28c28\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"549\" y1=\"124\" x2=\"572\" y2=\"170\" stroke=\"#f28c28\" stroke-width=\"4\"/><rect x=\"542\" y=\"117\" width=\"14\" height=\"14\" fill=\"#f28c28\"/><circle cx=\"572\" cy=\"170\" r=\"13\" fill=\"#f28c28\"/><circle cx=\"414\" cy=\"90\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"414\" y=\"96\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">4</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch / Electrode</span></li><li><span class=\"mk\">2</span><span>Sensor Discharge: Pressure Switch / Pressure Transmitter</span></li><li><span class=\"mk\">3</span><span>Pressure Tank</span></li><li><span class=\"mk\">4</span><span>Floating valve / solenoid valve pada tiap reservoir</span></li><li class=\"nt\">Suction Reservoir: menggunakan output dengan pipa</li><li class=\"nt\">Discharge Reservoir: reservoir lebih dari 1 unit dan tidak saling berhubungan wajib dipasang floating valve / solenoid valve</li></ul></section><h2 class=\"gg\">Distribution Mechanism</h2><section class=\"gc\"><h3>1. Normal Distribution</h3><svg viewBox=\"0 20 600 260\" role=\"img\" aria-label=\"Normal distribution\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"22\" y=\"118\" width=\"126\" height=\"148\" fill=\"#d9ecf5\"/><line x1=\"20\" y1=\"118\" x2=\"150\" y2=\"118\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M20 78V268H150V78\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"215\" y=\"185\" width=\"46\" height=\"18\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M197 242L183 260M233 242L247 260\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"175\" y=\"260\" width=\"80\" height=\"8\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><circle cx=\"215\" cy=\"215\" r=\"30\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><circle cx=\"215\" cy=\"215\" r=\"11\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M150 215H193\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"195,215 184,208 184,222\" fill=\"#151E32\"/><rect x=\"262\" y=\"96\" width=\"52\" height=\"84\" rx=\"12\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><line x1=\"270\" y1=\"172\" x2=\"306\" y2=\"104\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M288 180V194\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><line x1=\"345\" y1=\"150\" x2=\"345\" y2=\"194\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"345\" cy=\"150\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"372\" cy=\"150\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"372\" y=\"156\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">2</text><line x1=\"105\" y1=\"44\" x2=\"105\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"105\" cy=\"44\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"131\" cy=\"44\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"131\" y=\"50\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><circle cx=\"288\" cy=\"74\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"288\" y=\"80\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">3</text><path d=\"M261 194H460\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M460 150V238\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M460 150H512\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M460 194H512\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M460 238H512\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"512,136 532,150 512,164\" fill=\"#f28c28\"/><polygon points=\"552,136 532,150 552,164\" fill=\"#f28c28\"/><polygon points=\"512,180 532,194 512,208\" fill=\"#f28c28\"/><polygon points=\"552,180 532,194 552,208\" fill=\"#f28c28\"/><polygon points=\"512,224 532,238 512,252\" fill=\"#f28c28\"/><polygon points=\"552,224 532,238 552,252\" fill=\"#f28c28\"/><circle cx=\"532\" cy=\"108\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"532\" y=\"114\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">4</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch / Electrode</span></li><li><span class=\"mk\">2</span><span>Sensor Discharge: Pressure Switch / Pressure Transmitter</span></li><li><span class=\"mk\">3</span><span>Pressure Tank</span></li><li><span class=\"mk\">4</span><span>Valve jaringan perpipaan</span></li><li class=\"nt\">Suction Reservoir: menggunakan output dengan pipa</li><li class=\"nt\">Discharge: langsung ke valve jaringan perpipaan tanpa reservoir</li></ul></section><h2 class=\"gg\">Intake Mechanism</h2><section class=\"gc\"><h3>1. Normal Transfer</h3><svg viewBox=\"0 44 600 296\" role=\"img\" aria-label=\"Intake mechanism\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"0\" y=\"240\" width=\"600\" height=\"100\" fill=\"#efe6d8\"/><rect x=\"0\" y=\"240\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"22\" y=\"240\" width=\"146\" height=\"40\" fill=\"#fff\"/><rect x=\"22\" y=\"276\" width=\"146\" height=\"50\" fill=\"#d9ecf5\"/><line x1=\"20\" y1=\"276\" x2=\"170\" y2=\"276\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M20 240V328H170V240\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"109\" y=\"286\" width=\"22\" height=\"30\" rx=\"6\" fill=\"#CBD5E1\" stroke=\"#151E32\" stroke-width=\"3\"/><rect x=\"300\" y=\"158\" width=\"46\" height=\"18\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M282 215L268 232M318 215L332 232\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"260\" y=\"232\" width=\"80\" height=\"8\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><circle cx=\"300\" cy=\"188\" r=\"30\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><circle cx=\"300\" cy=\"188\" r=\"11\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><path d=\"M120 286V204Q120 188 136 188H262\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"268,188 257,181 257,195\" fill=\"#151E32\"/><path d=\"M346 167H372Q388 167 388 151V84Q388 68 404 68H450Q466 68 466 84V132\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"466,138 459,127 473,127\" fill=\"#151E32\"/><rect x=\"422\" y=\"145\" width=\"146\" height=\"93\" fill=\"#d9ecf5\"/><line x1=\"420\" y1=\"145\" x2=\"570\" y2=\"145\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M420 100V240H570V100\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><line x1=\"60\" y1=\"190\" x2=\"60\" y2=\"300\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"60\" cy=\"190\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"86\" cy=\"190\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"86\" y=\"196\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><circle cx=\"86\" cy=\"304\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"86\" y=\"310\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">2</text><line x1=\"535\" y1=\"66\" x2=\"535\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"535\" cy=\"66\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"561\" cy=\"66\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"561\" y=\"72\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text><text x=\"300\" y=\"298\" text-anchor=\"middle\" font-size=\"15\" fill=\"#8a6d4a\" font-family=\"system-ui,sans-serif\">Ground level</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch / Electrode</span></li><li><span class=\"mk\">2</span><span>Foot Valve</span></li><li class=\"nt\">Suction Reservoir: berupa danau, sungai, dll, berada di bawah ground level</li><li class=\"nt\">Discharge Reservoir: output langsung pipa tanpa solenoid valve / floating valve</li></ul></section><h2 class=\"gg\">Sewage Mechanism</h2><section class=\"gc\"><h3>Pompa submersible pada reservoir air kotor</h3><svg viewBox=\"0 36 600 244\" role=\"img\" aria-label=\"Sewage mechanism\"><rect x=\"0\" y=\"268\" width=\"600\" height=\"8\" fill=\"#CBD5E1\"/><rect x=\"32\" y=\"140\" width=\"256\" height=\"126\" fill=\"#d9ecf5\"/><line x1=\"30\" y1=\"140\" x2=\"290\" y2=\"140\" stroke=\"#6aa6c8\" stroke-width=\"2\"/><path d=\"M30 90V268H290V90\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\"/><rect x=\"180\" y=\"196\" width=\"18\" height=\"24\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"130\" y=\"172\" width=\"50\" height=\"84\" rx=\"12\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"4\"/><rect x=\"118\" y=\"256\" width=\"74\" height=\"12\" fill=\"#fff\" stroke=\"#151E32\" stroke-width=\"3\"/><path d=\"M198 208H232Q248 208 248 192V86Q248 70 264 70H350\" fill=\"none\" stroke=\"#151E32\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><polygon points=\"354,70 343,63 343,77\" fill=\"#151E32\"/><line x1=\"70\" y1=\"56\" x2=\"70\" y2=\"205\" stroke=\"#1d4ed8\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"70\" cy=\"56\" r=\"9\" fill=\"#1d4ed8\"/><circle cx=\"96\" cy=\"56\" r=\"14\" fill=\"#DCE4F2\" stroke=\"#151E32\" stroke-width=\"2\"/><text x=\"96\" y=\"62\" text-anchor=\"middle\" font-size=\"17\" font-weight=\"700\" fill=\"#151E32\" font-family=\"system-ui,sans-serif\">1</text></svg><ul class=\"lg2\"><li><span class=\"mk\">1</span><span>Sensor Suction: Float Switch (wajib untuk aplikasi sewage)</span></li></ul></section>";

  function guideView() {
    return '<div class="bar" style="margin:0 0 14px"><button class="btn" data-a="back">&larr; Kembali</button></div>'
      + '<h2 class="gt">Panduan Pemilihan Sensor &amp; Panel Pompa:</h2>'
      + '<ol class="gls">'
      + '<li><b>Pemilihan Sensor Pompa:</b> Sesuaikan dengan kondisi aktual <i>reservoir suction</i> dan <i>discharge</i>.</li>'
      + '<li><b>Panel VSD (Aplikasi Distribusi):</b> Wajib menggunakan <i>pressure transmitter</i>.</li>'
      + '<li><b>Panel DOL &amp; Star Delta:</b> Dapat menggunakan <i>pressure transmitter</i> atau <i>pressure switch</i> sesuai kebutuhan.</li>'
      + '<li><b>Sensor Elektroda:</b> Wajib menggunakan minimal 3 buah per <i>reservoir</i>.</li>'
      + '<li><b>Aplikasi Sewage (Air Kotor):</b> Wajib menggunakan <i>floating switch</i>.</li>'
      + '<li><b>Contoh Penerapan:</b> Lihat pada ilustrasi di bawah ini.</li></ol>'
      + GUIDE_HTML
      + '<div class="bar"><button class="btn" data-a="back">&larr; Kembali</button></div>';
  }

  function reqText() {
    const sn = (st: any) => st.t ? st.t + " x " + st.q + " pcs" : "Tanpa sensor";
    const d = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    return ["*PERMINTAAN HARGA PANEL " + TN[tier].toUpperCase() + "*", "Tanggal: " + d, "Sales: " + (qs.n || "-"), "Customer/Proyek: " + (qs.c || "-"), "", "Tipe Panel: " + TN[tier], "Jenis Panel: " + N[t], "Seri: " + S[s], "Daya Motor: " + s + " x " + kw(k) + " kW", "Sensor Suction: " + sn(su), "Sensor Discharge: " + sn(di)].concat(t === "VSD" ? ["Inverter: " + IVN[inv] + " x " + s + " unit"] : [], pmLines(pmv()), ["Catatan: " + (qs.x || "-")]).join("\n");
  }

  function reqCard() {
    const L = (id: string, f: string, lb: string, v: string) => '<label for="' + id + '">' + lb + '</label><input id="' + id + '" data-q="' + f + '" value="' + esc(v) + '">';
    return '<div class="res"><div class="p" style="font-size:1.15rem">Hubungi Admin Engineer untuk mendapatkan informasi Harga</div>'
      + '<p class="note">Isi data di bawah, lalu tekan tombol untuk menyalin permintaan ke clipboard.</p>'
      + L("qn", "n", "Nama sales (opsional)", qs.n) + L("qc", "c", "Customer / proyek (opsional)", qs.c) + L("qx", "x", "Catatan (opsional)", qs.x)
      + '<div class="bar"><button class="btn pri" data-a="wa">Kirim ke WA Admin</button></div>'
      + '</div>';
  }

  function wa() {
    const pe = pumpOk(); if (pe) { pmErr = pe; render(); return; } pmErr = "";
    const tx = reqText(); let ok = false;
    try {
      const ta = document.createElement("textarea"); ta.value = tx; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove();
    } catch { /* ignore */ }
    if (!ok && navigator.clipboard) navigator.clipboard.writeText(tx).then(() => { cok = true; render(); }, () => { /* ignore */ });
    copied = tx; cok = ok;
    render();
  }

  function tierRadio() {
    return '<div class="rd">' + Object.keys(TN).map(x => '<label><input type="radio" name="tier" value="' + x + '"' + (tier === x ? " checked" : "") + '>' + TN[x] + '</label>').join("") + '</div>';
  }

  function senBlock(key: string, st: any, id: string) {
    return '<div><label for="' + id + '-t">' + SEN[key] + '</label><div class="er2"><select id="' + id + '-t"><option value="">Tanpa sensor</option>' + SN.map(n => '<option' + (st.t === n ? " selected" : "") + '>' + n + '</option>').join("") + '</select>'
      + (st.t ? '<select id="' + id + '-q" aria-label="Jumlah">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(q => '<option value="' + q + '"' + (st.q == q ? " selected" : "") + '>' + q + ' pcs</option>').join("") + '</select>' : '') + '</div></div>';
  }

  function senLine(key: string, st: any) {
    if (!st.t) return { h: "", v: 0 };
    const u = P((D.SENSOR[key] && D.SENSOR[key][st.t]) || 0);
    return { h: '<div class="ln"><span>' + SEN[key] + ' · ' + st.t + ' x ' + st.q + (u ? '' : ' (harga belum diisi)') + '</span><span>' + rp(u * st.q) + '</span></div>', v: u * st.q };
  }

  function cfgModal() {
    if (!cfgOpen) return "";
    const rows = D[t][s];
    if (!rows.some((r: number[]) => r[0] == k)) k = rows[0][0];
    const r = rows.find((rowItem: number[]) => rowItem[0] == k);
    const priced = tier === "standard", pr = P(r[1]), sa = senLine("suction", su), sb = senLine("discharge", di), ivl = ivLine(), tot = pr + ivl.v + sa.v + sb.v;
    const subtot = tot * pq;
    return '<div class="ov cfg-ov' + (cfgAnim ? ' anim-in' : '') + '" data-a="close-cfg-bg">'
      + '<div class="md cfg-md' + (cfgExpanded ? ' is-expanded' : '') + '" role="dialog" aria-modal="true" aria-label="Konfigurasi Spesifikasi Panel">'
      + '<div class="sheet-strip" data-sheet-strip="cfg" data-a="toggle-cfg-snap" role="button" tabindex="0" aria-label="' + (cfgExpanded ? 'Perkecil tampilan modal' : 'Perluas tampilan modal') + '">'
      + '<span class="sheet-pill"></span>'
      + '<span class="sheet-hint">' + (cfgExpanded ? 'Turunkan ▾' : 'Naikkan ▴') + '</span>'
      + '</div>'
      + '<div class="cfg-head">'
      + '<div><span class="cfg-tag">' + N[t] + '</span><h2>' + (editIdx !== null ? 'Edit Spesifikasi Panel ' + N[t] : 'Konfigurasi Panel ' + N[t]) + '</h2></div>'
      + '<button type="button" class="md-x" data-a="close-cfg" aria-label="Tutup">&times;</button>'
      + '</div>'
      + '<div class="cfg-layout" data-scroll-keep="cfg-layout">'
      + '<div class="cfg-body" data-scroll-keep="cfg-body">'
      + '<div class="cfg-grid-2">'
      + '<div><label style="margin-top:0">Tipe panel</label>' + tierRadio() + '</div>'
      + '<div><label style="margin-top:0">Seri</label>' + seg("s", [[1, "Single"], [2, "Double Booster"]], s) + '</div>'
      + '</div>'
      + cfgPick(rows)
      + '<div class="cfg-sec-head"><span>Sensor Level &amp; Tekanan</span><a class="gl" href="#panduan">Lihat panduan pemilihan sensor</a></div>'
      + '<div class="cfg-grid-2">'
      + senBlock("suction", su, "su")
      + senBlock("discharge", di, "di")
      + '</div>'
      + pumpBlock()
      + '</div>'
      + '<div class="cfg-side">'
      + '<div class="cfg-side-sum">'
      + '<div class="cfg-sum-title">' + (priced ? 'Ringkasan Harga' : 'Permintaan Harga Khusus') + '</div>'
      + (priced
        ? '<div class="res" data-cfg-unit="' + tot + '"><small>Panel ' + N[t] + ' · ' + S[s] + ' · ' + s + ' x ' + kw(k) + ' kW</small>'
          + '<div class="ln"><span>Panel ' + TN[tier] + (pr ? '' : ' (harga belum diisi)') + '</span><span>' + rp(pr) + '</span></div>'
          + ivl.h + sa.h + sb.h
          + '<div class="tl"><small>Harga per unit' + (dp() ? ' (setelah diskon ' + dp() + '%)' : '') + '</small><div class="p">' + rp(tot) + '</div></div>'
          + '<div class="cfg-subline" data-cfg-subline><span>Total ' + pq + ' pcs</span><b data-cfg-subtot>' + rp(subtot) + '</b></div>'
          + '</div>'
        : reqCard())
      + '</div>'
      + (priced
        ? '<div class="cfg-foot">'
          + '<div class="cfg-qty"><label for="pq">Jumlah (pcs)</label><div class="qt"><button type="button" class="btn" data-a="pq-dec" aria-label="Kurangi jumlah">−</button><input id="pq" type="number" min="1" max="999" inputmode="numeric" data-pq value="' + pq + '"><button type="button" class="btn" data-a="pq-inc" aria-label="Tambah jumlah">+</button></div></div>'
          + '<div class="cfg-foot-btns"><button type="button" class="btn" data-a="close-cfg">Batal</button><button type="button" class="btn pri" data-a="addc">' + (editIdx !== null ? 'Simpan Perubahan' : 'Simpan ke Daftar') + '</button></div>'
          + '</div>'
        : '<div class="cfg-foot cfg-foot-single"><button type="button" class="btn" data-a="close-cfg">Tutup</button></div>')
      + '</div></div></div></div>';
  }

  function sales() {
    const cards = [
      { id: "DOL", code: "DOL", title: "Panel DOL", desc: "Direct On-Line starter langsung untuk motor pompa daya kecil hingga menengah." },
      { id: "SD", code: "Y-Δ", title: "Panel Star-Delta", desc: "Starter dua tahap untuk meredam lonjakan arus start pada motor pompa menengah–besar." },
      { id: "VSD", code: "VSD", title: "Panel VSD", desc: "Variable Speed Drive dengan inverter ABB atau CUE untuk kontrol putaran dan tekanan presisi." }
    ].map(c => {
      const startP = minStartPrice(c.id);
      const range = kwRange(c.id);
      return '<button type="button" class="starter-card" data-a="open-cfg" data-v="' + c.id + '">'
        + '<div class="sc-top"><span class="sc-badge">' + c.code + '</span><span class="sc-range">' + esc(range) + '</span></div>'
        + '<h3>' + c.title + '</h3>'
        + '<p>' + c.desc + '</p>'
        + '<div class="sc-foot"><span class="sc-price">' + (startP ? 'Mulai ' + rp(startP) : 'Standard · Premium · Custom') + '</span><span class="sc-cta">Konfigurasi &rarr;</span></div>'
        + '</button>';
    }).join("");
    return '<h1>Panel Sizing Calculator</h1><p class="sub">Pilih tipe starter panel untuk memulai konfigurasi spesifikasi dan menghitung estimasi harga.</p>' + userBar()
      + (ready && src !== "live" ? '<p class="warn">Data harga gagal dimuat. Periksa koneksi internet atau hubungi admin.</p>' : '')
      + '<div class="starter-grid">' + cards + '</div>'
      + '<p class="note">Harga mengacu pada Pricelist Panel.' + (role === "admin" ? ' <a href="#admin">Kelola harga</a>' : '') + '</p>';
  }

  function sensorAdmin() {
    return '<section class="ac"><h2>Harga sensor (per unit)</h2>' + Object.keys(SEN).map(key => '<label>' + SEN[key] + '</label>' + SN.map(n => '<div class="er3"><span>' + n + '</span><input data-sk="' + key + '" data-sn="' + n + '" inputmode="numeric" aria-label="Harga ' + SEN[key] + ' ' + n + '" value="' + fmtNum((W.SENSOR[key] && W.SENSOR[key][n]) || 0) + '"></div>').join("")).join("") + '</section>';
  }

  function adminView() {
    const saveMeta = upd ? '<span class="note" style="margin-top:0">Terakhir disimpan: ' + new Date(upd).toLocaleString("id-ID") + '</span>' : '';
    const saveBtn = '<button type="button" class="btn pri" data-a="save"' + (savingCloud ? ' disabled' : '') + '>' + (savingCloud ? 'Menyimpan...' : 'Simpan') + '</button>';
    const top = '<div class="adm-top"><div class="adm-top-l"><h1>Kelola harga</h1><a class="ub-link" href="#harga">&larr; Kembali ke halaman harga</a>'
      + '<p class="sub">Semua perubahan langsung aktif untuk pratinjau di perangkat ini. Tekan tombol Simpan agar tersimpan permanen dan sinkron ke semua perangkat.</p></div>'
      + '<div class="adm-top-r">' + saveBtn + saveMeta + '</div></div>';
    const rows = W[t][s];
    const panel = '<section class="ac"><h2>Harga panel</h2>'
      + seg("t", Object.keys(N).map(x => [x, N[x]]), t) + '<label>Seri</label>' + seg("s", [[1, "Single"], [2, "Double Booster"]], s)
      + '<div class="as-row"><h3 class="as">' + N[t] + ' \u00b7 ' + S[s] + '</h3><button type="button" class="btn sm-btn' + (pastePanel === "panel" ? ' active-paste' : '') + '" data-a="toggle-paste" data-v="panel">Tempel dari Excel</button></div>'
      + (pasteNotice && pasteNoticeTarget === "panel" ? '<div class="msg ' + (pasteNoticeBad ? 'bad' : 'ok') + '" style="margin:0 0 12px">' + esc(pasteNotice) + '</div>' : '')
      + pasteBoxHtml("panel")
      + '<div class="er-head"><span>Daya (kW)</span><span>Standard (Rp)</span><span>Premium (Rp)</span><span></span></div>'
      + '<div>' + rows.map((r: number[], i: number) => '<div class="er' + (pastedPanelRows.has(i) ? ' just-pasted' : '') + '"><input data-i="' + i + '" data-f="k" inputmode="decimal" aria-label="Daya kW" value="' + (r[0] ? kw(r[0]) : "") + '"><input data-i="' + i + '" data-f="p" inputmode="numeric" aria-label="Harga Standard Rp" value="' + fmtNum(r[1]) + '"><input data-i="' + i + '" data-f="q" inputmode="numeric" aria-label="Harga Premium Rp" value="' + fmtNum(r[2]) + '"><button class="btn" data-a="del" data-v="' + i + '">Hapus</button></div>').join("") + '</div>'
      + '<div class="bar"><button class="btn" data-a="add">Tambah baris</button></div>'
      + '<p class="adm-tip">Tips: Bisa langsung tekan Ctrl+V dari Excel di sel tabel mana saja (1 atau banyak baris sekaligus).</p></section>';
    const domainHelp = bad && unauthDomain
      ? '<div style="margin-top:8px"><a href="https://console.firebase.google.com/project/' + encodeURIComponent(FIREBASE_PROJECT_ID) + '/authentication/settings" target="_blank" rel="noopener noreferrer" style="font-weight:600;text-decoration:underline">Buka Pengaturan Authorized Domains di Firebase Console &rarr;</a></div>'
      : '';
    return top
      + (msg ? '<div class="msg ' + (bad ? "bad" : "ok") + '" style="margin-top:0;margin-bottom:20px">' + esc(msg) + domainHelp + '</div>' : '')
      + '<div class="adm-grid">' + panel
      + '<div class="adm-stack">' + invAdmin() + sensorAdmin() + accAdmin() + '</div></div>'
      + '<div class="sbar"><div class="srow">' + saveBtn + saveMeta + '</div>'
      + (msg ? '<div class="msg ' + (bad ? "bad" : "ok") + '">' + esc(msg) + domainHelp + '</div>' : '') + '</div>';
  }

  function modal() {
    if (!copied) return "";
    return '<div class="ov"><div class="md" role="dialog" aria-modal="true"><p><b>' + (cok ? "Permintaan sudah tersalin ke clipboard." : "Permintaan belum bisa disalin otomatis.") + '</b></p><p>' + (cok ? "Silakan paste dan kirim ke WA admin engineer." : "Salin teks di bawah, lalu paste dan kirim ke WA admin engineer.") + '</p>' + (cok ? '' : '<pre class="pv">' + esc(copied) + '</pre>') + '<div class="bar"><button class="btn pri" data-a="close">OK</button></div></div></div>';
  }

  function plModal() {
    if (!plOpen) return "";
    const opts: Array<{ key: PricelistOptionKey; label: string; sub: string }> = [
      { key: "DOL", label: "DOL", sub: "Direct On-Line · Single & Double Booster" },
      { key: "SD", label: "STAR DELTA", sub: "Reduced Voltage Starter · Single & Double Booster" },
      { key: "VSD_ABB", label: "VSD (ABB)", sub: "Panel VSD + Inverter ABB (ACS 380/580)" },
      { key: "VSD_CUE", label: "VSD (CUE)", sub: "Panel VSD + Inverter CUE (Grundfos)" },
    ];
    return '<div class="ov" data-a="close-pl-bg">'
      + '<div class="md pl-md" role="dialog" aria-modal="true" aria-label="Download Full Pricelist">'
      + '<div class="pl-head"><div><h3>Download Full Pricelist</h3><p class="sm" style="margin:4px 0 0">Pilih jenis panel yang ingin dicetak. Harga mengikuti input terbaru dari Admin.</p></div>'
      + '<button type="button" class="md-x" data-a="close-pl" aria-label="Tutup">&times;</button></div>'
      + '<div class="pl-list">'
      + opts.map(o =>
        '<label class="pl-opt"><input type="checkbox" data-pl="' + o.key + '"' + (plSel[o.key] ? " checked" : "") + (plBusy ? " disabled" : "") + '>'
        + '<span class="pl-opt-txt"><b>' + o.label + '</b><span>' + o.sub + '</span></span></label>'
      ).join("")
      + '</div>'
      + (plErr ? '<div class="msg bad">' + esc(plErr) + '</div>' : '')
      + '<div class="pl-foot">'
      + '<button type="button" class="btn" data-a="close-pl"' + (plBusy ? ' disabled' : '') + '>Batal</button>'
      + '<button type="button" class="btn pri" data-a="print-pl"' + (plBusy ? ' disabled' : '') + '>' + (plBusy ? 'Mencetak PDF...' : 'Cetak') + '</button>'
      + '</div></div></div>';
  }

  async function printFullPricelist() {
    if (plBusy) return;
    const orderKeys: PricelistOptionKey[] = ["DOL", "SD", "VSD_ABB", "VSD_CUE"];
    const selected = orderKeys.filter(key => plSel[key]);
    if (!selected.length) {
      plErr = "Pilih minimal 1 jenis panel untuk dicetak.";
      render();
      return;
    }
    plBusy = true;
    plErr = "";
    render();
    try {
      const pdfBytes = await generateFullPricelistPdf(D, selected);
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "Full-Pricelist-Panel-CV-Famili-" + dateStr + ".pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      plOpen = false;
    } catch (err: any) {
      plErr = "Gagal mencetak PDF: " + ((err && err.message) || "coba lagi.");
    } finally {
      plBusy = false;
      if (!disposed) render();
    }
  }

  function render() {
    const mEl = $("m");
    if (!mEl) return;
    const scrollState: Record<string, number> = {};
    mEl.querySelectorAll("[data-scroll-keep]").forEach((el: HTMLElement) => {
      const key = el.dataset.scrollKeep;
      if (key) scrollState[key] = el.scrollTop;
    });
    let h: string;
    const isGuideView = role && location.hash === "#panduan";
    const isAdminView = role === "admin" && isAdm();
    if (!role) h = loginView2();
    else if (isGuideView) h = guideView();
    else h = isAdminView ? adminView() : sales() + floatingCartBar() + cfgModal() + cartDrawer() + plModal() + modal() + ordForm() + ordModal();
    mEl.className = isGuideView ? "guide" : isAdminView ? "adm" : role ? ("sizing" + (cart.length ? " has-fcb" : "")) : "";
    mEl.innerHTML = h;
    cfgAnim = false;
    cartAnim = false;
    pastedPanelRows.clear();
    pastedInvRows.clear();
    mEl.querySelectorAll("[data-scroll-keep]").forEach((el: HTMLElement) => {
      const key = el.dataset.scrollKeep;
      if (key && scrollState[key] !== undefined) el.scrollTop = scrollState[key];
    });
  }

  function check() {
    for (const brand of (["abb", "cue"] as const)) {
      const sk: Record<string, number> = {};
      const list = (W.INV && W.INV[brand]) || [];
      for (const r of list) {
        if (!(r[0] > 0)) return "Inverter " + IVB[brand] + ": ada baris dengan kW kosong.";
        if (sk[r[0]]) return "Inverter " + IVB[brand] + ": kW " + kw(r[0]) + " muncul dua kali.";
        sk[r[0]] = 1;
      }
    }
    for (const a of ["DOL", "SD", "VSD"]) for (const b in W[a]) {
      const seen: Record<string, number> = {};
      for (const r of W[a][b]) {
        if (!(r[0] > 0) || !(r[1] > 0)) return N[a] + " · " + S[Number(b)] + ": ada baris dengan daya atau harga Standard kosong.";
        if (seen[r[0]]) return N[a] + " · " + S[Number(b)] + ": daya " + kw(r[0]) + " kW muncul dua kali.";
        seen[r[0]] = 1;
      }
    }
    return "";
  }

  function applyCloudPricelist(cloud: CloudPricelistData) {
    src = "live";
    if (dirty) return;
    const baseSen = mkS();
    D.DOL = cp(cloud.DOL);
    D.SD = cp(cloud.SD);
    D.VSD = cp(cloud.VSD);
    D.SENSOR = {
      suction: { ...baseSen.suction, ...(cloud.SENSOR?.suction || {}) },
      discharge: { ...baseSen.discharge, ...(cloud.SENSOR?.discharge || {}) },
    };
    D.INV = normInv(cloud.INV);
    W = cp(D);
    if (cloud.updatedAt) upd = cloud.updatedAt;
    LS.set(null);
  }

  function applyCloudSettings(cfg: CloudSettingsData) {
    if (dirty) return;
    A = { disc: 0, sales: cfg.sales || [] };
    AW = cp(A);
    if (cfg.adm) { ADMH = cfg.adm; AW.adm = cfg.adm; }
    SHEET.url = cfg.sheetUrl || "";
    SHEET.token = cfg.sheetToken || "";
    if (cfg.updatedAt && (!upd || Date.parse(cfg.updatedAt) > Date.parse(upd))) {
      upd = cfg.updatedAt;
    }
  }

  function extractSaveErrorMessage(err: unknown): string {
    const raw = err instanceof Error ? err.message : String(err || "");
    let inner = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed && typeof parsed.error === "string") inner = parsed.error;
    } catch { /* ignore */ }
    if (inner.includes("unauthorized-domain")) {
      const host = typeof window !== "undefined" ? window.location.hostname : "";
      unauthDomain = host || "domain ini";
      return "Domain \"" + unauthDomain + "\" belum terdaftar di Firebase Authentication (Authorized domains). Tambahkan domain tersebut di Firebase Console lalu tekan Simpan lagi.";
    }
    if (inner.includes("AUTH_POPUP_TIMEOUT")) {
      return "Jendela login Google tidak merespons atau tertutup sebelum selesai. Pastikan popup diizinkan (atau buka aplikasi di tab penuh) lalu tekan Simpan lagi.";
    }
    if (inner.includes("FIRESTORE_WRITE_TIMEOUT")) {
      return "Koneksi ke database Firestore terlalu lama (timeout). Periksa koneksi internet Anda lalu tekan Simpan lagi.";
    }
    if (inner.includes("popup-closed-by-user") || inner.includes("cancelled-popup-request")) {
      return "Login Google dibatalkan. Silakan masuk dengan akun Google admin untuk menyimpan.";
    }
    if (inner.includes("popup-blocked")) {
      return "Popup login Google diblokir browser. Izinkan popup untuk situs ini lalu tekan Simpan lagi.";
    }
    if (inner.toLowerCase().includes("permission") || inner.includes("Missing or insufficient permissions")) {
      const email = auth.currentUser?.email || "akun ini";
      void signOutGoogleAdmin();
      return "Akun Google (" + email + ") belum memiliki izin Admin. Tekan Simpan lagi dan pilih akun Google admin terdaftar.";
    }
    if (inner.includes("Quota exceeded")) {
      return "Kuota harian database tercapai. Silakan coba lagi besok.";
    }
    return "Gagal menyimpan ke server: " + (inner || "periksa koneksi internet dan coba lagi.");
  }

  async function save() {
    if (savingCloud) return;
    const e = check();
    if (e) { unauthDomain = ""; msg = e; bad = true; render(); return; }
    for (const a of ["DOL", "SD", "VSD"]) for (const b in W[a]) W[a][b].sort((x: number[], y: number[]) => x[0] - y[0]);
    if (W.INV) {
      if (Array.isArray(W.INV.abb)) W.INV.abb.sort((x: any[], y: any[]) => x[0] - y[0]);
      if (Array.isArray(W.INV.cue)) W.INV.cue.sort((x: any[], y: any[]) => x[0] - y[0]);
    }
    savingCloud = true;
    unauthDomain = "";
    msg = "";
    bad = false;
    render();
    try {
      const saved = await saveCloudData({
        DOL: W.DOL,
        SD: W.SD,
        VSD: W.VSD,
        SENSOR: W.SENSOR,
        INV: W.INV,
        sales: AW.sales,
        adm: AW.adm || ADMH,
        sheetUrl: SHEET.url,
        sheetToken: SHEET.token,
      });
      const u = saved.savedAt || new Date().toISOString();
      const out = { DOL: W.DOL, SD: W.SD, VSD: W.VSD, SENSOR: W.SENSOR, INV: W.INV, disc: AW.disc, sales: AW.sales, adm: AW.adm || ADMH, sheetUrl: SHEET.url, sheetToken: SHEET.token, updatedAt: u };
      D = cp(out); A = { disc: out.disc, sales: out.sales }; ADMH = out.adm; upd = u; dirty = false; src = "live";
      LS.set(null);
      msg = "Perubahan berhasil disimpan! Semua perangkat langsung memakai data terbaru.";
      bad = false;
    } catch (err) {
      msg = extractSaveErrorMessage(err);
      bad = true;
    } finally {
      savingCloud = false;
      if (!disposed) render();
    }
  }

  const onClick = (ev: MouseEvent) => {
    const target = ev.target as HTMLElement | null;
    const b = target ? target.closest("[data-a]") as HTMLElement | null : null;
    if (!b) return;
    if (Date.now() < ignoreClickUntil) return;
    const a = b.dataset.a, v = b.dataset.v || "";
    if (a === "t") { t = v; pastePanel = ""; pasteText = ""; pasteNotice = ""; }
    else if (a === "s") { s = +v; pastePanel = ""; pasteText = ""; pasteNotice = ""; }
    else if (a === "row") { k = +v; scrollTo({ top: 0, behavior: "smooth" }); }
    else if (a === "toggle-paste") {
      const target = v === "inv" ? "inv" : "panel";
      if (pastePanel === target) { pastePanel = ""; pasteText = ""; }
      else { pastePanel = target; pasteText = ""; pasteNotice = ""; }
    }
    else if (a === "close-paste") { pastePanel = ""; pasteText = ""; }
    else if (a === "apply-paste-merge" || a === "apply-paste-replace") {
      if (!pastePanel) return;
      const target = pastePanel;
      if (target === "inv") {
        const parsedInv = parseBulkInvRows(pasteText);
        if (!parsedInv.length) {
          pasteNoticeTarget = "inv";
          pasteNoticeBad = true;
          pasteNotice = "Data tidak terbaca. Pastikan tiap baris berisi kW, Nama Barang, dan Price (Nett).";
          render();
          const ta = $("adm-paste-ta") as HTMLTextAreaElement | null;
          if (ta) ta.focus();
          return;
        }
        const arr: any[][] = W.INV[admInv];
        const changedKws = new Set<number>();
        if (a === "apply-paste-replace") {
          arr.length = 0;
          for (const item of parsedInv) {
            arr.push([item.k, item.name ?? "", item.price]);
            changedKws.add(item.k);
          }
        } else {
          for (const item of parsedInv) {
            const existing = arr.find(r => Math.abs(r[0] - item.k) < 0.001);
            if (existing) {
              if (item.name !== null) existing[1] = item.name;
              existing[2] = item.price;
            } else {
              arr.push([item.k, item.name ?? "", item.price]);
            }
            changedKws.add(item.k);
          }
        }
        arr.sort((x: any[], y: any[]) => x[0] - y[0]);
        arr.forEach((r, idx) => {
          for (const ck of changedKws) {
            if (Math.abs(r[0] - ck) < 0.001) { pastedInvRows.add(idx); break; }
          }
        });
        dirty = true;
        syncDraftToLive();
        pastePanel = "";
        pasteText = "";
        pasteNoticeTarget = "inv";
        pasteNoticeBad = false;
        pasteNotice = parsedInv.length + " baris dari Excel berhasil " + (a === "apply-paste-replace" ? "menggantikan tabel " : "diterapkan ke ") + "Inverter " + IVB[admInv] + ".";
      } else {
        const parsed = parseBulkExcelRows(pasteText);
        if (!parsed.length) {
          pasteNoticeTarget = "panel";
          pasteNoticeBad = true;
          pasteNotice = "Data tidak terbaca. Pastikan setiap baris berisi Daya (kW) dan Harga.";
          render();
          const ta = $("adm-paste-ta") as HTMLTextAreaElement | null;
          if (ta) ta.focus();
          return;
        }
        const arr: number[][] = W[t][s];
        const changedKws = new Set<number>();
        if (a === "apply-paste-replace") {
          arr.length = 0;
          for (const item of parsed) {
            arr.push([item.k, item.c1, item.c2 ?? 0]);
            changedKws.add(item.k);
          }
        } else {
          for (const item of parsed) {
            const existing = arr.find(r => Math.abs(r[0] - item.k) < 0.001);
            if (existing) {
              existing[1] = item.c1;
              if (item.c2 !== null) existing[2] = item.c2;
            } else {
              arr.push([item.k, item.c1, item.c2 ?? 0]);
            }
            changedKws.add(item.k);
          }
        }
        arr.sort((x: number[], y: number[]) => x[0] - y[0]);
        arr.forEach((r, idx) => {
          for (const ck of changedKws) {
            if (Math.abs(r[0] - ck) < 0.001) { pastedPanelRows.add(idx); break; }
          }
        });
        dirty = true;
        syncDraftToLive();
        pastePanel = "";
        pasteText = "";
        pasteNoticeTarget = "panel";
        pasteNoticeBad = false;
        pasteNotice = parsed.length + " baris dari Excel berhasil " + (a === "apply-paste-replace" ? "menggantikan tabel " : "diterapkan ke ") + N[t] + " · " + S[s] + ".";
      }
    }
    else if (a === "open-cfg") {
      if (closingTimer !== null) { window.clearTimeout(closingTimer); closingTimer = null; }
      t = v; editIdx = null; tier = "standard"; resetCfgFields();
      const rows = D[t] && D[t][s];
      if (rows && rows.length && !rows.some((r: number[]) => r[0] == k)) k = rows[0][0];
      cartOpen = false; cfgOpen = true; cfgExpanded = false; cfgAnim = true;
    }
    else if (a === "toggle-cfg-snap") { cfgExpanded = !cfgExpanded; }
    else if (a === "toggle-cart-snap") { cartExpanded = !cartExpanded; }
    else if (a === "close-cfg") {
      const restore = editIdx !== null;
      if (restore) resetCfgFields();
      closeCfgAnimated(restore);
      return;
    }
    else if (a === "close-cfg-bg") {
      if (target !== b) return;
      const restore = editIdx !== null;
      if (restore) resetCfgFields();
      closeCfgAnimated(restore);
      return;
    }
    else if (a === "open-cart") {
      if (closingTimer !== null) { window.clearTimeout(closingTimer); closingTimer = null; }
      if (cart.length) { cfgOpen = false; cartOpen = true; cartExpanded = false; cartAnim = true; }
    }
    else if (a === "close-cart") { closeCartAnimated(); return; }
    else if (a === "close-cart-bg") { if (target !== b) return; closeCartAnimated(); return; }
    else if (a === "pq-inc") { pq = Math.min(999, pq + 1); }
    else if (a === "pq-dec") { if (pq > 1) pq--; }
    else if (a === "edit") {
      const idx = +v;
      const it = cart[idx];
      if (it) {
        if (closingTimer !== null) { window.clearTimeout(closingTimer); closingTimer = null; }
        editIdx = idx; tier = "standard"; t = it.t; s = it.s; k = it.k; inv = it.iv || "abb";
        su = { t: it.su.t, q: it.su.q || 1 };
        di = { t: it.di.t, q: it.di.q || 1 };
        pm = { t: (it.pm && it.pm.t) || "grundfos", pn: (it.pm && it.pm.pn) || "", br: (it.pm && it.pm.br) || "", rpm: (it.pm && it.pm.rpm) || "", fr: (it.pm && it.pm.fr) || "", ct: (it.pm && it.pm.ct) || "" };
        pq = it.qty || 1; pmErr = ""; cartOpen = false; cfgOpen = true; cfgExpanded = false; cfgAnim = true;
      }
    }
    else if (a === "add") { W[t][s].push([0, 0, 0]); dirty = true; syncDraftToLive(); pasteNotice = ""; }
    else if (a === "del") { W[t][s].splice(+v, 1); dirty = true; syncDraftToLive(); pasteNotice = ""; }
    else if (a === "iv") { inv = v; }
    else if (a === "admi") { admInv = v === "cue" ? "cue" : "abb"; pasteText = ""; if (pasteNoticeTarget === "inv") pasteNotice = ""; }
    else if (a === "addi") { W.INV[admInv].push([0, "", 0]); dirty = true; syncDraftToLive(); pasteNotice = ""; }
    else if (a === "deli") { W.INV[admInv].splice(+v, 1); dirty = true; syncDraftToLive(); pasteNotice = ""; }
    else if (a === "addc") { if (addCart()) return; }
    else if (a === "selrole") { lsel = v; lerr = ""; aerr = ""; }
    else if (a === "lsales") { loginSales(); return; }
    else if (a === "ladm") { loginAdmin(); return; }
    else if (a === "out") { role = ""; who = ""; lsel = ""; cart = []; pub = false; cfgOpen = false; cartOpen = false; plOpen = false; plErr = ""; editIdx = null; pastePanel = ""; pasteText = ""; pasteNotice = ""; SS.set(null); }
    else if (a === "open-pl") { plOpen = true; plErr = ""; }
    else if (a === "close-pl") { if (!plBusy) { plOpen = false; plErr = ""; } }
    else if (a === "close-pl-bg") { if (target !== b || plBusy) return; plOpen = false; plErr = ""; }
    else if (a === "print-pl") { void printFullPricelist(); return; }
    else if (a === "addacc") { addAcc(); return; }
    else if (a === "setadm") { setAdm(); return; }
    else if (a === "shtest") { shTest(); return; }
    else if (a === "delacc") { AW.sales.splice(+v, 1); dirty = true; syncDraftToLive(); }
    else if (a === "inc") { cart[+v].qty++; }
    else if (a === "dec") { if (cart[+v].qty > 1) cart[+v].qty--; }
    else if (a === "rm") { cart.splice(+v, 1); if (!cart.length) cartOpen = false; }
    else if (a === "order") { cartOpen = false; ofm = ofm || { c: "", p: who, d: "", e: "" }; if (role === "sales") ofm.p = who; }
    else if (a === "osubmit") { submitOrder(); return; }
    else if (a === "ocancel") { ofm = null; if (cart.length) cartOpen = true; }
    else if (a === "closeo") { ord = null; }
    else if (a === "back") { location.hash = "harga"; scrollTo(0, 0); }
    else if (a === "wa") { wa(); return; }
    else if (a === "save") { save(); return; }
    else if (a === "close") { copied = ""; }
    msg = ""; unauthDomain = ""; if (a !== "close") copied = "";
    void dirty;
    render();
    if (a === "toggle-paste" && pastePanel) {
      const ta = $("adm-paste-ta") as HTMLTextAreaElement | null;
      if (ta) ta.focus();
    }
  };

  const onChange = (ev: Event) => {
    const el = ev.target as HTMLInputElement | HTMLSelectElement;
    const id = el.id, v = el.value;
    if (el.dataset.pl) {
      const pk = el.dataset.pl as PricelistOptionKey;
      plSel[pk] = (el as HTMLInputElement).checked;
      plErr = "";
    }
    else if (el.name === "tier") tier = v;
    else if (el.name === "ptype") { pm.t = v; pmErr = ""; }
    else if (id === "pub") pub = (el as HTMLInputElement).checked;
    else if (id === "k") k = +v;
    else if (id === "su-t" || id === "di-t") (id[0] === "s" ? su : di).t = v;
    else if (id === "su-q" || id === "di-q") (id[0] === "s" ? su : di).q = +v;
    else return;
    copied = ""; render();
  };

  const onInput = (ev: Event) => {
    const el = ev.target as HTMLInputElement | HTMLTextAreaElement;
    if (el.dataset.admPaste !== undefined) {
      pasteText = el.value;
      const prevEl = $("adm-paste-prev") as HTMLElement | null;
      if (prevEl) prevEl.innerHTML = pastePreviewHtml(pasteText, pastePanel);
      return;
    }
    if (el.dataset.sh !== undefined) { (SHEET as any)[el.dataset.sh] = el.value.trim(); dirty = true; syncDraftToLive(); return; }
    if (el.dataset.jf !== undefined) {
      const r = W.INV[admInv] && W.INV[admInv][+(el.dataset.ji || 0)];
      if (r) {
        if (el.dataset.jf === "k") r[0] = parseFloat(String(el.value).replace(",", ".")) || 0;
        else if (el.dataset.jf === "n") r[1] = el.value;
        else r[2] = fmtIntInput(el as HTMLInputElement);
        dirty = true;
        syncDraftToLive();
      }
      return;
    }
    if (el.dataset.pm !== undefined) { pm[el.dataset.pm] = el.value; return; }
    if (el.dataset.of !== undefined) { if (ofm) ofm[el.dataset.of] = el.value; return; }
    if (el.dataset.ad !== undefined) { AW.disc = Math.max(0, Math.min(100, parseInt(el.value, 10) || 0)); dirty = true; syncDraftToLive(); return; }
    if (el.dataset.pq !== undefined) {
      pq = Math.max(1, Math.min(999, parseInt(el.value, 10) || 1));
      const rootEl = $("m");
      const resEl = rootEl ? (rootEl.querySelector("[data-cfg-unit]") as HTMLElement | null) : null;
      const subLineEl = rootEl ? (rootEl.querySelector("[data-cfg-subline]") as HTMLElement | null) : null;
      if (resEl && subLineEl) {
        const uVal = Number(resEl.dataset.cfgUnit || 0);
        subLineEl.innerHTML = '<span>Total ' + pq + ' pcs</span><b data-cfg-subtot>' + rp(uVal * pq) + '</b>';
      }
      return;
    }
    if (el.dataset.q) { (qs as any)[el.dataset.q] = el.value; return; }
    if (el.dataset.sk) { W.SENSOR[el.dataset.sk][el.dataset.sn || ""] = fmtIntInput(el as HTMLInputElement); dirty = true; syncDraftToLive(); return; }
    if (el.dataset.i === undefined) return;
    const r = W[t][s][+el.dataset.i];
    if (el.dataset.f === "k") r[0] = parseFloat(String(el.value).replace(",", ".")) || 0;
    else r[el.dataset.f === "q" ? 2 : 1] = fmtIntInput(el as HTMLInputElement);
    dirty = true;
    syncDraftToLive();
  };

  const onPaste = (ev: ClipboardEvent) => {
    if (role !== "admin" || !isAdm()) return;
    const el = ev.target as HTMLInputElement | null;
    if (!el || el.tagName !== "INPUT") return;
    const isPanelCell = el.dataset.i !== undefined && !!el.dataset.f;
    const isInvCell = el.dataset.ji !== undefined && !!el.dataset.jf;
    const isSensorCell = el.dataset.sk !== undefined && !!el.dataset.sn;
    if (!isPanelCell && !isInvCell && !isSensorCell) return;

    const clip = ev.clipboardData?.getData("text/plain") ?? "";
    if (!clip) return;
    const grid = splitClipboardGrid(clip);
    if (!grid.length) return;

    const isMulti = grid.length > 1 || grid[0].length > 1;
    if (!isMulti) {
      const cell = grid[0][0] ?? "";
      ev.preventDefault();
      if (isPanelCell) {
        const idx = +(el.dataset.i || 0);
        const r = W[t][s][idx];
        if (!r) return;
        if (el.dataset.f === "k") {
          const v = parseIdKw(cell);
          r[0] = v;
          el.value = v ? kw(v) : "";
        } else {
          const v = parseIdPrice(cell);
          r[el.dataset.f === "q" ? 2 : 1] = v;
          el.value = fmtNum(v);
        }
      } else if (isInvCell) {
        const idx = +(el.dataset.ji || 0);
        const r = W.INV[admInv] && W.INV[admInv][idx];
        if (!r) return;
        if (el.dataset.jf === "k") {
          const v = parseIdKw(cell);
          r[0] = v;
          el.value = v ? kw(v) : "";
        } else if (el.dataset.jf === "n") {
          const v = String(cell || "").trim();
          r[1] = v;
          el.value = v;
        } else {
          const v = parseIdPrice(cell);
          r[2] = v;
          el.value = fmtNum(v);
        }
      } else if (isSensorCell) {
        const v = parseIdPrice(cell);
        W.SENSOR[el.dataset.sk || ""][el.dataset.sn || ""] = v;
        el.value = fmtNum(v);
      }
      dirty = true;
      syncDraftToLive();
      return;
    }

    ev.preventDefault();
    const startIdx = grid.length > 1 && isHeaderCells(grid[0]) ? 1 : 0;
    const dataRows = grid.slice(startIdx);
    if (!dataRows.length) return;

    if (isPanelCell) {
      const startRow = +(el.dataset.i || 0);
      const field = el.dataset.f!;
      const startCol = field === "k" ? 0 : field === "q" ? 2 : 1;
      const arr = W[t][s];
      for (let rOff = 0; rOff < dataRows.length; rOff++) {
        const targetRow = startRow + rOff;
        while (arr.length <= targetRow) arr.push([0, 0, 0]);
        const rowCells = dataRows[rOff];
        for (let cOff = 0; cOff < rowCells.length; cOff++) {
          const targetCol = startCol + cOff;
          if (targetCol > 2) break;
          if (targetCol === 0) arr[targetRow][0] = parseIdKw(rowCells[cOff]);
          else arr[targetRow][targetCol] = parseIdPrice(rowCells[cOff]);
        }
        pastedPanelRows.add(targetRow);
      }
      dirty = true;
      syncDraftToLive();
      pasteNoticeTarget = "panel";
      pasteNoticeBad = false;
      pasteNotice = dataRows.length + " baris ditempel dari Excel ke " + N[t] + " · " + S[s] + ".";
      render();
      const refEl = document.querySelector('#m input[data-i="' + startRow + '"][data-f="' + field + '"]') as HTMLInputElement | null;
      if (refEl) refEl.focus();
    } else if (isInvCell) {
      const startRow = +(el.dataset.ji || 0);
      const field = el.dataset.jf!;
      const startCol = field === "k" ? 0 : field === "n" ? 1 : 2;
      const arr = W.INV[admInv];
      for (let rOff = 0; rOff < dataRows.length; rOff++) {
        const targetRow = startRow + rOff;
        while (arr.length <= targetRow) arr.push([0, "", 0]);
        const rowCells = dataRows[rOff];
        for (let cOff = 0; cOff < rowCells.length; cOff++) {
          const targetCol = startCol + cOff;
          if (targetCol > 2) break;
          if (targetCol === 0) arr[targetRow][0] = parseIdKw(rowCells[cOff]);
          else if (targetCol === 1) arr[targetRow][1] = String(rowCells[cOff] || "").trim();
          else arr[targetRow][2] = parseIdPrice(rowCells[cOff]);
        }
        pastedInvRows.add(targetRow);
      }
      dirty = true;
      syncDraftToLive();
      pasteNoticeTarget = "inv";
      pasteNoticeBad = false;
      pasteNotice = dataRows.length + " baris ditempel dari Excel ke Inverter " + IVB[admInv] + ".";
      render();
      const refEl = document.querySelector('#m input[data-ji="' + startRow + '"][data-jf="' + field + '"]') as HTMLInputElement | null;
      if (refEl) refEl.focus();
    } else if (isSensorCell) {
      const sk = el.dataset.sk!;
      const sn = el.dataset.sn!;
      const startRow = SN.indexOf(sn);
      if (startRow < 0) return;
      for (let rOff = 0; rOff < dataRows.length && startRow + rOff < SN.length; rOff++) {
        W.SENSOR[sk][SN[startRow + rOff]] = parseIdPrice(dataRows[rOff][0] || "");
      }
      dirty = true;
      syncDraftToLive();
      render();
      const refEl = document.querySelector('#m input[data-sk="' + sk + '"][data-sn="' + sn + '"]') as HTMLInputElement | null;
      if (refEl) refEl.focus();
    }
  };

  const onHashChange = () => { render(); scrollTo(0, 0); };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === "Enter" || ev.key === " ") {
      const strip = (ev.target as HTMLElement | null)?.closest("[data-sheet-strip]") as HTMLElement | null;
      if (strip) {
        ev.preventDefault();
        if (strip.dataset.sheetStrip === "cfg") cfgExpanded = !cfgExpanded;
        else cartExpanded = !cartExpanded;
        render();
        return;
      }
    }
    if (ev.key !== "Escape") return;
    if (copied) { copied = ""; render(); }
    else if (plOpen) { if (!plBusy) { plOpen = false; plErr = ""; render(); } }
    else if (ord) { ord = null; render(); }
    else if (ofm) { ofm = null; if (cart.length) { cartOpen = true; cartAnim = true; } render(); }
    else if (cfgOpen) {
      const restore = editIdx !== null;
      if (restore) resetCfgFields();
      closeCfgAnimated(restore);
    } else if (cartOpen) { closeCartAnimated(); }
  };

  let dragTarget: "cfg" | "cart" | null = null;
  let dragStartY = 0;
  let dragCurrentDy = 0;
  let dragMoved = false;
  let dragSheetEl: HTMLElement | null = null;

  const onPointerDown = (ev: PointerEvent) => {
    const target = ev.target as HTMLElement | null;
    const strip = target ? target.closest("[data-sheet-strip]") as HTMLElement | null : null;
    if (!strip) return;
    const kind = strip.dataset.sheetStrip as "cfg" | "cart" | undefined;
    if (!kind) return;
    dragTarget = kind;
    dragStartY = ev.clientY;
    dragCurrentDy = 0;
    dragMoved = false;
    dragSheetEl = strip.closest(".cfg-md, .cd-sheet") as HTMLElement | null;
    if (dragSheetEl) dragSheetEl.classList.add("is-dragging");
    try { strip.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
  };

  const onPointerMove = (ev: PointerEvent) => {
    if (!dragTarget || !dragSheetEl) return;
    const dy = ev.clientY - dragStartY;
    if (Math.abs(dy) > 6) dragMoved = true;
    dragCurrentDy = dy;
    if (!dragMoved) return;
    dragSheetEl.style.transform = dy >= 0
      ? "translateY(" + dy + "px)"
      : "translateY(" + Math.max(-28, dy * 0.32) + "px)";
  };

  const onPointerUp = () => {
    if (!dragTarget) return;
    const kind = dragTarget, dy = dragCurrentDy, moved = dragMoved, sheet = dragSheetEl;
    dragTarget = null; dragSheetEl = null; dragCurrentDy = 0; dragMoved = false;
    if (sheet) {
      sheet.classList.remove("is-dragging");
      sheet.style.transform = "";
    }
    if (!moved) return;
    ignoreClickUntil = Date.now() + 260;
    if (kind === "cfg") {
      if (dy < -36) { cfgExpanded = true; render(); }
      else if (dy > 110 || (dy > 62 && !cfgExpanded)) {
        const restore = editIdx !== null;
        if (restore) resetCfgFields();
        closeCfgAnimated(restore);
      } else if (dy > 32 && cfgExpanded) { cfgExpanded = false; render(); }
    } else {
      if (dy < -36) { cartExpanded = true; render(); }
      else if (dy > 110 || (dy > 62 && !cartExpanded)) { closeCartAnimated(); }
      else if (dy > 32 && cartExpanded) { cartExpanded = false; render(); }
    }
  };

  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("input", onInput);
  document.addEventListener("paste", onPaste);
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("pointermove", onPointerMove);
  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("hashchange", onHashChange);

  render();
  (async () => {
    try {
      const r = await fetch("data.json?v=" + Date.now(), { cache: "no-store" });
      const d = await r.json();
      if (d && d.DOL && d.SD && d.VSD) { D = d; if (!D.SENSOR) D.SENSOR = mkS(); D.INV = normInv(d.INV); src = "live"; W = cp(D); }
      A = { disc: 0, sales: d.sales || [] }; AW = cp(A);
      if (d.adm) { ADMH = d.adm; AW.adm = d.adm; }
      SHEET.url = d.sheetUrl || ""; SHEET.token = d.sheetToken || "";
      upd = d.updatedAt || "";
    } catch { /* ignore */ }

    let cloudPricelist: CloudPricelistData | null = null;
    let cloudSettings: CloudSettingsData | null = null;
    try {
      const cloud = await loadCloudData();
      cloudPricelist = cloud.pricelist;
      cloudSettings = cloud.settings;
    } catch { /* fallback to data.json / draft if cloud read fails */ }

    const fileTs = Date.parse(upd || "") || 0;
    const cloudPriceTs = Date.parse(cloudPricelist?.updatedAt || "") || 0;
    const cloudSetTs = Date.parse(cloudSettings?.updatedAt || "") || 0;
    const cloudMaxTs = Math.max(cloudPriceTs, cloudSetTs);
    const baselineTs = Math.max(fileTs, cloudMaxTs);

    if (cloudPricelist) {
      applyCloudPricelist(cloudPricelist);
    }
    if (cloudSettings) {
      applyCloudSettings(cloudSettings);
    }

    const draft = LS.get();
    if (draft && draft.DOL && draft.SD && draft.VSD) {
      const draftTs = Date.parse(draft.updatedAt || "");
      if (Number.isFinite(draftTs) && draftTs > baselineTs) {
        D = draft;
        if (!D.SENSOR) D.SENSOR = mkS();
        D.INV = normInv(draft.INV);
        W = cp(D);
        A = { disc: 0, sales: draft.sales || A.sales };
        AW = cp(A);
        if (draft.adm) { ADMH = draft.adm; AW.adm = draft.adm; }
        SHEET.url = draft.sheetUrl ?? SHEET.url;
        SHEET.token = draft.sheetToken ?? SHEET.token;
        upd = draft.updatedAt || upd;
        dirty = true;
      } else {
        LS.set(null);
      }
    }

    if (disposed) return;
    ready = true;
    tryRestore();
    render();

    unsubCloud = subscribeCloudData(
      (nextPrice) => {
        if (disposed) return;
        applyCloudPricelist(nextPrice);
        render();
      },
      (nextSettings) => {
        if (disposed) return;
        applyCloudSettings(nextSettings);
        tryRestore();
        render();
      },
    );
  })();

  return () => {
    disposed = true;
    if (unsubCloud) { unsubCloud(); unsubCloud = null; }
    if (closingTimer !== null) { window.clearTimeout(closingTimer); closingTimer = null; }
    document.removeEventListener("click", onClick);
    document.removeEventListener("change", onChange);
    document.removeEventListener("input", onInput);
    document.removeEventListener("paste", onPaste);
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerup", onPointerUp);
    document.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("hashchange", onHashChange);
  };
}
