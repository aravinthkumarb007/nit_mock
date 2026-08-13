// R228 Note.md §5 — B01 Excel export. Pure data-shaping logic (no React),
// shared by ScholarshipsSearch.jsx (the B01 button) and ScholarshipsUpdate.jsx
// (which also needs to re-export after edits, per the doc's "each button
// re-runs the same search" pattern).
import * as XLSX from 'xlsx';
import { mockDb } from '../../services/mockData';

// §5.1: the exact 49-column order from the design document, with the 2
// hidden sort keys (§5.2: 学生分類CD, 学籍番号 — required so Cognos can sort
// by them, then hidden so the operator doesn't see two extra ID columns)
// placed LAST, matching the doc's own column numbering (R01-R47 visible,
// R48-R49 hidden). "Hidden" in an .xlsx we generate client-side means the
// column is present with its data, marked hidden via the worksheet's column
// definitions so it behaves the same as the original Cognos-generated file
// (present, sortable, just not shown by default) rather than being silently
// omitted.
export const EXCEL_COLUMN_HEADERS = [
  '行数', '異動FLG', '留学生F', '併用FLG', '学籍No', '氏名（NITAS）', '氏名(奨学金)', '学年',
  '学籍', '学科名', '奨学金名', '保証', '種別', '貸与区分', '給付支援区分', '支援区分内訳',
  '奨学金№', '採用種別', '金利', '貸与額変更F', '貸与額', '増額', '期間開始年月', '期間終了年月',
  '最終交付日', '備考', '研究室名', '旧学籍番号', '旧学籍No', '所得連動対象者', '震災復興枠対象者',
  '奨学生カナ氏名', '奨学生生年月日', '採用種別コード', '採用詳細コード',
  '入学時特別増額・一時金額給付奨学金', 'リスト形式併用番号', '機械処理年月日',
  '【貸与】保証料月額', '【貸与】返還方式', '【貸与】第一種奨学金最高月額利用不可区分',
  '【貸与】返還免除内定者', '【貸与】地方創生枠対象者', '【貸与】地方創生枠機構登録番号',
  '【給付】社会的養護', '【旧給付】授業料免除対象者', '他国費受給区分',
  // §5.2: hidden sort keys, R48/R49 — NOT extra/unused columns, deleting
  // them breaks the ①学生分類CD ②学籍番号 ③奨学金№ sort order (§4.4).
  '学生分類CD', '学籍番号',
];

// §5.1: fields the design document lists that have NO backing field
// anywhere in this mock's data model (mockData.js scholarships records).
// Rather than silently printing blank cells for these and misrepresenting
// coverage, every one of these columns is filled with this exact marker so
// it's visibly obvious in the exported file which cells are real data vs.
// documented-but-not-yet-modeled. See businessRules/scholarships.js
// (fieldRules) for the same gap tracked at the audit level.
const NOT_MODELED = '—'; // 7 loan/grant detail fields + 3 special-circumstance flags, per Note.md §5.1/§7.1 R36-R47

