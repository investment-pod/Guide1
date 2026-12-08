/* 가치평가 기록 ↔ 엑셀(.xlsx). JSZip(window.JSZip)이 필요합니다.
   - GUIDE.recToXlsx(records, opts) → Promise<Blob> : 보기용 시트 3개 + 다시 불러오기용 숨김 시트(_backup)
   - GUIDE.recFromXlsx(arrayBuffer) → Promise<{records:[...]}> : _backup 시트에서 기록 복원 */
window.GUIDE = window.GUIDE || {};
(function () {
  function x(s) { return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function col(i) { var s = ""; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function cell(v, r, c, style) {
    var ref = col(c) + (r + 1), st = style ? ' s="' + style + '"' : "";
    if (v === null || v === undefined || v === "") return "";
    var n = typeof v === "number" ? v : (/^-?\d+(\.\d+)?$/.test(String(v).trim()) && String(v).trim().length < 16 ? parseFloat(v) : NaN);
    if (isFinite(n) && typeof v !== "boolean" && !(typeof v === "string" && /^0\d/.test(v.trim()))) return '<c r="' + ref + '"' + st + "><v>" + n + "</v></c>";
    return '<c r="' + ref + '" t="inlineStr"' + st + '><is><t xml:space="preserve">' + x(v) + "</t></is></c>";
  }
  function sheetXml(rows, widths, opts) {
    opts = opts || {};
    var cols = widths && widths.length ? "<cols>" + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + "</cols>" : "";
    var body = rows.map(function (row, r) {
      return '<row r="' + (r + 1) + '">' + row.map(function (v, c) { return cell(v, r, c, r === 0 && opts.header ? 1 : (opts.wrap ? 2 : 0)); }).join("") + "</row>";
    }).join("");
    var pane = opts.header ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : "";
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + pane + cols + "<sheetData>" + body + "</sheetData>" + (opts.header && rows.length > 1 ? '<autoFilter ref="A1:' + col(rows[0].length - 1) + rows.length + '"/>' : "") + "</worksheet>";
  }
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="10"/><name val="Malgun Gothic"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Malgun Gothic"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEA580C"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>';

  GUIDE.recToXlsx = function (records, o) {
    if (!window.JSZip) return Promise.reject(new Error("JSZip not loaded"));
    o = o || {};
    var MN = o.methodNames || {}, mkeys = o.methodOrder || Object.keys(MN), label = o.fieldLabel || function (m, k) { return k; };
    var fmtDate = function (iso) { var d = new Date(iso); return isNaN(d) ? "" : d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); };
    /* 1) 요약 */
    var s1 = [["회사", "마지막 수정", "단위"].concat(mkeys.map(function (k) { return MN[k]; }))];
    records.forEach(function (r) { var d = r.data || {}; s1.push([r.company, fmtDate(r.updatedAt), d.unit || ""].concat(mkeys.map(function (k) { return (r.results || {})[k] || ""; }))); });
    /* 2) 3년 실적 */
    var s2 = [["회사", "항목", "연도1", "값1", "연도2", "값2", "연도3", "값3"]];
    var FIN = [["rev", "매출"], ["arr", "ARR"], ["ebitda", "EBITDA·영업이익"], ["fcf", "잉여현금흐름(FCF)"]];
    records.forEach(function (r) {
      var d = r.data || {}, y = d.years || ["", "", ""];
      FIN.forEach(function (f) { var v = d[f[0]] || []; if (!v.some(function (z) { return z !== "" && z != null; })) return; s2.push([r.company, f[1], y[0], v[0], y[1], v[1], y[2], v[2]]); });
      if (d.netCash !== "" && d.netCash != null) s2.push([r.company, "순현금", "", d.netCash]);
      if (d.shares !== "" && d.shares != null) s2.push([r.company, "완전희석 주식수", "", d.shares]);
    });
    /* 3) 방법별 가정 */
    var s3 = [["회사", "평가 방법", "항목", "입력값"]];
    records.forEach(function (r) {
      var m = (r.data || {}).m || {};
      mkeys.forEach(function (k) {
        var A = m[k]; if (!A) return;
        Object.keys(A).forEach(function (f) {
          var v = A[f]; if (v === "" || v == null) return;
          if (Array.isArray(v)) { if (!v.some(function (z) { return z !== "" && z != null; })) return; v = v.map(function (z, i) { return (i + 1) + "년차 " + (z === "" || z == null ? "자동" : z); }).join(", "); }
          s3.push([r.company, MN[k] || k, label(k, f), v]);
        });
      });
    });
    /* 4) 숨김 백업 (다시 불러오기용) */
    var json = JSON.stringify({ app: "investment-pod-valuation", v: 1, exportedAt: new Date().toISOString(), records: records }), chunks = [];
    for (var i = 0; i < json.length; i += 30000) chunks.push([json.slice(i, i + 30000)]);
    var sheets = [["평가 기록", sheetXml(s1, [22, 17, 8].concat(mkeys.map(function () { return 18; })), { header: true })],
      ["3년 실적", sheetXml(s2, [22, 18, 9, 12, 9, 12, 9, 12], { header: true })],
      ["가정", sheetXml(s3, [22, 16, 34, 40], { header: true, wrap: true })],
      ["_backup", sheetXml([["이 시트는 '백업 불러오기'용입니다. 수정하지 마세요."]].concat(chunks), [120])]];
    var z = new JSZip();
    z.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + "</Types>");
    z.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file("xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map(function (s, i) { return '<sheet name="' + x(s[0]) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"' + (s[0] === "_backup" ? ' state="hidden"' : "") + "/>"; }).join("") + "</sheets></workbook>");
    z.file("xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    z.file("xl/styles.xml", STYLES);
    sheets.forEach(function (s, i) { z.file("xl/worksheets/sheet" + (i + 1) + ".xml", s[1]); });
    return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  };

  function unx(s) { return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, "&"); }
  function texts(xml) { var out = [], re = /<t[^>]*>([\s\S]*?)<\/t>/g, m; while ((m = re.exec(xml))) out.push(unx(m[1])); return out.join(""); }
  GUIDE.recFromXlsx = function (buf) {
    if (!window.JSZip) return Promise.reject(new Error("JSZip not loaded"));
    return JSZip.loadAsync(buf).then(function (z) {
      var wb = z.file("xl/workbook.xml"), rels = z.file("xl/_rels/workbook.xml.rels"), ss = z.file("xl/sharedStrings.xml");
      return Promise.all([wb.async("string"), rels.async("string"), ss ? ss.async("string") : Promise.resolve("")]).then(function (p) {
        var m = p[0].match(/<sheet[^>]*name="_backup"[^>]*r:id="([^"]+)"/) || p[0].match(/<sheet[^>]*r:id="([^"]+)"[^>]*name="_backup"/);
        if (!m) throw new Error("no backup sheet");
        var t = p[1].match(new RegExp('<Relationship[^>]*Id="' + m[1] + '"[^>]*Target="([^"]+)"')) || p[1].match(new RegExp('<Relationship[^>]*Target="([^"]+)"[^>]*Id="' + m[1] + '"'));
        var path = t[1].replace(/^\//, ""); if (!/^xl\//.test(path)) path = "xl/" + path;
        var shared = []; if (p[2]) { var re = /<si>([\s\S]*?)<\/si>/g, mm; while ((mm = re.exec(p[2]))) shared.push(texts(mm[1])); }
        return z.file(path).async("string").then(function (sx) {
          var cells = [], re = /<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, c;
          while ((c = re.exec(sx))) {
            var attrs = c[1], inner = c[2] || "", ref = (attrs.match(/r="([A-Z]+)(\d+)"/) || []);
            if (ref[1] !== "A" || +ref[2] < 2) continue;
            var v = /t="s"/.test(attrs) ? shared[+((inner.match(/<v>(\d+)<\/v>/) || [])[1])] : /t="inlineStr"/.test(attrs) ? texts(inner) : unx((inner.match(/<v>([\s\S]*?)<\/v>/) || [, ""])[1]);
            cells.push([+ref[2], v || ""]);
          }
          cells.sort(function (a, b) { return a[0] - b[0]; });
          return JSON.parse(cells.map(function (q) { return q[1]; }).join(""));
        });
      });
    });
  };
})();