export function buildScholarshipExportRows(filteredScholarships) {
  return filteredScholarships.map((r, idx) => {
    const student = mockDb.getStudentById ? mockDb.getStudentById(r.studentId) : null;
    return [
      idx + 1,                                    // R01 行数
      r.irregularFlag || '',                       // R02 異動FLG
      r.internationalStudentF ? '1' : '',           // R03 留学生F
      r.combinedUseF ? '*' : '',                    // R04 併用FLG — §4.4: "*"/blank, never a literal boolean
      r.studentId || '',                            // R05 学籍No
      student ? `${student.lastName} ${student.firstName}` : '', // R06 氏名（NITAS）
      student ? `${student.lastName} ${student.firstName}` : '', // R07 氏名(奨学金) — mock has one name source; doc distinguishes 2 sources we don't model separately
      student?.grade ?? '',                         // R08 学年
      student?.statusCd === 'active' ? '在籍' : '非在籍', // R09 学籍
      r.departmentName || student?.departmentCd || '', // R10 学科名
      r.name || '',                                 // R11 奨学金名
      r.guarantee || '',                            // R12 保証
      r.type || '',                                 // R13 種別
      r.lendingDiv || '',                           // R14 貸与区分
      r.supportDiv || '',                           // R15 給付支援区分
      r.supportDivDetail || '',                     // R16 支援区分内訳
      r.scholarshipNo || '',                         // R17 奨学金№ ③sort
      r.adoptionType || '',                         // R18 採用種別
      r.interestRate || '',                         // R19 金利
      r.lendingAmountChanged ? '1' : '',            // R20 貸与額変更F
      r.amount ?? '',                                // R21 貸与額
      r.additionalAmount || '',                     // R22 増額
      r.periodStart || '',                           // R23 期間開始年月
      r.periodEnd || '',                             // R24 期間終了年月
      r.lastPayDate || '',                           // R25 最終交付日
      r.remarks || '',                               // R26 備考
      NOT_MODELED,                                   // R27 研究室名
      NOT_MODELED,                                   // R28 旧学籍番号
      NOT_MODELED,                                   // R29 旧学籍No
      NOT_MODELED,                                   // R30 所得連動対象者
      NOT_MODELED,                                   // R31 震災復興枠対象者
      NOT_MODELED,                                   // R32 奨学生カナ氏名
      NOT_MODELED,                                   // R33 奨学生生年月日
      NOT_MODELED,                                   // R34 採用種別コード
      NOT_MODELED,                                   // R35 採用詳細コード
      NOT_MODELED,                                   // R36 入学時特別増額・一時金額給付奨学金
      NOT_MODELED,                                   // R37 リスト形式併用番号
      NOT_MODELED,                                   // R38 機械処理年月日
      NOT_MODELED,                                   // R39 【貸与】保証料月額
      NOT_MODELED,                                   // R40 【貸与】返還方式
      NOT_MODELED,                                   // R41 【貸与】第一種奨学金最高月額利用不可区分
      NOT_MODELED,                                   // R42 【貸与】返還免除内定者
      NOT_MODELED,                                   // R43 【貸与】地方創生枠対象者
      NOT_MODELED,                                   // R44 【貸与】地方創生枠機構登録番号
      NOT_MODELED,                                   // R45 【給付】社会的養護
      NOT_MODELED,                                   // R46 【旧給付】授業料免除対象者
      NOT_MODELED,                                   // R47 他国費受給区分
      r.studentClassCd ?? '',                        // R48 学生分類CD ★HIDDEN ①sort
      r.studentId || '',                              // R49 学籍番号 ★HIDDEN ②sort
    ];
  });
}

// §5.3: file name pattern 奨学生-yyyymmddhhmmss.xls. This mock writes .xlsx
// (the `xlsx` library's native, non-legacy format) rather than a literal
// .xls, since generating a true legacy .xls client-side is unnecessary extra
// complexity the doc itself flags as unconfirmed ("The Cognos version does
// not restate this. Confirm with the client.") — the yyyymmddhhmmss naming
// convention is preserved exactly; only the extension differs.
export function buildScholarshipExportFilename(now) {
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `奨学生-${stamp}.xlsx`;
}

// Sort order per §4.4: ①学生分類CD ②学籍番号 ③奨学金№ — applied before
// building rows so the hidden sort-key columns (§5.2) actually reflect the
// order the data is laid out in, not just carry the values.
export function sortForExport(filteredScholarships) {
  return [...filteredScholarships].sort((a, b) => {
    if (a.studentClassCd !== b.studentClassCd) return (a.studentClassCd ?? 0) - (b.studentClassCd ?? 0);
    if (a.studentId !== b.studentId) return (a.studentId || '').localeCompare(b.studentId || '');
    return (a.scholarshipNo || '').localeCompare(b.scholarshipNo || '');
  });
}

// Hides the 2 sort-key columns (indices 47 and 48, zero-based — the last 2
// of the 49) in the generated worksheet, matching §5.2's "HIDDEN, not
// missing — you can unhide them in Excel" behavior.
function hideSortKeyColumns(worksheet) {
  worksheet['!cols'] = worksheet['!cols'] || [];
  const hiddenIndexes = [EXCEL_COLUMN_HEADERS.length - 2, EXCEL_COLUMN_HEADERS.length - 1];
  hiddenIndexes.forEach(i => {
    worksheet['!cols'][i] = { ...(worksheet['!cols'][i] || {}), hidden: true };
  });
}

export function exportScholarshipsToExcel(filteredScholarships, meta = {}) {
  const sorted = sortForExport(filteredScholarships);
  const rows = buildScholarshipExportRows(sorted);
  const now = new Date();
  const filename = buildScholarshipExportFilename(now);

  const metaRows = [
    ['【学生支援課】奨学金（検索・一覧・更新） R228'],
    [`作成日：${now.toLocaleDateString('ja-JP')}`],
    [`検索結果件数：${sorted.length}`],
    [],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([...metaRows, EXCEL_COLUMN_HEADERS, ...rows]);
  hideSortKeyColumns(ws);
  XLSX.utils.book_append_sheet(wb, ws, '奨学金データ');
  XLSX.writeFile(wb, filename);
  return filename;
}
