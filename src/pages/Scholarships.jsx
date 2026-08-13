import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Card, Input, Select, Button, Table, Space, Row, Col, Typography, message, Tooltip,
  Checkbox, Tag, Alert, Empty,
} from 'antd';
import {
  PrinterOutlined, DeleteOutlined, PlusOutlined, ArrowLeftOutlined,
  EditOutlined, CheckOutlined, CloseOutlined,
} from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { confirmSave, confirmDelete, confirmPrint } from '../utils/confirm';

// ============================================================================
// R228 —【学生支援課】奨学金（検索・一覧・更新）
// Implemented from Doc/R228_Cognos_設計書_【学生支援課】奨学金（検索・一覧・更新）.xlsx
//
// Sheet -> code map:
//   02. プロンプト設計        -> PROMPTS P01–P12 (search form)
//   03. レポート設計・検索結果 -> 11 filters, count-only result page, B01–B06
//   03. レポート設計・Excel出力 -> EXCEL_COLUMNS (R01–R49)
//   04. レポート設計・更新画面  -> MASTERS (S01–S07), GRID_COLUMNS (R01–R26)
//   別紙_Carat簡易設計書       -> tack-seal SQL, address packing, save/delete rules
//
// All data below is mock data held in plain consts, seeded into component state.
// ============================================================================

const { Title, Paragraph, Text } = Typography;

// ============================================================================
// MOCK DATA 1 — DROPDOWN MASTERS (sheet 04, singletons S01–S07)
// Every list starts with a single half-width space per amendment v1.2:
//   Name:"", Id:0  ->  Name:" ", Id:0   (empty string breaks the Node handoff)
// ============================================================================

const MST_IRREGULAR_FLAG = [ // S01  014_TBL_奨学金異動F  (16 incl. blank)
  ' ', '休止', '保留', '停止', '廃止', '警告', '採用消', '死亡',
  '満期', '移行', '給付', '転学', '辞退', '辞退（移行）', '退学', '除籍',
];

const MST_TYPE = [' ', '1', '2', '全', '半'];                    // S02 種別
const MST_LENDING_DIV = [' ', '月額', '年額', '一括'];            // S03 貸与区分
const MST_SUPPORT_DETAIL = [' ', '多子', '理工農'];               // S04 支援区分内訳
const MST_ADOPTION_TYPE = [' ', '予約', '移行', '給付', '緊応', '臨時', '増額', '追加', '編入']; // S05
const MST_INTEREST = [' ', '固', '見'];                           // S06 金利
const MST_GUARANTEE = [' ', '機', '人'];                          // S07b 保証

const MST_SCHOLARSHIP_NAME = [ // S07  014_TBL_奨学金名 (38 + blank)
  ' ',
  'JASSO', '入試奨学金', '特別奨学生', 'RS', 'ES', '大川奨学金', 'AO入試奨学金',
  '奨学振興基金', '総合資格奨学金', '工友会奨学金', 'あしなが育英会',
  '高島科学技術振興財団', '学習奨励費', '減免奨学金', '小金井市奨学金',
  '清国奨学会', '新聞奨学金（毎日）', '別科特別入試', '堀川産業奨学金',
  '本田弁二郎奨学金', 'SAKUコスモス', 'エフテック奨学財団', 'ツツミ奨学財団',
  'ナガワひまわり財団', 'ロータリー米山奨学金', 'ロータリ米山記念奨学会',
  'ロータリ米山記念奨学金', '学習奨励費（一般）', '学習奨励費（一般枠）',
  '学習奨励費（特別枠）', '広沢育英会', '授業料減免', '秋山金生奨学金',
  '常盤大宮市奨学金', '中村積善会', '鳥取県育英資金', '福井県奨学金',
  '明光教育研究所奨学金',
];

const MST_REMARKS = [' ', '除籍', '休学', '卒研', '単位'];

// ----------------------------------------------------------------------------
// DISPLAY LABELS FOR MASTER VALUES
// The arrays above hold the RAW values exactly as the database stores them —
// those must never change or they stop matching. This map only affects how a
// value is *shown*: "月額" renders as "Monthly (月額)". Anything not listed
// here (scholarship names, codes like 1 / 2) is shown as-is.
//
// IMPORTANT — the design document LISTS every master value but never DEFINES
// any of them. The English below is therefore a plain-Japanese reading, not
// spec. Have the client confirm the business meanings; where a value is
// genuinely ambiguous (種別 全 / 半) it is deliberately left untranslated.
// ----------------------------------------------------------------------------
const VALUE_EN = {
  // 異動FLG — irregularity statuses
  休止: 'Suspended', 保留: 'On hold', 停止: 'Stopped', 廃止: 'Abolished',
  警告: 'Warning', 採用消: 'Award cancelled', 死亡: 'Deceased', 満期: 'Matured',
  移行: 'Transferred', 給付: 'Grant', 転学: 'Changed school', 辞退: 'Declined',
  '辞退（移行）': 'Declined (transfer)', 退学: 'Withdrawn', 除籍: 'Expelled',
  // 種別 (type) — 1 / 2 / 全 / 半. The document lists the values but never
  // defines them (51 occurrences, zero definitions). Best reading:
  //   1 / 2   JASSO loans      第一種 interest-free / 第二種 interest-bearing
  //   全 / 半  university award  full amount / half amount
  // Evidence for 全/半: screenshot image7.png shows Scholarship No.
  // "2016-特半-4" — 特半 = 特別 (Special Scholar) + 半.
  // Left untranslated in the dropdown until the client confirms; the search
  // form carries the explanation as a hint instead.
  // 貸与区分 — lending division
  月額: 'Monthly', 年額: 'Yearly', 一括: 'Lump sum',
  // 支援区分内訳 — support detail
  多子: 'Multi-child household', 理工農: 'Science / Eng / Agri',
  // 採用種別 — adoption type
  予約: 'Reserved', 緊応: 'Emergency', 臨時: 'Temporary', 増額: 'Increased',
  追加: 'Additional', 編入: 'Transfer entry',
  // 金利 — interest
  固: 'Fixed', 見: 'Variable',
  // 保証 — guarantee
  機: 'Institutional', 人: 'Personal',
  // 備考 — remarks
  休学: 'Leave of absence', 卒研: 'Graduation research', 単位: 'Credits',
};

/** Render a master value as "English (日本語)"; unchanged if no translation. */
const valueLabel = (v) => {
  const raw = String(v ?? '');
  if (raw.trim() === '') return '(blank)';
  const en = VALUE_EN[raw.trim()];
  return en ? `${en} (${raw.trim()})` : raw.trim();
};

// P12 list without the blank entry — the screenshot shows every status as a
// tickable row, and every box starts TICKED (ticking EXCLUDES that status).
const IRREGULAR_VALUES = MST_IRREGULAR_FLAG.filter((f) => f.trim() !== '');

// NOTE: the live-screen screenshot shows a row-limit guard
// (「対象件数が多すぎるため、更新はできません。」at 101 rows), but no sheet
// states a threshold, so it is deliberately NOT implemented here.

// P05 group expansion (別紙_Carat rows 148–160). Picking a group name searches
// for every member; `_下記以外` means "everything except the listed names".
const SCHOLARSHIP_GROUPS = {
  '学業奨励奨学金': ['ES', 'RS'],
  '入試奨学金（グループ）': ['特別奨学生', 'AO入試奨学金', '奨学振興基金', '入試奨学金', '秋山金生奨学金'],
  '新聞奨学生': ['新聞奨学金（毎日）'],
  '学内奨学金': ['工友会奨学金', '大川奨学金'],
};
const GROUP_EXCLUDE_KEY = '_下記以外';

// English names for the P05 group entries (the groups are search shortcuts,
// not stored values, so translating their labels is safe).
const GROUP_EN = {
  '学業奨励奨学金': 'Academic Encouragement',
  '入試奨学金（グループ）': 'Entrance Scholarships',
  '新聞奨学生': 'Newspaper Scholarship',
  '学内奨学金': 'Internal Scholarship',
};
const GROUP_EXCLUDE_MEMBERS = [
  'JASSO', 'ES', 'RS', '特別奨学生', 'AO入試奨学金', '奨学振興基金',
  '入試奨学金', '秋山金生奨学金', '工友会奨学金', '大川奨学金',
];

// ============================================================================
// MOCK DATA 2 — STUDENT CLASSIFICATION (P01)
// 別紙_Carat rows 109–115: undergrad = code range 1..1, graduate = 2..3.
// ============================================================================
const MST_STUDENT_CLASS = [
  { value: '', label: 'All (すべて)', range: null },
  { value: '1', label: '1  Undergraduate (学部生)', range: [1, 1] },
  { value: '2', label: '2  Graduate (大学院生)', range: [2, 3] },
];

// ============================================================================
// MOCK DATA 3 — DEPARTMENT MASTER (001_TBL_学科)
// latestFlag drives filter F01 ([最新フラグ]=1) on the prompt dropdown.
// startDate/endDate drive MANDATORY filter #11 — a student is matched to the
// department version whose window contains their enrolment date, so a 2019
// enrollee keeps the 2019 department name.
// ============================================================================
const MST_DEPARTMENT = [
  // Old undergraduate structure (closed 2023-03-31) — not selectable, still joins
  { cd: '1', name: '機械工学科', classCd: 1, latestFlag: 0, startDate: '2010-04-01', endDate: '2023-03-31', abbr: '機械' },
  { cd: '2', name: '電気電子工学科', classCd: 1, latestFlag: 0, startDate: '2010-04-01', endDate: '2023-03-31', abbr: '電電' },
  { cd: '3', name: '建築学科', classCd: 1, latestFlag: 0, startDate: '2010-04-01', endDate: '2023-03-31', abbr: '建築' },
  { cd: '4', name: '創造システム工学科', classCd: 1, latestFlag: 0, startDate: '2010-04-01', endDate: '2023-03-31', abbr: '創造' },
  { cd: '5', name: '情報工学科', classCd: 1, latestFlag: 0, startDate: '2010-04-01', endDate: '2023-03-31', abbr: '情報' },
  { cd: '6', name: 'ものづくり環境学科', classCd: 1, latestFlag: 0, startDate: '2010-04-01', endDate: '2023-03-31', abbr: 'もの' },
  { cd: '7', name: '生活環境デザイン学科', classCd: 1, latestFlag: 0, startDate: '2010-04-01', endDate: '2023-03-31', abbr: '生活' },
  // Current undergraduate structure (from 2023-04-01)
  { cd: 'M', name: '機械工学科', classCd: 1, latestFlag: 1, startDate: '2023-04-01', endDate: '2099-12-31', abbr: '機械' },
  { cd: 'E', name: '電気電子工学科', classCd: 1, latestFlag: 1, startDate: '2023-04-01', endDate: '2099-12-31', abbr: '電電' },
  { cd: 'C', name: '応用化学科', classCd: 1, latestFlag: 1, startDate: '2023-04-01', endDate: '2099-12-31', abbr: '応化' },
  { cd: 'R', name: 'ロボティクス学科', classCd: 1, latestFlag: 1, startDate: '2023-04-01', endDate: '2099-12-31', abbr: 'ロボ' },
  { cd: 'I', name: '情報メディア工学科', classCd: 1, latestFlag: 1, startDate: '2023-04-01', endDate: '2099-12-31', abbr: '情メ' },
  { cd: 'D', name: 'データサイエンス学科', classCd: 1, latestFlag: 1, startDate: '2023-04-01', endDate: '2099-12-31', abbr: 'デタ' },
  { cd: 'A', name: '建築学科', classCd: 1, latestFlag: 1, startDate: '2023-04-01', endDate: '2099-12-31', abbr: '建築' },
  // Graduate school (classCd 2 = master, 3 = doctor)
  { cd: 'GM', name: '機械工学専攻', classCd: 2, latestFlag: 1, startDate: '2015-04-01', endDate: '2099-12-31', abbr: '院機' },
  { cd: 'GI', name: '情報工学専攻', classCd: 2, latestFlag: 1, startDate: '2015-04-01', endDate: '2099-12-31', abbr: '院情' },
  { cd: 'DM', name: '機械工学専攻（博士）', classCd: 3, latestFlag: 1, startDate: '2015-04-01', endDate: '2099-12-31', abbr: '博機' },
];

// ============================================================================
// MOCK DATA 4 — STUDENTS
// Merges the three real masters the design document joins:
//   002_学籍基本情報MST (names, kana, birth date, sex)
//   002_学籍番号管理MST (grade, 学籍区分, enrolment date)
//   学生現住所MST / 正保証人MST (address + guarantor for the tack seals)
//
// Address is stored in FIVE separate parts exactly like 学生現住所MST, because
// the tack-seal report repacks them into 3 lines by byte length.
// prefectureCd 98 = overseas/unknown -> excluded from label output (Carat r496).
// guarantor: null = no 正保証人MST row -> INNER JOIN drops them from B02.
// ============================================================================
const STUDENTS = [
  {
    studentClassCd: 1, studentNo: '260001', displayNo: '1260001',
    lastName: '本庄', firstName: '浩二', lastNameKana: 'ホンジョウ', firstNameKana: 'コウジ',
    birthDate: '2006-07-05', genderCd: '1', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'M', labName: '',
    address: { postalCode: '702-7204', prefectureCd: '12', prefecture: '千葉県', city: '船橋市', town: '本町', block: '3-1-5', building: 'リバーサイド402' },
    guarantor: {
      lastName: '本庄', firstName: 'さくら', lastNameKana: 'ホンジョウ', firstNameKana: '', relation: '母',
      address: { postalCode: '702-7204', prefectureCd: '12', prefecture: '千葉県', city: '船橋市', town: '本町', block: '3-1-5', building: 'リバーサイド402' }
    },
  },
  {
    studentClassCd: 1, studentNo: '260002', displayNo: '1260002',
    lastName: '戸田', firstName: '彩花', lastNameKana: 'トダ', firstNameKana: 'アヤカ',
    birthDate: '2006-02-26', genderCd: '2', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'E', labName: '',
    address: { postalCode: '389-3306', prefectureCd: '12', prefecture: '千葉県', city: '船橋市', town: '本町', block: '3-1-5', building: 'リバーサイド402' },
    guarantor: {
      lastName: '戸田', firstName: '正雄', lastNameKana: 'トダ', firstNameKana: '', relation: '叔父',
      address: { postalCode: '389-3306', prefectureCd: '12', prefecture: '千葉県', city: '船橋市', town: '本町', block: '3-1-5', building: 'リバーサイド402' }
    },
  },
  {
    studentClassCd: 1, studentNo: '260003', displayNo: '1260003',
    lastName: '越谷', firstName: '正雄', lastNameKana: 'コシガヤ', firstNameKana: 'マサオ',
    birthDate: '2006-10-04', genderCd: '1', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'C', labName: '',
    address: { postalCode: '712-9668', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' },
    guarantor: {
      lastName: '越谷', firstName: '結衣', lastNameKana: 'コシガヤ', firstNameKana: '', relation: '兄',
      address: { postalCode: '712-9668', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '260004', displayNo: '1260004',
    lastName: '越谷', firstName: '葵', lastNameKana: 'コシガヤ', firstNameKana: 'アオイ',
    birthDate: '2006-01-17', genderCd: '2', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'R', labName: '',
    address: { postalCode: '317-5649', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' },
    guarantor: {
      lastName: '越谷', firstName: '蓮', lastNameKana: 'コシガヤ', firstNameKana: '', relation: '兄',
      address: { postalCode: '317-5649', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' }
    },
  },
  {
    studentClassCd: 1, studentNo: '260005', displayNo: '1260005',
    lastName: '三郷', firstName: '正雄', lastNameKana: 'ミサト', firstNameKana: 'マサオ',
    birthDate: '2006-12-04', genderCd: '1', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'I', labName: '',
    address: { postalCode: '768-4851', prefectureCd: '11', prefecture: '埼玉県', city: '春日部市', town: '中央', block: '1-1-1', building: '' },
    guarantor: {
      lastName: '三郷', firstName: '和子', lastNameKana: 'ミサト', firstNameKana: '', relation: '母',
      address: { postalCode: '768-4851', prefectureCd: '11', prefecture: '埼玉県', city: '春日部市', town: '中央', block: '1-1-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '260006', displayNo: '1260006',
    lastName: '深谷', firstName: 'さくら', lastNameKana: 'フカヤ', firstNameKana: 'サクラ',
    birthDate: '2006-04-18', genderCd: '2', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'D', labName: '',
    address: { postalCode: '849-3168', prefectureCd: '11', prefecture: '埼玉県', city: 'さいたま市浦和区', town: '高砂', block: '3-15-1', building: 'コーポ高砂205' },
    guarantor: {
      lastName: '深谷', firstName: '颯太', lastNameKana: 'フカヤ', firstNameKana: '', relation: '祖父',
      address: { postalCode: '849-3168', prefectureCd: '11', prefecture: '埼玉県', city: 'さいたま市浦和区', town: '高砂', block: '3-15-1', building: 'コーポ高砂205' }
    },
  },
  {
    studentClassCd: 1, studentNo: '260007', displayNo: '1260007',
    lastName: '鴻巣', firstName: '悠斗', lastNameKana: 'コウノス', firstNameKana: 'ユウト',
    birthDate: '2006-11-28', genderCd: '1', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'A', labName: '',
    address: { postalCode: '315-1718', prefectureCd: '13', prefecture: '東京都', city: '世田谷区', town: '桜新町', block: '1-2-3', building: 'メゾン桜101号室' },
    guarantor: {
      lastName: '鴻巣', firstName: '真理', lastNameKana: 'コウノス', firstNameKana: '', relation: '叔父',
      address: { postalCode: '315-1718', prefectureCd: '13', prefecture: '東京都', city: '世田谷区', town: '桜新町', block: '1-2-3', building: 'メゾン桜101号室' }
    },
  },
  {
    studentClassCd: 1, studentNo: '250008', displayNo: '1250008',
    lastName: '行田', firstName: 'さくら', lastNameKana: 'ギョウダ', firstNameKana: 'サクラ',
    birthDate: '2005-07-28', genderCd: '2', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'M', labName: '',
    address: { postalCode: '217-4201', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' },
    guarantor: {
      lastName: '行田', firstName: '大輔', lastNameKana: 'ギョウダ', firstNameKana: '', relation: '母',
      address: { postalCode: '217-4201', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '250009', displayNo: '1250009',
    lastName: '鴻巣', firstName: '陽菜', lastNameKana: 'コウノス', firstNameKana: 'ヒナ',
    birthDate: '2005-10-05', genderCd: '2', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'E', labName: '',
    address: { postalCode: '705-4889', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' },
    guarantor: {
      lastName: '鴻巣', firstName: '颯太', lastNameKana: 'コウノス', firstNameKana: '', relation: '祖父',
      address: { postalCode: '705-4889', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '250010', displayNo: '1250010',
    lastName: '鴻巣', firstName: '拓海', lastNameKana: 'コウノス', firstNameKana: 'タクミ',
    birthDate: '2005-04-16', genderCd: '1', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'C', labName: '',
    address: { postalCode: '287-1101', prefectureCd: '11', prefecture: '埼玉県', city: '加須市', town: '中央', block: '1-2-1', building: 'サンハイツ302' },
    guarantor: {
      lastName: '鴻巣', firstName: '真理', lastNameKana: 'コウノス', firstNameKana: '', relation: '叔父',
      address: { postalCode: '287-1101', prefectureCd: '11', prefecture: '埼玉県', city: '加須市', town: '中央', block: '1-2-1', building: 'サンハイツ302' }
    },
  },
  {
    studentClassCd: 1, studentNo: '250011', displayNo: '1250011',
    lastName: '北本', firstName: '健太', lastNameKana: 'キタモト', firstNameKana: 'ケンタ',
    birthDate: '2005-02-03', genderCd: '1', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'R', labName: '',
    address: { postalCode: '567-6358', prefectureCd: '10', prefecture: '群馬県', city: '高崎市', town: '八島町', block: '5-5-5', building: '' },
    guarantor: null, // no 正保証人MST row -> excluded from B02 guarantor labels
  },
  {
    studentClassCd: 1, studentNo: '250012', displayNo: '1250012',
    lastName: '朝霞', firstName: '大輔', lastNameKana: 'アサカ', firstNameKana: 'ダイスケ',
    birthDate: '2005-05-04', genderCd: '1', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'I', labName: '',
    address: { postalCode: '614-8802', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' },
    guarantor: {
      lastName: '朝霞', firstName: '陽菜', lastNameKana: 'アサカ', firstNameKana: '', relation: '父',
      address: { postalCode: '614-8802', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' }
    },
  },
  {
    studentClassCd: 1, studentNo: '250013', displayNo: '1250013',
    lastName: '所沢', firstName: '颯太', lastNameKana: 'トコロザワ', firstNameKana: 'ソウタ',
    birthDate: '2005-02-16', genderCd: '1', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'D', labName: '',
    address: { postalCode: '', prefectureCd: '98', prefecture: '国外', city: 'Hanoi', town: 'Gangnam-gu', block: '', building: '' },
    guarantor: {
      lastName: '所沢', firstName: '陽菜', lastNameKana: 'トコロザワ', firstNameKana: '', relation: '叔父',
      address: { postalCode: '', prefectureCd: '98', prefecture: '国外', city: 'Hanoi', town: 'Gangnam-gu', block: '', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '250014', displayNo: '1250014',
    lastName: '草加', firstName: '京子', lastNameKana: 'ソウカ', firstNameKana: 'キョウコ',
    birthDate: '2005-06-15', genderCd: '2', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'A', labName: '',
    address: { postalCode: '596-5712', prefectureCd: '11', prefecture: '埼玉県', city: '越谷市', town: '越ヶ谷', block: '5-6-7', building: '' },
    guarantor: {
      lastName: '草加', firstName: '直樹', lastNameKana: 'ソウカ', firstNameKana: '', relation: '母',
      address: { postalCode: '596-5712', prefectureCd: '11', prefecture: '埼玉県', city: '越谷市', town: '越ヶ谷', block: '5-6-7', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '240015', displayNo: '1240015',
    lastName: '川口', firstName: '京子', lastNameKana: 'カワグチ', firstNameKana: 'キョウコ',
    birthDate: '2004-04-20', genderCd: '2', grade: 3, enrollmentStatus: '在学',
    enrollmentDate: '2024-04-01', departmentCd: 'M', labName: '山本研究室',
    address: { postalCode: '284-7318', prefectureCd: '11', prefecture: '埼玉県', city: '越谷市', town: '越ヶ谷', block: '5-6-7', building: '' },
    guarantor: {
      lastName: '川口', firstName: '直樹', lastNameKana: 'カワグチ', firstNameKana: '', relation: '父',
      address: { postalCode: '284-7318', prefectureCd: '11', prefecture: '埼玉県', city: '越谷市', town: '越ヶ谷', block: '5-6-7', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '240016', displayNo: '1240016',
    lastName: '志木', firstName: '悠斗', lastNameKana: 'シキ', firstNameKana: 'ユウト',
    birthDate: '2004-03-01', genderCd: '1', grade: 3, enrollmentStatus: '在学',
    enrollmentDate: '2024-04-01', departmentCd: 'E', labName: '鈴木研究室',
    address: { postalCode: '711-9454', prefectureCd: '11', prefecture: '埼玉県', city: '春日部市', town: '中央', block: '1-1-1', building: '' },
    guarantor: {
      lastName: '志木', firstName: '愛', lastNameKana: 'シキ', firstNameKana: '', relation: '祖父',
      address: { postalCode: '711-9454', prefectureCd: '11', prefecture: '埼玉県', city: '春日部市', town: '中央', block: '1-1-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '240017', displayNo: '1240017',
    lastName: '志木', firstName: '真理', lastNameKana: 'シキ', firstNameKana: 'マリ',
    birthDate: '2004-01-23', genderCd: '2', grade: 3, enrollmentStatus: '退学',
    enrollmentDate: '2024-04-01', departmentCd: 'C', labName: '田中研究室',
    address: { postalCode: '259-4078', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' },
    guarantor: {
      lastName: '志木', firstName: '浩二', lastNameKana: 'シキ', firstNameKana: '', relation: '父',
      address: { postalCode: '259-4078', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '240018', displayNo: '1240018',
    lastName: '加須', firstName: '一郎', lastNameKana: 'カゾ', firstNameKana: 'イチロウ',
    birthDate: '2004-06-20', genderCd: '1', grade: 3, enrollmentStatus: '在学',
    enrollmentDate: '2024-04-01', departmentCd: 'R', labName: '渡辺研究室',
    address: { postalCode: '403-5947', prefectureCd: '13', prefecture: '東京都', city: '新宿区', town: '西新宿七丁目', block: '20-1', building: 'グランドタワーレジデンス1502号室' },
    guarantor: {
      lastName: '加須', firstName: '芽衣', lastNameKana: 'カゾ', firstNameKana: '', relation: '祖父',
      address: { postalCode: '403-5947', prefectureCd: '13', prefecture: '東京都', city: '新宿区', town: '西新宿七丁目', block: '20-1', building: 'グランドタワーレジデンス1502号室' }
    },
  },
  {
    studentClassCd: 1, studentNo: '240019', displayNo: '1240019',
    lastName: '鴻巣', firstName: '恵子', lastNameKana: 'コウノス', firstNameKana: 'ケイコ',
    birthDate: '2004-01-25', genderCd: '2', grade: 3, enrollmentStatus: '休学',
    enrollmentDate: '2024-04-01', departmentCd: 'I', labName: '中村研究室',
    address: { postalCode: '413-1488', prefectureCd: '09', prefecture: '栃木県', city: '宇都宮市', town: '馬場通り', block: '2-2-2', building: 'タワーレジデンス1201' },
    guarantor: {
      lastName: '鴻巣', firstName: '蓮', lastNameKana: 'コウノス', firstNameKana: '', relation: '叔父',
      address: { postalCode: '413-1488', prefectureCd: '09', prefecture: '栃木県', city: '宇都宮市', town: '馬場通り', block: '2-2-2', building: 'タワーレジデンス1201' }
    },
  },
  {
    studentClassCd: 1, studentNo: '240020', displayNo: '1240020',
    lastName: '三郷', firstName: '正雄', lastNameKana: 'ミサト', firstNameKana: 'マサオ',
    birthDate: '2004-01-14', genderCd: '1', grade: 3, enrollmentStatus: '在学',
    enrollmentDate: '2024-04-01', departmentCd: 'D', labName: '小林研究室',
    address: { postalCode: '415-4602', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' },
    guarantor: {
      lastName: '三郷', firstName: '凛', lastNameKana: 'ミサト', firstNameKana: '', relation: '叔父',
      address: { postalCode: '415-4602', prefectureCd: '11', prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台', block: '4-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '240021', displayNo: '1240021',
    lastName: '上尾', firstName: '太郎', lastNameKana: 'アゲオ', firstNameKana: 'タロウ',
    birthDate: '2004-02-05', genderCd: '1', grade: 3, enrollmentStatus: '在学',
    enrollmentDate: '2024-04-01', departmentCd: 'A', labName: '田中研究室',
    address: { postalCode: '552-3765', prefectureCd: '08', prefecture: '茨城県', city: '古河市', town: '本町', block: '1-4-9', building: '' },
    guarantor: {
      lastName: '上尾', firstName: '愛', lastNameKana: 'アゲオ', firstNameKana: '', relation: '兄',
      address: { postalCode: '552-3765', prefectureCd: '08', prefecture: '茨城県', city: '古河市', town: '本町', block: '1-4-9', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '230022', displayNo: '1230022',
    lastName: '久喜', firstName: '芽衣', lastNameKana: 'クキ', firstNameKana: 'メイ',
    birthDate: '2003-02-24', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2023-04-01', departmentCd: 'M', labName: '渡辺研究室',
    address: { postalCode: '239-1033', prefectureCd: '13', prefecture: '東京都', city: '世田谷区', town: '桜新町', block: '1-2-3', building: 'メゾン桜101号室' },
    guarantor: null, // no 正保証人MST row -> excluded from B02 guarantor labels
  },
  {
    studentClassCd: 1, studentNo: '230023', displayNo: '1230023',
    lastName: '熊谷', firstName: '芽衣', lastNameKana: 'クマガヤ', firstNameKana: 'メイ',
    birthDate: '2003-08-12', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2023-04-01', departmentCd: 'E', labName: '田中研究室',
    address: { postalCode: '600-8426', prefectureCd: '11', prefecture: '埼玉県', city: '久喜市', town: '久喜東', block: '2-5-8', building: '' },
    guarantor: {
      lastName: '熊谷', firstName: '太郎', lastNameKana: 'クマガヤ', firstNameKana: '', relation: '父',
      address: { postalCode: '600-8426', prefectureCd: '11', prefecture: '埼玉県', city: '久喜市', town: '久喜東', block: '2-5-8', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '230024', displayNo: '1230024',
    lastName: '本庄', firstName: '愛', lastNameKana: 'ホンジョウ', firstNameKana: 'アイ',
    birthDate: '2003-02-08', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2023-04-01', departmentCd: 'C', labName: '伊藤研究室',
    address: { postalCode: '650-4509', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' },
    guarantor: {
      lastName: '本庄', firstName: '颯太', lastNameKana: 'ホンジョウ', firstNameKana: '', relation: '父',
      address: { postalCode: '650-4509', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' }
    },
  },
  {
    studentClassCd: 1, studentNo: '230025', displayNo: '1230025',
    lastName: '三郷', firstName: '大輔', lastNameKana: 'ミサト', firstNameKana: 'ダイスケ',
    birthDate: '2003-02-28', genderCd: '1', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2023-04-01', departmentCd: 'R', labName: '中村研究室',
    address: { postalCode: '199-7291', prefectureCd: '09', prefecture: '栃木県', city: '宇都宮市', town: '馬場通り', block: '2-2-2', building: 'タワーレジデンス1201' },
    guarantor: {
      lastName: '三郷', firstName: '彩花', lastNameKana: 'ミサト', firstNameKana: '', relation: '母',
      address: { postalCode: '199-7291', prefectureCd: '09', prefecture: '栃木県', city: '宇都宮市', town: '馬場通り', block: '2-2-2', building: 'タワーレジデンス1201' }
    },
  },
  {
    studentClassCd: 1, studentNo: '230026', displayNo: '1230026',
    lastName: '和光', firstName: '隆志', lastNameKana: 'ワコウ', firstNameKana: 'タカシ',
    birthDate: '2003-07-09', genderCd: '1', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2023-04-01', departmentCd: 'I', labName: '高橋研究室',
    address: { postalCode: '', prefectureCd: '98', prefecture: '国外', city: 'Seoul', town: 'Gangnam-gu', block: '', building: '' },
    guarantor: {
      lastName: '和光', firstName: '愛', lastNameKana: 'ワコウ', firstNameKana: '', relation: '兄',
      address: { postalCode: '', prefectureCd: '98', prefecture: '国外', city: 'Seoul', town: 'Gangnam-gu', block: '', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '230027', displayNo: '1230027',
    lastName: '大宮', firstName: '凛', lastNameKana: 'オオミヤ', firstNameKana: 'リン',
    birthDate: '2003-06-03', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2023-04-01', departmentCd: 'D', labName: '小林研究室',
    address: { postalCode: '290-5172', prefectureCd: '11', prefecture: '埼玉県', city: '加須市', town: '中央', block: '1-2-1', building: 'サンハイツ302' },
    guarantor: {
      lastName: '大宮', firstName: '颯太', lastNameKana: 'オオミヤ', firstNameKana: '', relation: '叔父',
      address: { postalCode: '290-5172', prefectureCd: '11', prefecture: '埼玉県', city: '加須市', town: '中央', block: '1-2-1', building: 'サンハイツ302' }
    },
  },
  {
    studentClassCd: 1, studentNo: '230028', displayNo: '1230028',
    lastName: '三郷', firstName: '和子', lastNameKana: 'ミサト', firstNameKana: 'カズコ',
    birthDate: '2003-02-26', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2023-04-01', departmentCd: 'A', labName: '小林研究室',
    address: { postalCode: '627-4542', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' },
    guarantor: {
      lastName: '三郷', firstName: '隆志', lastNameKana: 'ミサト', firstNameKana: '', relation: '母',
      address: { postalCode: '627-4542', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' }
    },
  },
  {
    studentClassCd: 1, studentNo: '190029', displayNo: '1190029',
    lastName: '行田', firstName: '隆志', lastNameKana: 'ギョウダ', firstNameKana: 'タカシ',
    birthDate: '2003-08-28', genderCd: '1', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2019-04-01', departmentCd: '1', labName: '田中研究室',
    address: { postalCode: '593-1547', prefectureCd: '08', prefecture: '茨城県', city: '古河市', town: '本町', block: '1-4-9', building: '' },
    guarantor: {
      lastName: '行田', firstName: '愛', lastNameKana: 'ギョウダ', firstNameKana: '', relation: '兄',
      address: { postalCode: '593-1547', prefectureCd: '08', prefecture: '茨城県', city: '古河市', town: '本町', block: '1-4-9', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '190030', displayNo: '1190030',
    lastName: '吉川', firstName: '真理', lastNameKana: 'ヨシカワ', firstNameKana: 'マリ',
    birthDate: '2003-07-06', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2019-04-01', departmentCd: '2', labName: '佐藤研究室',
    address: { postalCode: '526-7064', prefectureCd: '11', prefecture: '埼玉県', city: '越谷市', town: '越ヶ谷', block: '5-6-7', building: '' },
    guarantor: {
      lastName: '吉川', firstName: '悠斗', lastNameKana: 'ヨシカワ', firstNameKana: '', relation: '祖父',
      address: { postalCode: '526-7064', prefectureCd: '11', prefecture: '埼玉県', city: '越谷市', town: '越ヶ谷', block: '5-6-7', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '190031', displayNo: '1190031',
    lastName: '新座', firstName: '颯太', lastNameKana: 'ニイザ', firstNameKana: 'ソウタ',
    birthDate: '2003-12-06', genderCd: '1', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2019-04-01', departmentCd: '3', labName: '',
    address: { postalCode: '866-2247', prefectureCd: '09', prefecture: '栃木県', city: '宇都宮市', town: '馬場通り', block: '2-2-2', building: 'タワーレジデンス1201' },
    guarantor: {
      lastName: '新座', firstName: '美玲', lastNameKana: 'ニイザ', firstNameKana: '', relation: '叔父',
      address: { postalCode: '866-2247', prefectureCd: '09', prefecture: '栃木県', city: '宇都宮市', town: '馬場通り', block: '2-2-2', building: 'タワーレジデンス1201' }
    },
  },
  {
    studentClassCd: 1, studentNo: '190032', displayNo: '1190032',
    lastName: '大宮', firstName: 'さくら', lastNameKana: 'オオミヤ', firstNameKana: 'サクラ',
    birthDate: '2003-04-10', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2019-04-01', departmentCd: '4', labName: '高橋研究室',
    address: { postalCode: '531-9392', prefectureCd: '13', prefecture: '東京都', city: '新宿区', town: '西新宿七丁目', block: '20-1', building: 'グランドタワーレジデンス1502号室' },
    guarantor: {
      lastName: '大宮', firstName: '大輔', lastNameKana: 'オオミヤ', firstNameKana: '', relation: '母',
      address: { postalCode: '531-9392', prefectureCd: '13', prefecture: '東京都', city: '新宿区', town: '西新宿七丁目', block: '20-1', building: 'グランドタワーレジデンス1502号室' }
    },
  },
  {
    studentClassCd: 1, studentNo: '190033', displayNo: '1190033',
    lastName: '行田', firstName: '真理', lastNameKana: 'ギョウダ', firstNameKana: 'マリ',
    birthDate: '2003-03-09', genderCd: '2', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2019-04-01', departmentCd: '5', labName: '鈴木研究室',
    address: { postalCode: '712-9132', prefectureCd: '12', prefecture: '千葉県', city: '船橋市', town: '本町', block: '3-1-5', building: 'リバーサイド402' },
    guarantor: null, // no 正保証人MST row -> excluded from B02 guarantor labels
  },
  {
    studentClassCd: 1, studentNo: '190034', displayNo: '1190034',
    lastName: '三郷', firstName: '愛', lastNameKana: 'ミサト', firstNameKana: 'アイ',
    birthDate: '2003-05-25', genderCd: '2', grade: 4, enrollmentStatus: '退学',
    enrollmentDate: '2019-04-01', departmentCd: '6', labName: '小林研究室',
    address: { postalCode: '873-3288', prefectureCd: '11', prefecture: '埼玉県', city: '春日部市', town: '中央', block: '1-1-1', building: '' },
    guarantor: {
      lastName: '三郷', firstName: '涼太', lastNameKana: 'ミサト', firstNameKana: '', relation: '祖父',
      address: { postalCode: '873-3288', prefectureCd: '11', prefecture: '埼玉県', city: '春日部市', town: '中央', block: '1-1-1', building: '' }
    },
  },
  {
    studentClassCd: 1, studentNo: '190035', displayNo: '1190035',
    lastName: '大宮', firstName: '颯太', lastNameKana: 'オオミヤ', firstNameKana: 'ソウタ',
    birthDate: '2003-01-23', genderCd: '1', grade: 4, enrollmentStatus: '在学',
    enrollmentDate: '2019-04-01', departmentCd: '7', labName: '佐藤研究室',
    address: { postalCode: '713-6180', prefectureCd: '13', prefecture: '東京都', city: '世田谷区', town: '桜新町', block: '1-2-3', building: 'メゾン桜101号室' },
    guarantor: {
      lastName: '大宮', firstName: '愛', lastNameKana: 'オオミヤ', firstNameKana: '', relation: '叔父',
      address: { postalCode: '713-6180', prefectureCd: '13', prefecture: '東京都', city: '世田谷区', town: '桜新町', block: '1-2-3', building: 'メゾン桜101号室' }
    },
  },
  {
    studentClassCd: 2, studentNo: '260036', displayNo: '2260036',
    lastName: '杉戸', firstName: '隆志', lastNameKana: 'スギト', firstNameKana: 'タカシ',
    birthDate: '2006-05-11', genderCd: '1', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'GM', labName: '',
    address: { postalCode: '617-6413', prefectureCd: '11', prefecture: '埼玉県', city: '久喜市', town: '久喜東', block: '2-5-8', building: '' },
    guarantor: {
      lastName: '杉戸', firstName: '陽菜', lastNameKana: 'スギト', firstNameKana: '', relation: '父',
      address: { postalCode: '617-6413', prefectureCd: '11', prefecture: '埼玉県', city: '久喜市', town: '久喜東', block: '2-5-8', building: '' }
    },
  },
  {
    studentClassCd: 2, studentNo: '260037', displayNo: '2260037',
    lastName: '富士見', firstName: '太郎', lastNameKana: 'フジミ', firstNameKana: 'タロウ',
    birthDate: '2006-09-10', genderCd: '1', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'GI', labName: '',
    address: { postalCode: '356-2750', prefectureCd: '11', prefecture: '埼玉県', city: 'さいたま市大宮区', town: '桜木町', block: '2-3-4', building: 'パークサイド901' },
    guarantor: {
      lastName: '富士見', firstName: '芽衣', lastNameKana: 'フジミ', firstNameKana: '', relation: '兄',
      address: { postalCode: '356-2750', prefectureCd: '11', prefecture: '埼玉県', city: 'さいたま市大宮区', town: '桜木町', block: '2-3-4', building: 'パークサイド901' }
    },
  },
  {
    studentClassCd: 2, studentNo: '250038', displayNo: '2250038',
    lastName: '上尾', firstName: '浩二', lastNameKana: 'アゲオ', firstNameKana: 'コウジ',
    birthDate: '2005-02-02', genderCd: '1', grade: 2, enrollmentStatus: '休学',
    enrollmentDate: '2025-04-01', departmentCd: 'GM', labName: '',
    address: { postalCode: '495-8973', prefectureCd: '10', prefecture: '群馬県', city: '高崎市', town: '八島町', block: '5-5-5', building: '' },
    guarantor: {
      lastName: '上尾', firstName: '結衣', lastNameKana: 'アゲオ', firstNameKana: '', relation: '母',
      address: { postalCode: '495-8973', prefectureCd: '10', prefecture: '群馬県', city: '高崎市', town: '八島町', block: '5-5-5', building: '' }
    },
  },
  {
    studentClassCd: 2, studentNo: '250039', displayNo: '2250039',
    lastName: '杉戸', firstName: '恵子', lastNameKana: 'スギト', firstNameKana: 'ケイコ',
    birthDate: '2005-11-23', genderCd: '2', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'GI', labName: '',
    address: { postalCode: '', prefectureCd: '98', prefecture: '国外', city: 'Hanoi', town: 'Sathorn', block: '', building: '' },
    guarantor: {
      lastName: '杉戸', firstName: '浩二', lastNameKana: 'スギト', firstNameKana: '', relation: '父',
      address: { postalCode: '', prefectureCd: '98', prefecture: '国外', city: 'Hanoi', town: 'Sathorn', block: '', building: '' }
    },
  },
  {
    studentClassCd: 3, studentNo: '260040', displayNo: '3260040',
    lastName: '草加', firstName: '恵子', lastNameKana: 'ソウカ', firstNameKana: 'ケイコ',
    birthDate: '2006-06-12', genderCd: '2', grade: 1, enrollmentStatus: '在学',
    enrollmentDate: '2026-04-01', departmentCd: 'DM', labName: '',
    address: { postalCode: '808-5216', prefectureCd: '13', prefecture: '東京都', city: '新宿区', town: '西新宿七丁目', block: '20-1', building: 'グランドタワーレジデンス1502号室' },
    guarantor: {
      lastName: '草加', firstName: '太郎', lastNameKana: 'ソウカ', firstNameKana: '', relation: '兄',
      address: { postalCode: '808-5216', prefectureCd: '13', prefecture: '東京都', city: '新宿区', town: '西新宿七丁目', block: '20-1', building: 'グランドタワーレジデンス1502号室' }
    },
  },
  {
    studentClassCd: 3, studentNo: '250041', displayNo: '3250041',
    lastName: '熊谷', firstName: '颯太', lastNameKana: 'クマガヤ', firstNameKana: 'ソウタ',
    birthDate: '2005-05-17', genderCd: '1', grade: 2, enrollmentStatus: '在学',
    enrollmentDate: '2025-04-01', departmentCd: 'DM', labName: '',
    address: { postalCode: '792-2061', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' },
    guarantor: {
      lastName: '熊谷', firstName: '和子', lastNameKana: 'クマガヤ', firstNameKana: '', relation: '母',
      address: { postalCode: '792-2061', prefectureCd: '14', prefecture: '神奈川県', city: '横浜市港北区', town: '新横浜', block: '2-8-12', building: 'グリーンヒルズ705' }
    },
  },
  {
    studentClassCd: 3, studentNo: '240042', displayNo: '3240042',
    lastName: '吉川', firstName: '京子', lastNameKana: 'ヨシカワ', firstNameKana: 'キョウコ',
    birthDate: '2004-05-09', genderCd: '2', grade: 3, enrollmentStatus: '在学',
    enrollmentDate: '2024-04-01', departmentCd: 'DM', labName: '',
    address: { postalCode: '640-1846', prefectureCd: '08', prefecture: '茨城県', city: '古河市', town: '本町', block: '1-4-9', building: '' },
    guarantor: {
      lastName: '吉川', firstName: '浩二', lastNameKana: 'ヨシカワ', firstNameKana: '', relation: '叔父',
      address: { postalCode: '640-1846', prefectureCd: '08', prefecture: '茨城県', city: '古河市', town: '本町', block: '1-4-9', building: '' }
    },
  },
];

// ============================================================================
// MOCK DATA 5 — SCHOLARSHIP RECORDS (002_T_奨学金情報)
// Primary key = 学生分類CD + 学籍番号 + 奨学金№  (Carat table list, row 43).
// The first student deliberately holds THREE awards so the 3-part key can be
// seen working — under a 2-part key they would overwrite each other.
// Every value of every master (異動F, 奨学金名, 種別, 貸与区分, 支援区分内訳,
// 採用種別, 金利, 保証, 備考) appears at least once across these records.
// All 49 export columns are populated.
// ============================================================================
const SCHOLARSHIP_RECORDS = [
  {
    studentClassCd: 1, studentNo: '260001', scholarshipNo: 'J2026-001',
    irregularFlag: ' ', internationalF: false, combinedUseF: true,
    scholarshipName: 'JASSO', scholarshipKanjiName: '本庄 浩二', guarantee: ' ',
    type: ' ', lendingDiv: ' ', grantSupportDiv: '3',
    supportDetail: ' ', adoptionType: ' ', interest: ' ',
    lendingAmountChangedF: true, lendingAmount: 88000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/05/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ホンジョウ コウジ',
    scholarBirthDate: '2006/07/05', adoptionTypeCode: '01', adoptionDetailCode: '0499',
    entranceSpecialGrant: '100000', listCombinedNo: 'C-2026001', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '2472', loanRepaymentMethod: '定額返還', loanFirstTypeMaxRestrictDiv: '0',
    loanExemptionCandidate: '1', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260001', scholarshipNo: 'S2026-002',
    irregularFlag: '休止', internationalF: false, combinedUseF: true,
    scholarshipName: '入試奨学金', scholarshipKanjiName: '本庄 浩二', guarantee: '機',
    type: '1', lendingDiv: '月額', grantSupportDiv: '3',
    supportDetail: '多子', adoptionType: '予約', interest: '固',
    lendingAmountChangedF: true, lendingAmount: 100000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/02/11',
    remarks: '除籍', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '1', scholarKanaName: 'ホンジョウ コウジ',
    scholarBirthDate: '2006/07/05', adoptionTypeCode: '07', adoptionDetailCode: '0159',
    entranceSpecialGrant: '200000', listCombinedNo: 'C-2026002', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260001', scholarshipNo: 'S2026-003',
    irregularFlag: '保留', internationalF: false, combinedUseF: true,
    scholarshipName: '特別奨学生', scholarshipKanjiName: '本庄 浩二', guarantee: '人',
    type: '2', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '理工農', adoptionType: '移行', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 30000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/02/11',
    remarks: '休学', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ホンジョウ コウジ',
    scholarBirthDate: '2006/07/05', adoptionTypeCode: '03', adoptionDetailCode: '0417',
    entranceSpecialGrant: '', listCombinedNo: 'C-2026003', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260002', scholarshipNo: 'R2026-004',
    irregularFlag: '停止', internationalF: false, combinedUseF: false,
    scholarshipName: 'RS', scholarshipKanjiName: '戸田 彩花', guarantee: '機',
    type: '全', lendingDiv: '一括', grantSupportDiv: '2',
    supportDetail: '理工農', adoptionType: '給付', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 122000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/03/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '1', earthquakeQuotaF: '1', scholarKanaName: 'トダ アヤカ',
    scholarBirthDate: '2006/02/26', adoptionTypeCode: '05', adoptionDetailCode: '0311',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/03/01',
    loanGuaranteeFeeMonthly: '5615', loanRepaymentMethod: '定額返還', loanFirstTypeMaxRestrictDiv: '1',
    loanExemptionCandidate: '1', loanRegionalQuotaF: '1', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260003', scholarshipNo: 'E2026-005',
    irregularFlag: '廃止', internationalF: false, combinedUseF: false,
    scholarshipName: 'ES', scholarshipKanjiName: '越谷 正雄', guarantee: ' ',
    type: '半', lendingDiv: '月額', grantSupportDiv: '2',
    supportDetail: '多子', adoptionType: '緊応', interest: '見',
    lendingAmountChangedF: true, lendingAmount: 45000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/01/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'コシガヤ マサオ',
    scholarBirthDate: '2006/10/04', adoptionTypeCode: '04', adoptionDetailCode: '0247',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '4339', loanRepaymentMethod: '所得連動返還', loanFirstTypeMaxRestrictDiv: '0',
    loanExemptionCandidate: '', loanRegionalQuotaF: '1', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260004', scholarshipNo: 'S2026-006',
    irregularFlag: '警告', internationalF: false, combinedUseF: true,
    scholarshipName: '大川奨学金', scholarshipKanjiName: '越谷 葵', guarantee: '人',
    type: '1', lendingDiv: ' ', grantSupportDiv: '2',
    supportDetail: '理工農', adoptionType: '臨時', interest: '固',
    lendingAmountChangedF: true, lendingAmount: 64000, additionalAmount: '増',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/07/11',
    remarks: '除籍', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'コシガヤ アオイ',
    scholarBirthDate: '2006/01/17', adoptionTypeCode: '08', adoptionDetailCode: '0389',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260005', scholarshipNo: 'A2026-007',
    irregularFlag: '採用消', internationalF: false, combinedUseF: false,
    scholarshipName: 'AO入試奨学金', scholarshipKanjiName: '三郷 正雄', guarantee: '機',
    type: '半', lendingDiv: '一括', grantSupportDiv: '3',
    supportDetail: '理工農', adoptionType: '増額', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 250000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/03/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ミサト マサオ',
    scholarBirthDate: '2006/12/04', adoptionTypeCode: '02', adoptionDetailCode: '0199',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/01/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '1', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260006', scholarshipNo: 'S2026-008',
    irregularFlag: '死亡', internationalF: false, combinedUseF: false,
    scholarshipName: '奨学振興基金', scholarshipKanjiName: '深谷 さくら', guarantee: '機',
    type: '1', lendingDiv: ' ', grantSupportDiv: '3',
    supportDetail: '多子', adoptionType: '追加', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 45000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/01/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'フカヤ サクラ',
    scholarBirthDate: '2006/04/18', adoptionTypeCode: '06', adoptionDetailCode: '0145',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/03/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '260007', scholarshipNo: 'S2026-009',
    irregularFlag: '満期', internationalF: false, combinedUseF: false,
    scholarshipName: '総合資格奨学金', scholarshipKanjiName: '鴻巣 悠斗', guarantee: '人',
    type: '2', lendingDiv: '一括', grantSupportDiv: '1',
    supportDetail: '多子', adoptionType: '編入', interest: '固',
    lendingAmountChangedF: true, lendingAmount: 100000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2030/03', lastPaymentDate: '2026/05/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'コウノス ユウト',
    scholarBirthDate: '2006/11/28', adoptionTypeCode: '04', adoptionDetailCode: '0431',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250008', scholarshipNo: 'K2025-010',
    irregularFlag: '移行', internationalF: false, combinedUseF: true,
    scholarshipName: '工友会奨学金', scholarshipKanjiName: '行田 さくら', guarantee: ' ',
    type: ' ', lendingDiv: '一括', grantSupportDiv: '4',
    supportDetail: '多子', adoptionType: ' ', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 64000, additionalAmount: '増',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/02/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ギョウダ サクラ',
    scholarBirthDate: '2005/07/28', adoptionTypeCode: '03', adoptionDetailCode: '0364',
    entranceSpecialGrant: '250000', listCombinedNo: 'C-2025010', machineProcessDate: '2026/01/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250008', scholarshipNo: 'S2025-011',
    irregularFlag: '給付', internationalF: false, combinedUseF: true,
    scholarshipName: 'あしなが育英会', scholarshipKanjiName: '行田 さくら', guarantee: ' ',
    type: ' ', lendingDiv: '年額', grantSupportDiv: '2',
    supportDetail: '理工農', adoptionType: ' ', interest: ' ',
    lendingAmountChangedF: true, lendingAmount: 40000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/01/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ギョウダ サクラ',
    scholarBirthDate: '2005/07/28', adoptionTypeCode: '02', adoptionDetailCode: '0230',
    entranceSpecialGrant: '', listCombinedNo: 'C-2025011', machineProcessDate: '2026/04/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250009', scholarshipNo: 'S2025-012',
    irregularFlag: '転学', internationalF: false, combinedUseF: true,
    scholarshipName: '高島科学技術振興財団', scholarshipKanjiName: '鴻巣 陽菜', guarantee: ' ',
    type: '全', lendingDiv: '一括', grantSupportDiv: '2',
    supportDetail: ' ', adoptionType: '増額', interest: '見',
    lendingAmountChangedF: true, lendingAmount: 40000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/02/11',
    remarks: '除籍', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'コウノス ヒナ',
    scholarBirthDate: '2005/10/05', adoptionTypeCode: '07', adoptionDetailCode: '0317',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/04/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '1', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250010', scholarshipNo: 'S2025-013',
    irregularFlag: '辞退', internationalF: true, combinedUseF: false,
    scholarshipName: '学習奨励費', scholarshipKanjiName: '鴻巣 拓海', guarantee: '人',
    type: '半', lendingDiv: '年額', grantSupportDiv: '3',
    supportDetail: '理工農', adoptionType: '移行', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 250000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/07/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '1', scholarKanaName: 'コウノス タクミ',
    scholarBirthDate: '2005/04/16', adoptionTypeCode: '06', adoptionDetailCode: '0134',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/01/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '1', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250011', scholarshipNo: 'S2025-014',
    irregularFlag: '辞退（移行）', internationalF: false, combinedUseF: true,
    scholarshipName: '減免奨学金', scholarshipKanjiName: '北本 健太', guarantee: '機',
    type: ' ', lendingDiv: '年額', grantSupportDiv: '1',
    supportDetail: '多子', adoptionType: '予約', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 200000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/03/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'キタモト ケンタ',
    scholarBirthDate: '2005/02/03', adoptionTypeCode: '02', adoptionDetailCode: '0330',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/01/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '1', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250012', scholarshipNo: 'S2025-015',
    irregularFlag: '退学', internationalF: false, combinedUseF: true,
    scholarshipName: '小金井市奨学金', scholarshipKanjiName: '朝霞 大輔', guarantee: ' ',
    type: '1', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '多子', adoptionType: '臨時', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 300000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/06/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'アサカ ダイスケ',
    scholarBirthDate: '2005/05/04', adoptionTypeCode: '08', adoptionDetailCode: '0361',
    entranceSpecialGrant: '100000', listCombinedNo: 'C-2025015', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250012', scholarshipNo: 'S2025-016',
    irregularFlag: '除籍', internationalF: false, combinedUseF: true,
    scholarshipName: '清国奨学会', scholarshipKanjiName: '朝霞 大輔', guarantee: '人',
    type: '2', lendingDiv: ' ', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: '増額', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 45000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/01/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '1', scholarKanaName: 'アサカ ダイスケ',
    scholarBirthDate: '2005/05/04', adoptionTypeCode: '04', adoptionDetailCode: '0234',
    entranceSpecialGrant: '', listCombinedNo: 'C-2025016', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '1', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '250013', scholarshipNo: 'S2025-017',
    irregularFlag: '給付', internationalF: true, combinedUseF: true,
    scholarshipName: '新聞奨学金（毎日）', scholarshipKanjiName: '所沢 颯太', guarantee: ' ',
    type: '2', lendingDiv: '一括', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: '編入', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 122000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/06/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'トコロザワ ソウタ',
    scholarBirthDate: '2005/02/16', adoptionTypeCode: '05', adoptionDetailCode: '0143',
    entranceSpecialGrant: '250000', listCombinedNo: 'C-2025017', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '1',
  },
  {
    studentClassCd: 1, studentNo: '250013', scholarshipNo: 'S2025-018',
    irregularFlag: '給付', internationalF: true, combinedUseF: true,
    scholarshipName: '別科特別入試', scholarshipKanjiName: '所沢 颯太', guarantee: ' ',
    type: '半', lendingDiv: '年額', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: '緊応', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 30000, additionalAmount: '増',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/03/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'トコロザワ ソウタ',
    scholarBirthDate: '2005/02/16', adoptionTypeCode: '05', adoptionDetailCode: '0343',
    entranceSpecialGrant: '', listCombinedNo: 'C-2025018', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '1',
  },
  {
    studentClassCd: 1, studentNo: '250014', scholarshipNo: 'S2025-019',
    irregularFlag: '廃止', internationalF: false, combinedUseF: true,
    scholarshipName: '堀川産業奨学金', scholarshipKanjiName: '草加 京子', guarantee: ' ',
    type: '半', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '理工農', adoptionType: '編入', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 45000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2029/03', lastPaymentDate: '2026/03/11',
    remarks: '休学', oldStudentNo: '199078', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ソウカ キョウコ',
    scholarBirthDate: '2005/06/15', adoptionTypeCode: '02', adoptionDetailCode: '0483',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/05/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '1', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '240015', scholarshipNo: 'S2024-020',
    irregularFlag: '停止', internationalF: false, combinedUseF: true,
    scholarshipName: '本田弁二郎奨学金', scholarshipKanjiName: '川口 京子', guarantee: '機',
    type: ' ', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '多子', adoptionType: '臨時', interest: ' ',
    lendingAmountChangedF: true, lendingAmount: 40000, additionalAmount: '増',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/01/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'カワグチ キョウコ',
    scholarBirthDate: '2004/04/20', adoptionTypeCode: '04', adoptionDetailCode: '0115',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '1', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '240016', scholarshipNo: 'S2024-021',
    irregularFlag: '辞退', internationalF: false, combinedUseF: true,
    scholarshipName: 'SAKUコスモス', scholarshipKanjiName: '志木 悠斗', guarantee: '機',
    type: '半', lendingDiv: ' ', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: '編入', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 100000, additionalAmount: '',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/05/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'シキ ユウト',
    scholarBirthDate: '2004/03/01', adoptionTypeCode: '02', adoptionDetailCode: '0247',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '240017', scholarshipNo: 'S2024-022',
    irregularFlag: '移行', internationalF: false, combinedUseF: false,
    scholarshipName: 'エフテック奨学財団', scholarshipKanjiName: '志木 真理', guarantee: '機',
    type: '全', lendingDiv: '一括', grantSupportDiv: '3',
    supportDetail: '理工農', adoptionType: '増額', interest: '固',
    lendingAmountChangedF: true, lendingAmount: 250000, additionalAmount: '',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/03/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'シキ マリ',
    scholarBirthDate: '2004/01/23', adoptionTypeCode: '08', adoptionDetailCode: '0338',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '240018', scholarshipNo: 'S2024-023',
    irregularFlag: '採用消', internationalF: false, combinedUseF: true,
    scholarshipName: 'ツツミ奨学財団', scholarshipKanjiName: '加須 一郎', guarantee: ' ',
    type: '2', lendingDiv: '月額', grantSupportDiv: '3',
    supportDetail: '理工農', adoptionType: '移行', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 30000, additionalAmount: '',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/01/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'カゾ イチロウ',
    scholarBirthDate: '2004/06/20', adoptionTypeCode: '02', adoptionDetailCode: '0340',
    entranceSpecialGrant: '200000', listCombinedNo: '', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '240019', scholarshipNo: 'S2024-024',
    irregularFlag: '移行', internationalF: false, combinedUseF: false,
    scholarshipName: 'ナガワひまわり財団', scholarshipKanjiName: '鴻巣 恵子', guarantee: '機',
    type: '全', lendingDiv: '年額', grantSupportDiv: '1',
    supportDetail: ' ', adoptionType: ' ', interest: '固',
    lendingAmountChangedF: true, lendingAmount: 300000, additionalAmount: '',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/07/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'コウノス ケイコ',
    scholarBirthDate: '2004/01/25', adoptionTypeCode: '02', adoptionDetailCode: '0230',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '240020', scholarshipNo: 'S2024-025',
    irregularFlag: '採用消', internationalF: true, combinedUseF: false,
    scholarshipName: 'ロータリー米山奨学金', scholarshipKanjiName: '三郷 正雄', guarantee: '機',
    type: '半', lendingDiv: ' ', grantSupportDiv: '2',
    supportDetail: '理工農', adoptionType: ' ', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 200000, additionalAmount: '',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/01/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ミサト マサオ',
    scholarBirthDate: '2004/01/14', adoptionTypeCode: '04', adoptionDetailCode: '0160',
    entranceSpecialGrant: '250000', listCombinedNo: '', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '1',
  },
  {
    studentClassCd: 1, studentNo: '240021', scholarshipNo: 'S2024-026',
    irregularFlag: '転学', internationalF: true, combinedUseF: true,
    scholarshipName: 'ロータリ米山記念奨学会', scholarshipKanjiName: '上尾 太郎', guarantee: '機',
    type: '全', lendingDiv: '月額', grantSupportDiv: '3',
    supportDetail: ' ', adoptionType: '緊応', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 30000, additionalAmount: '',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/03/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'アゲオ タロウ',
    scholarBirthDate: '2004/02/05', adoptionTypeCode: '03', adoptionDetailCode: '0168',
    entranceSpecialGrant: '', listCombinedNo: 'C-2024026', machineProcessDate: '2026/03/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '240021', scholarshipNo: 'S2024-027',
    irregularFlag: '死亡', internationalF: true, combinedUseF: true,
    scholarshipName: 'ロータリ米山記念奨学金', scholarshipKanjiName: '上尾 太郎', guarantee: ' ',
    type: '半', lendingDiv: ' ', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: '緊応', interest: '見',
    lendingAmountChangedF: true, lendingAmount: 45000, additionalAmount: '',
    periodStart: '2024/04', periodEnd: '2028/03', lastPaymentDate: '2026/03/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'アゲオ タロウ',
    scholarBirthDate: '2004/02/05', adoptionTypeCode: '02', adoptionDetailCode: '0305',
    entranceSpecialGrant: '', listCombinedNo: 'C-2024027', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '230022', scholarshipNo: 'S2023-028',
    irregularFlag: '移行', internationalF: true, combinedUseF: false,
    scholarshipName: '学習奨励費（一般）', scholarshipKanjiName: '久喜 芽衣', guarantee: ' ',
    type: ' ', lendingDiv: ' ', grantSupportDiv: '2',
    supportDetail: '理工農', adoptionType: '臨時', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 200000, additionalAmount: '',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/02/11',
    remarks: '除籍', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'クキ メイ',
    scholarBirthDate: '2003/02/24', adoptionTypeCode: '01', adoptionDetailCode: '0404',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '1',
  },
  {
    studentClassCd: 1, studentNo: '230023', scholarshipNo: 'S2023-029',
    irregularFlag: '警告', internationalF: true, combinedUseF: true,
    scholarshipName: '学習奨励費（一般枠）', scholarshipKanjiName: '熊谷 芽衣', guarantee: '機',
    type: '1', lendingDiv: ' ', grantSupportDiv: '1',
    supportDetail: '多子', adoptionType: '予約', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 64000, additionalAmount: '',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/05/11',
    remarks: '休学', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'クマガヤ メイ',
    scholarBirthDate: '2003/08/12', adoptionTypeCode: '08', adoptionDetailCode: '0409',
    entranceSpecialGrant: '200000', listCombinedNo: 'C-2023029', machineProcessDate: '2026/03/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '230023', scholarshipNo: 'S2023-030',
    irregularFlag: ' ', internationalF: true, combinedUseF: true,
    scholarshipName: '学習奨励費（特別枠）', scholarshipKanjiName: '熊谷 芽衣', guarantee: ' ',
    type: ' ', lendingDiv: ' ', grantSupportDiv: '2',
    supportDetail: '多子', adoptionType: '追加', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 88000, additionalAmount: '',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/05/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '1', scholarKanaName: 'クマガヤ メイ',
    scholarBirthDate: '2003/08/12', adoptionTypeCode: '02', adoptionDetailCode: '0402',
    entranceSpecialGrant: '', listCombinedNo: 'C-2023030', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '1',
  },
  {
    studentClassCd: 1, studentNo: '230024', scholarshipNo: 'S2023-031',
    irregularFlag: '辞退', internationalF: false, combinedUseF: true,
    scholarshipName: '広沢育英会', scholarshipKanjiName: '本庄 愛', guarantee: ' ',
    type: '1', lendingDiv: ' ', grantSupportDiv: '2',
    supportDetail: '多子', adoptionType: '臨時', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 30000, additionalAmount: '増',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/04/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ホンジョウ アイ',
    scholarBirthDate: '2003/02/08', adoptionTypeCode: '04', adoptionDetailCode: '0383',
    entranceSpecialGrant: '', listCombinedNo: 'C-2023031', machineProcessDate: '2026/03/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '230024', scholarshipNo: 'S2023-032',
    irregularFlag: '保留', internationalF: false, combinedUseF: true,
    scholarshipName: '授業料減免', scholarshipKanjiName: '本庄 愛', guarantee: '機',
    type: '1', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '多子', adoptionType: '給付', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 64000, additionalAmount: '',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/05/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '1', scholarKanaName: 'ホンジョウ アイ',
    scholarBirthDate: '2003/02/08', adoptionTypeCode: '07', adoptionDetailCode: '0445',
    entranceSpecialGrant: '', listCombinedNo: 'C-2023032', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '230025', scholarshipNo: 'S2023-033',
    irregularFlag: ' ', internationalF: false, combinedUseF: true,
    scholarshipName: '秋山金生奨学金', scholarshipKanjiName: '三郷 大輔', guarantee: '機',
    type: '半', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '理工農', adoptionType: '編入', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 45000, additionalAmount: '',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/01/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ミサト ダイスケ',
    scholarBirthDate: '2003/02/28', adoptionTypeCode: '07', adoptionDetailCode: '0395',
    entranceSpecialGrant: '150000', listCombinedNo: '', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '230026', scholarshipNo: 'S2023-034',
    irregularFlag: '給付', internationalF: true, combinedUseF: true,
    scholarshipName: '常盤大宮市奨学金', scholarshipKanjiName: '和光 隆志', guarantee: ' ',
    type: '全', lendingDiv: '月額', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: '移行', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 122000, additionalAmount: '増',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/03/11',
    remarks: '除籍', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ワコウ タカシ',
    scholarBirthDate: '2003/07/09', adoptionTypeCode: '03', adoptionDetailCode: '0137',
    entranceSpecialGrant: '100000', listCombinedNo: '', machineProcessDate: '2026/05/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '230027', scholarshipNo: 'S2023-035',
    irregularFlag: '死亡', internationalF: false, combinedUseF: false,
    scholarshipName: '中村積善会', scholarshipKanjiName: '大宮 凛', guarantee: ' ',
    type: ' ', lendingDiv: ' ', grantSupportDiv: '2',
    supportDetail: ' ', adoptionType: '編入', interest: '見',
    lendingAmountChangedF: true, lendingAmount: 45000, additionalAmount: '',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/06/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '1', scholarKanaName: 'オオミヤ リン',
    scholarBirthDate: '2003/06/03', adoptionTypeCode: '04', adoptionDetailCode: '0405',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '230028', scholarshipNo: 'S2023-036',
    irregularFlag: '辞退（移行）', internationalF: false, combinedUseF: false,
    scholarshipName: '鳥取県育英資金', scholarshipKanjiName: '三郷 和子', guarantee: '人',
    type: ' ', lendingDiv: '月額', grantSupportDiv: '3',
    supportDetail: '多子', adoptionType: ' ', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 100000, additionalAmount: '',
    periodStart: '2023/04', periodEnd: '2027/03', lastPaymentDate: '2026/06/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ミサト カズコ',
    scholarBirthDate: '2003/02/26', adoptionTypeCode: '02', adoptionDetailCode: '0132',
    entranceSpecialGrant: '200000', listCombinedNo: '', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190029', scholarshipNo: 'S2019-037',
    irregularFlag: '死亡', internationalF: false, combinedUseF: true,
    scholarshipName: '福井県奨学金', scholarshipKanjiName: '行田 隆志', guarantee: '機',
    type: '2', lendingDiv: '年額', grantSupportDiv: '2',
    supportDetail: '多子', adoptionType: '給付', interest: ' ',
    lendingAmountChangedF: true, lendingAmount: 200000, additionalAmount: '',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/01/11',
    remarks: '除籍', oldStudentNo: '199330', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ギョウダ タカシ',
    scholarBirthDate: '2003/08/28', adoptionTypeCode: '01', adoptionDetailCode: '0415',
    entranceSpecialGrant: '250000', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190030', scholarshipNo: 'S2019-038',
    irregularFlag: '辞退（移行）', internationalF: false, combinedUseF: false,
    scholarshipName: '明光教育研究所奨学金', scholarshipKanjiName: '吉川 真理', guarantee: ' ',
    type: '1', lendingDiv: '一括', grantSupportDiv: '4',
    supportDetail: ' ', adoptionType: '編入', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 100000, additionalAmount: '',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/06/11',
    remarks: '休学', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ヨシカワ マリ',
    scholarBirthDate: '2003/07/06', adoptionTypeCode: '02', adoptionDetailCode: '0349',
    entranceSpecialGrant: '200000', listCombinedNo: '', machineProcessDate: '2026/05/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190031', scholarshipNo: 'S2019-039',
    irregularFlag: '採用消', internationalF: false, combinedUseF: false,
    scholarshipName: '特別奨学生', scholarshipKanjiName: '新座 颯太', guarantee: '機',
    type: ' ', lendingDiv: '一括', grantSupportDiv: '3',
    supportDetail: '多子', adoptionType: '編入', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 88000, additionalAmount: '',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/02/11',
    remarks: '休学', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ニイザ ソウタ',
    scholarBirthDate: '2003/12/06', adoptionTypeCode: '05', adoptionDetailCode: '0191',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/04/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190032', scholarshipNo: 'S2019-040',
    irregularFlag: '除籍', internationalF: true, combinedUseF: false,
    scholarshipName: '学習奨励費（一般）', scholarshipKanjiName: '大宮 さくら', guarantee: '人',
    type: '1', lendingDiv: '年額', grantSupportDiv: '3',
    supportDetail: '理工農', adoptionType: '緊応', interest: '固',
    lendingAmountChangedF: true, lendingAmount: 88000, additionalAmount: '',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/02/11',
    remarks: '除籍', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'オオミヤ サクラ',
    scholarBirthDate: '2003/04/10', adoptionTypeCode: '02', adoptionDetailCode: '0219',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/05/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '1', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190033', scholarshipNo: 'S2019-041',
    irregularFlag: '採用消', internationalF: false, combinedUseF: false,
    scholarshipName: '小金井市奨学金', scholarshipKanjiName: '行田 真理', guarantee: ' ',
    type: '半', lendingDiv: '月額', grantSupportDiv: '3',
    supportDetail: ' ', adoptionType: '緊応', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 122000, additionalAmount: '',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/01/11',
    remarks: '休学', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ギョウダ マリ',
    scholarBirthDate: '2003/03/09', adoptionTypeCode: '01', adoptionDetailCode: '0359',
    entranceSpecialGrant: '150000', listCombinedNo: '', machineProcessDate: '2026/03/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190034', scholarshipNo: 'S2019-042',
    irregularFlag: '保留', internationalF: true, combinedUseF: true,
    scholarshipName: '学習奨励費（一般枠）', scholarshipKanjiName: '三郷 愛', guarantee: '機',
    type: '半', lendingDiv: '月額', grantSupportDiv: '2',
    supportDetail: '多子', adoptionType: '増額', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 64000, additionalAmount: '増',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/01/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ミサト アイ',
    scholarBirthDate: '2003/05/25', adoptionTypeCode: '05', adoptionDetailCode: '0128',
    entranceSpecialGrant: '100000', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190035', scholarshipNo: 'S2019-043',
    irregularFlag: ' ', internationalF: false, combinedUseF: true,
    scholarshipName: '減免奨学金', scholarshipKanjiName: '大宮 颯太', guarantee: ' ',
    type: '1', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '多子', adoptionType: '予約', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 200000, additionalAmount: '',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/03/11',
    remarks: '休学', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'オオミヤ ソウタ',
    scholarBirthDate: '2003/01/23', adoptionTypeCode: '07', adoptionDetailCode: '0158',
    entranceSpecialGrant: '', listCombinedNo: 'C-2019043', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 1, studentNo: '190035', scholarshipNo: 'S2019-044',
    irregularFlag: '採用消', internationalF: true, combinedUseF: true,
    scholarshipName: '学習奨励費（特別枠）', scholarshipKanjiName: '大宮 颯太', guarantee: '人',
    type: '全', lendingDiv: '年額', grantSupportDiv: '4',
    supportDetail: '多子', adoptionType: '追加', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 40000, additionalAmount: '',
    periodStart: '2019/04', periodEnd: '2023/03', lastPaymentDate: '2026/07/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'オオミヤ ソウタ',
    scholarBirthDate: '2003/01/23', adoptionTypeCode: '03', adoptionDetailCode: '0310',
    entranceSpecialGrant: '', listCombinedNo: 'C-2019044', machineProcessDate: '2026/06/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 2, studentNo: '260036', scholarshipNo: 'S2026-045',
    irregularFlag: '採用消', internationalF: false, combinedUseF: false,
    scholarshipName: '広沢育英会', scholarshipKanjiName: '杉戸 隆志', guarantee: '機',
    type: '全', lendingDiv: '年額', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: '移行', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 30000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2028/03', lastPaymentDate: '2026/02/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'スギト タカシ',
    scholarBirthDate: '2006/05/11', adoptionTypeCode: '04', adoptionDetailCode: '0423',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 2, studentNo: '260037', scholarshipNo: 'E2026-046',
    irregularFlag: ' ', internationalF: false, combinedUseF: true,
    scholarshipName: 'ES', scholarshipKanjiName: '富士見 太郎', guarantee: '人',
    type: '半', lendingDiv: '年額', grantSupportDiv: '1',
    supportDetail: '多子', adoptionType: '緊応', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 100000, additionalAmount: '増',
    periodStart: '2026/04', periodEnd: '2028/03', lastPaymentDate: '2026/01/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '1', scholarKanaName: 'フジミ タロウ',
    scholarBirthDate: '2006/09/10', adoptionTypeCode: '03', adoptionDetailCode: '0101',
    entranceSpecialGrant: '', listCombinedNo: 'C-2026046', machineProcessDate: '2026/07/01',
    loanGuaranteeFeeMonthly: '6376', loanRepaymentMethod: '定額返還', loanFirstTypeMaxRestrictDiv: '0',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 2, studentNo: '260037', scholarshipNo: 'S2026-047',
    irregularFlag: '移行', internationalF: false, combinedUseF: true,
    scholarshipName: '入試奨学金', scholarshipKanjiName: '富士見 太郎', guarantee: '機',
    type: '1', lendingDiv: '月額', grantSupportDiv: '1',
    supportDetail: '理工農', adoptionType: ' ', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 64000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2028/03', lastPaymentDate: '2026/06/11',
    remarks: '除籍', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'フジミ タロウ',
    scholarBirthDate: '2006/09/10', adoptionTypeCode: '05', adoptionDetailCode: '0267',
    entranceSpecialGrant: '', listCombinedNo: 'C-2026047', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 2, studentNo: '250038', scholarshipNo: 'E2025-048',
    irregularFlag: '停止', internationalF: false, combinedUseF: false,
    scholarshipName: 'ES', scholarshipKanjiName: '上尾 浩二', guarantee: ' ',
    type: '2', lendingDiv: '一括', grantSupportDiv: '2',
    supportDetail: ' ', adoptionType: '予約', interest: '固',
    lendingAmountChangedF: false, lendingAmount: 54000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2027/03', lastPaymentDate: '2026/02/11',
    remarks: '単位', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '1', earthquakeQuotaF: '1', scholarKanaName: 'アゲオ コウジ',
    scholarBirthDate: '2005/02/02', adoptionTypeCode: '07', adoptionDetailCode: '0227',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/02/01',
    loanGuaranteeFeeMonthly: '8524', loanRepaymentMethod: '所得連動返還', loanFirstTypeMaxRestrictDiv: '0',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 2, studentNo: '250039', scholarshipNo: 'S2025-049',
    irregularFlag: '満期', internationalF: true, combinedUseF: true,
    scholarshipName: '総合資格奨学金', scholarshipKanjiName: '杉戸 恵子', guarantee: '機',
    type: '全', lendingDiv: ' ', grantSupportDiv: '4',
    supportDetail: ' ', adoptionType: ' ', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 122000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2027/03', lastPaymentDate: '2026/02/11',
    remarks: '休学', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'スギト ケイコ',
    scholarBirthDate: '2005/11/23', adoptionTypeCode: '03', adoptionDetailCode: '0228',
    entranceSpecialGrant: '', listCombinedNo: 'C-2025049', machineProcessDate: '2026/04/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '1',
  },
  {
    studentClassCd: 2, studentNo: '250039', scholarshipNo: 'S2025-050',
    irregularFlag: '退学', internationalF: true, combinedUseF: true,
    scholarshipName: '学習奨励費（一般）', scholarshipKanjiName: '杉戸 恵子', guarantee: ' ',
    type: ' ', lendingDiv: ' ', grantSupportDiv: '1',
    supportDetail: '多子', adoptionType: '移行', interest: ' ',
    lendingAmountChangedF: false, lendingAmount: 30000, additionalAmount: '増',
    periodStart: '2025/04', periodEnd: '2027/03', lastPaymentDate: '2026/06/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'スギト ケイコ',
    scholarBirthDate: '2005/11/23', adoptionTypeCode: '01', adoptionDetailCode: '0317',
    entranceSpecialGrant: '', listCombinedNo: 'C-2025050', machineProcessDate: '2026/04/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 3, studentNo: '260040', scholarshipNo: 'S2026-051',
    irregularFlag: '辞退（移行）', internationalF: false, combinedUseF: false,
    scholarshipName: 'あしなが育英会', scholarshipKanjiName: '草加 恵子', guarantee: '機',
    type: '全', lendingDiv: '月額', grantSupportDiv: '3',
    supportDetail: '理工農', adoptionType: ' ', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 54000, additionalAmount: '',
    periodStart: '2026/04', periodEnd: '2028/03', lastPaymentDate: '2026/07/11',
    remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ソウカ ケイコ',
    scholarBirthDate: '2006/06/12', adoptionTypeCode: '07', adoptionDetailCode: '0171',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/04/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 3, studentNo: '250041', scholarshipNo: 'S2025-052',
    irregularFlag: '休止', internationalF: false, combinedUseF: false,
    scholarshipName: '秋山金生奨学金', scholarshipKanjiName: '熊谷 颯太', guarantee: '人',
    type: ' ', lendingDiv: '月額', grantSupportDiv: '1',
    supportDetail: '多子', adoptionType: '増額', interest: '見',
    lendingAmountChangedF: true, lendingAmount: 88000, additionalAmount: '',
    periodStart: '2025/04', periodEnd: '2027/03', lastPaymentDate: '2026/04/11',
    remarks: '単位', oldStudentNo: '199451', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'クマガヤ ソウタ',
    scholarBirthDate: '2005/05/17', adoptionTypeCode: '08', adoptionDetailCode: '0197',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/04/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
  {
    studentClassCd: 3, studentNo: '240042', scholarshipNo: 'S2024-053',
    irregularFlag: '給付', internationalF: false, combinedUseF: true,
    scholarshipName: '入試奨学金', scholarshipKanjiName: '吉川 京子', guarantee: '人',
    type: '全', lendingDiv: ' ', grantSupportDiv: '4',
    supportDetail: '理工農', adoptionType: '編入', interest: '見',
    lendingAmountChangedF: false, lendingAmount: 40000, additionalAmount: '増',
    periodStart: '2024/04', periodEnd: '2026/03', lastPaymentDate: '2026/06/11',
    remarks: '卒研', oldStudentNo: '', oldStudentDisplayNo: '',
    incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: 'ヨシカワ キョウコ',
    scholarBirthDate: '2004/05/09', adoptionTypeCode: '06', adoptionDetailCode: '0342',
    entranceSpecialGrant: '', listCombinedNo: '', machineProcessDate: '2026/05/01',
    loanGuaranteeFeeMonthly: '', loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
    loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
    grantFosterCareF: '1', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  },
];


// ============================================================================
// HELPERS
// ============================================================================

const blankRow = () => ({
  studentClassCd: 1, studentNo: '', scholarshipNo: '',
  irregularFlag: ' ', internationalF: false, combinedUseF: false,
  scholarshipName: ' ', scholarshipKanjiName: '', guarantee: ' ', type: ' ',
  lendingDiv: '月額', grantSupportDiv: '', supportDetail: ' ',
  adoptionType: ' ', interest: ' ', lendingAmountChangedF: false,
  lendingAmount: '', additionalAmount: '', periodStart: '', periodEnd: '',
  lastPaymentDate: '', remarks: ' ', oldStudentNo: '', oldStudentDisplayNo: '',
  incomeLinkedF: '', earthquakeQuotaF: '', scholarKanaName: '', scholarBirthDate: '',
  adoptionTypeCode: '', adoptionDetailCode: '', entranceSpecialGrant: '',
  listCombinedNo: '', machineProcessDate: '', loanGuaranteeFeeMonthly: '',
  loanRepaymentMethod: '', loanFirstTypeMaxRestrictDiv: '',
  loanExemptionCandidate: '', loanRegionalQuotaF: '', loanRegionalQuotaRegNo: '',
  grantFosterCareF: '', oldGrantTuitionExemptF: '', otherNationalFundDiv: '',
  _isNew: true,
});

// 3-part primary key: 学生分類CD + 学籍番号 + 奨学金№
const rowKey = (r) => `${r.studentClassCd}|${r.studentNo}|${r.scholarshipNo}`;

const findStudent = (classCd, studentNo) =>
  STUDENTS.find((s) => s.studentClassCd === Number(classCd) && s.studentNo === studentNo) || null;

// MANDATORY filter #11 — resolve the department version whose validity window
// contains the student's enrolment date. A 2019 enrollee keeps the 2019 name.
const resolveDepartment = (student) => {
  if (!student) return null;
  const exact = MST_DEPARTMENT.find(
    (d) => d.cd === student.departmentCd &&
      student.enrollmentDate >= d.startDate &&
      student.enrollmentDate <= d.endDate
  );
  return exact || MST_DEPARTMENT.find((d) => d.cd === student.departmentCd) || null;
};

const fullName = (s) => (s ? `${s.lastName} ${s.firstName}` : '');

// Byte length in Shift-JIS terms: non-ASCII counts as 2 bytes (Carat TADD*_EDT).
const byteLen = (str) => {
  let n = 0;
  for (const ch of String(str || '')) n += ch.charCodeAt(0) > 0x7f ? 2 : 1;
  return n;
};

// TADD1_EDT / TADD2_EDT / TADD3_EDT — pack the five address parts into three
// printable lines, breaking whenever the running total passes 30 bytes.
const packAddressLines = (addr) => {
  if (!addr) return ['', '', ''];
  const parts = [addr.prefecture, addr.city, addr.town, addr.block, addr.building]
    .map((p) => String(p || '').trim())
    .filter((p) => p !== '');
  const lines = ['', '', ''];
  let idx = 0;
  let running = 0;
  for (const part of parts) {
    const len = byteLen(part);
    // Start a new line when this part would push the running total past 30
    // bytes. A single part longer than 30 bytes cannot be split, so it takes a
    // line of its own and the next part starts after it.
    if (running + len > 30 && lines[idx] !== '' && idx < 2) {
      idx += 1;
      running = 0;
    }
    lines[idx] = lines[idx] ? `${lines[idx]}${part}` : part;
    running += len;
    if (running > 30 && idx < 2) {
      idx += 1;
      running = 0;
    }
  }
  return lines;
};

// ============================================================================
// EXCEL SPEC — R01–R49 exactly as sheet「03. レポート設計・Excel出力」
// ============================================================================
const EXCEL_COLUMNS = [
  { no: 'R01', header: '行数', get: (c) => c.index },
  { no: 'R02', header: '異動FLG', get: (c) => c.r.irregularFlag?.trim() || '' },
  { no: 'R03', header: '留学生F', get: (c) => (c.r.internationalF ? '1' : '') },
  { no: 'R04', header: '併用FLG', get: (c) => (c.r.combinedUseF ? '*' : '') },
  { no: 'R05', header: '学籍No', get: (c) => c.student?.displayNo || '' },
  { no: 'R06', header: '氏名（NITAS）', get: (c) => fullName(c.student) },
  { no: 'R07', header: '氏名(奨学金)', get: (c) => c.r.scholarshipKanjiName || '' },
  { no: 'R08', header: '学年', get: (c) => c.student?.grade ?? '' },
  { no: 'R09', header: '学籍', get: (c) => c.student?.enrollmentStatus || '' },
  { no: 'R10', header: '学科名', get: (c) => c.dept?.name || '' },
  { no: 'R11', header: '奨学金名', get: (c) => c.r.scholarshipName?.trim() || '' },
  { no: 'R12', header: '保証', get: (c) => c.r.guarantee?.trim() || '' },
  { no: 'R13', header: '種別', get: (c) => c.r.type?.trim() || '' },
  { no: 'R14', header: '貸与区分', get: (c) => c.r.lendingDiv?.trim() || '' },
  { no: 'R15', header: '給付支援区分', get: (c) => c.r.grantSupportDiv || '' },
  { no: 'R16', header: '支援区分内訳', get: (c) => c.r.supportDetail?.trim() || '' },
  { no: 'R17', header: '奨学金№', get: (c) => c.r.scholarshipNo || '' },
  { no: 'R18', header: '採用種別', get: (c) => c.r.adoptionType?.trim() || '' },
  { no: 'R19', header: '金利', get: (c) => c.r.interest?.trim() || '' },
  { no: 'R20', header: '貸与額変更F', get: (c) => (c.r.lendingAmountChangedF ? '1' : '0') },
  { no: 'R21', header: '貸与額', get: (c) => c.r.lendingAmount ?? '' },
  { no: 'R22', header: '増額', get: (c) => c.r.additionalAmount || '' },
  { no: 'R23', header: '期間開始年月', get: (c) => c.r.periodStart || '' },       // yyyy/mm
  { no: 'R24', header: '期間終了年月', get: (c) => c.r.periodEnd || '' },         // yyyy/mm
  { no: 'R25', header: '最終交付日', get: (c) => c.r.lastPaymentDate || '' },   // yyyy/mm/dd
  { no: 'R26', header: '備考', get: (c) => c.r.remarks?.trim() || '' },
  { no: 'R27', header: '研究室名', get: (c) => c.student?.labName || '' },
  { no: 'R28', header: '旧学籍番号', get: (c) => c.r.oldStudentNo || '' },
  { no: 'R29', header: '旧学籍No', get: (c) => c.r.oldStudentDisplayNo || '' },
  { no: 'R30', header: '所得連動対象者', get: (c) => c.r.incomeLinkedF || '' },
  { no: 'R31', header: '震災復興枠対象者', get: (c) => c.r.earthquakeQuotaF || '' },
  { no: 'R32', header: '奨学生カナ氏名', get: (c) => c.r.scholarKanaName || '' },
  { no: 'R33', header: '奨学生生年月日', get: (c) => c.r.scholarBirthDate || '' },
  { no: 'R34', header: '採用種別コード', get: (c) => c.r.adoptionTypeCode || '' },
  { no: 'R35', header: '採用詳細コード', get: (c) => c.r.adoptionDetailCode || '' },
  { no: 'R36', header: '入学時特別増額・一時金額給付奨学金', get: (c) => c.r.entranceSpecialGrant || '' },
  { no: 'R37', header: 'リスト形式併用番号', get: (c) => c.r.listCombinedNo || '' },
  { no: 'R38', header: '機械処理年月日', get: (c) => c.r.machineProcessDate || '' },
  { no: 'R39', header: '【貸与】保証料月額', get: (c) => c.r.loanGuaranteeFeeMonthly || '' },
  { no: 'R40', header: '【貸与】返還方式', get: (c) => c.r.loanRepaymentMethod || '' },
  { no: 'R41', header: '【貸与】第一種奨学金最高月額利用不可区分', get: (c) => c.r.loanFirstTypeMaxRestrictDiv || '' },
  { no: 'R42', header: '【貸与】返還免除内定者', get: (c) => c.r.loanExemptionCandidate || '' },
  { no: 'R43', header: '【貸与】地方創生枠対象者', get: (c) => c.r.loanRegionalQuotaF || '' },
  { no: 'R44', header: '【貸与】地方創生枠機構登録番号', get: (c) => c.r.loanRegionalQuotaRegNo || '' },
  { no: 'R45', header: '【給付】社会的養護', get: (c) => c.r.grantFosterCareF || '' },
  { no: 'R46', header: '【旧給付】授業料免除対象者', get: (c) => c.r.oldGrantTuitionExemptF || '' },
  { no: 'R47', header: '他国費受給区分', get: (c) => c.r.otherNationalFundDiv || '' },
  // R48/R49 are marked 非表示項目 in the design sheet: they exist only so
  // Cognos can sort by them (①昇順 / ②昇順) and are NOT shown to the user.
  // The same information is already visible as R05 学籍No (class + number).
  { no: 'R48', header: '学生分類CD', hidden: true, get: (c) => c.r.studentClassCd },
  { no: 'R49', header: '学籍番号', hidden: true, get: (c) => c.r.studentNo },
];

// Each label type carries its report name, the fields it prints
// (別紙_Carat簡易設計書 rows 33–35) and a worked sample, so the operator can see
// what the sheet will contain before sending it to the printer.
const STICKER_MODES = {
  guarantor: {
    en: 'Guarantor Tack Seal', jp: '正保証人タックシール',
    report: 'R_正保証人住所タックシール_B4',
    fields: [['Postal Code', '郵便番号'], ['Address line 1', '住所1'],
      ['Address line 2', '住所2'], ['Address line 3', '住所3'],
      ['GUARANTOR name', '正保証人氏名'], ['Student No', '学籍No']],
    useEn: 'Posting letters to the parent / guarantor', useJp: '保護者・正保証人への郵送用',
    sample: { postalCode: '345-8501', line1: '埼玉県南埼玉郡宮代町', line2: '学園台4-1', line3: '',
      name: '日本 茂 様', foot: '機械　2年　1260001' },
  },
  'student-address': {
    en: 'Student Address Tack Seal', jp: '学生現住所タックシール',
    report: 'R_学生現住所タックシール_B4',
    fields: [['Postal Code', '郵便番号'], ['Address line 1', '住所1'],
      ['Address line 2', '住所2'], ['Address line 3', '住所3'],
      ['STUDENT name', '学生氏名'], ['Student No', '学籍No']],
    useEn: 'Posting letters to the student’s own address', useJp: '学生本人の現住所への郵送用',
    sample: { postalCode: '100-0001', line1: '東京都世田谷区桜新町', line2: '1-2-3',
      line3: 'メゾン桜101号室', name: '宮代 さくら 様', foot: '電電　2年　1260002' },
  },
  'student-name': {
    en: 'Student Name Tack Seal', jp: '学生氏名タックシール',
    report: 'R_学生氏名タックシール_B4',
    fields: [['STUDENT name', '学生氏名'], ['Student No', '学籍No']],
    useEn: 'Name-only labels for files and folders', useJp: '書類・ファイル用の氏名ラベル',
    sample: { name: '宮代 さくら 様', foot: '電電　2年　1260002' },
  },
  joint: {
    en: 'Joint Name Seal', jp: '連名シール',
    report: 'R_連名タックシール_B4',
    fields: [['Postal Code', '郵便番号'], ['Address line 1', '住所1'],
      ['Address line 2', '住所2'], ['Address line 3', '住所3'],
      ['BOTH names', '学生氏名／正保証人氏名'], ['Student No', '学籍No']],
    useEn: 'Newsletters addressed to student and guardian together', useJp: '学生と保護者の連名宛',
    sample: { postalCode: '345-8501', line1: '埼玉県南埼玉郡宮代町', line2: '学園台4-1', line3: '',
      name: '日本 太郎 様 ／ 日本 茂 様', foot: '機械　2年　1260001' },
  },
};

// ============================================================================
// BILINGUAL LABEL
// Every user-facing string is rendered as: English (large, orange) followed by
// the Japanese original (smaller, light blue) in brackets. Mock data itself is
// left untouched — only labels, titles, options and messages use this.
// ============================================================================
const EN_COLOR = '#d46b08'; // orange
const JP_COLOR = '#4a9fd8'; // light blue

/** English (Japanese) label. `block` stacks the two lines instead of inlining. */
function L({ en, jp, size = 14, block = false }) {
  return (
    <span style={block ? { display: 'inline-block', lineHeight: 1.35 } : undefined}>
      <span style={{ color: EN_COLOR, fontSize: size, fontWeight: 600 }}>{en}</span>
      {jp && (
        <>
          {block ? <br /> : ' '}
          <span style={{ color: JP_COLOR, fontSize: Math.max(10, size - 3), fontWeight: 400 }}>
            ({jp})
          </span>
        </>
      )}
    </span>
  );
}

/** Plain-string variant for places that cannot take a React node (e.g. Select label text). */
const ls = (en, jp) => `${en} (${jp})`;

/**
 * Button caption: "B01 English (日本語)". On a filled (primary) button the
 * orange/blue pair loses contrast, so white is used there instead.
 */
function BtnLabel({ code, en, jp, onPrimary = false }) {
  return (
    <span>
      <span style={{ color: onPrimary ? '#fff' : '#8c8c8c', fontSize: 12, marginRight: 4 }}>{code}</span>
      <span style={{ color: onPrimary ? '#fff' : EN_COLOR, fontSize: 13, fontWeight: 600 }}>{en}</span>
      <span style={{ color: onPrimary ? 'rgba(255,255,255,.85)' : JP_COLOR, fontSize: 11, marginLeft: 4 }}>({jp})</span>
    </span>
  );
}

// ============================================================================
// COMPONENT
// ============================================================================
export default function Scholarships() {
  const { t } = useLanguage();

  // --------------------------------------------------------------------------
  // ROUTING — each of B01–B06 lands on its own URL, mirroring the design
  // document's drill-throughs D01–D06:
  //   /scholarships/search          prompt + result count      (B01 検索)
  //   /scholarships/labels/:mode    tack seals                 (B02–B05)
  //   /scholarships/update          jsGrid list/update         (B06)
  // The 12 prompt values ride in the query string, so every screen re-runs the
  // same search from the URL alone — deep links and browser Back both work.
  // --------------------------------------------------------------------------
  const navigate = useNavigate();
  const location = useLocation();
  const { mode: routeMode } = useParams();
  const qs = useMemo(() => new URLSearchParams(location.search), [location.search]);

  const screen = location.pathname.includes('/labels/') ? 'sticker'
    : location.pathname.endsWith('/update') ? 'grid'
    : 'search';
  const stickerMode = routeMode || null;

  // Master data lives in state so the edit grid can write back to it.
  const [records, setRecords] = useState(() => SCHOLARSHIP_RECORDS.map((r) => ({ ...r })));

  const [gridRows, setGridRows] = useState([]);
  // jsGrid row-edit state: which row is open for editing, and its working copy.
  const [editingKey, setEditingKey] = useState(null);
  const [draft, setDraft] = useState(null);
  const printRef = useRef(null);

  // ---- P01–P12 prompt state, seeded from the URL ----
  // (all optional; only P07 在籍区分 carries デフォルト：1)
  const q = (key, fallback = '') => qs.get(key) ?? fallback;
  const qList = (key) => (qs.get(key) ? qs.get(key).split(',').filter(Boolean) : []);

  const [pStudentClass, setPStudentClass] = useState(() => q('cls'));           // P01
  const [pDept, setPDept] = useState(() => q('dept'));                          // P02
  const [pGrades, setPGrades] = useState(() => qList('grades'));                // P03
  const [pStudentNo, setPStudentNo] = useState(() => q('sid'));                 // P04
  const [pScholarName, setPScholarName] = useState(() => q('name'));            // P05
  const [pGrantSupportDiv, setPGrantSupportDiv] = useState(() => q('gsd'));     // P06
  const [pEnrollment, setPEnrollment] = useState(() => q('enroll', '1'));       // P07 default = 1
  const [pRemarks, setPRemarks] = useState(() => q('remarks'));                 // P08
  const [pType, setPType] = useState(() => q('type'));                          // P09
  const [pPeriod, setPPeriod] = useState(() => q('period'));                    // P10
  const [pIntlFlag, setPIntlFlag] = useState(() => q('intl'));                  // P11
  // P12 — ticked means EXCLUDED (※選択した条件を除外する). The sheet states no
  // initial state for these boxes, so they start UNTICKED: nothing excluded.
  // (The live-screen screenshot shows them all ticked, but that is not written
  //  spec — see Doc/Note.txt "SOURCES".)
  const [pExcludeIrregular, setPExcludeIrregular] = useState(() => qList('excl'));
  // A search has been run whenever the URL carries criteria (?searched=1).
  const [searched, setSearched] = useState(() => qs.get('searched') === '1');

  // Serialise the current prompt values into a query string.
  const buildQuery = () => {
    const p = new URLSearchParams();
    if (pStudentClass) p.set('cls', pStudentClass);
    if (pDept) p.set('dept', pDept);
    if (pGrades.length) p.set('grades', pGrades.join(','));
    if (pStudentNo) p.set('sid', pStudentNo);
    if (pScholarName) p.set('name', pScholarName);
    if (pGrantSupportDiv) p.set('gsd', pGrantSupportDiv);
    if (pEnrollment !== '1') p.set('enroll', pEnrollment);
    if (pRemarks) p.set('remarks', pRemarks);
    if (pType) p.set('type', pType);
    if (pPeriod) p.set('period', pPeriod);
    if (pIntlFlag) p.set('intl', pIntlFlag);
    if (pExcludeIrregular.length) p.set('excl', pExcludeIrregular.join(','));
    p.set('searched', '1');
    return p.toString();
  };

  // P02 cascade — department options depend on P01 and honour 最新フラグ=1
  const deptOptions = useMemo(() => {
    const cls = MST_STUDENT_CLASS.find((c) => c.value === pStudentClass);
    return MST_DEPARTMENT.filter((d) => {
      if (d.latestFlag !== 1) return false;                       // filter F01
      if (!cls || !cls.range) return true;
      return d.classCd >= cls.range[0] && d.classCd <= cls.range[1];
    });
  }, [pStudentClass]);

  // P05 dropdown = the 38 real names plus the group entries
  const scholarNameOptions = useMemo(
    () => [
      ...Object.keys(SCHOLARSHIP_GROUPS).map((g) => ({
        value: g,
        label: `${GROUP_EN[g] || g} (${g})  [GROUP / グループ]`,
      })),
      {
        value: GROUP_EXCLUDE_KEY,
        label: `All others (${GROUP_EXCLUDE_KEY})  [GROUP / グループ]`,
      },
      // Scholarship names are proper nouns — shown exactly as stored.
      ...MST_SCHOLARSHIP_NAME.filter((n) => n.trim() !== '').map((n) => ({ value: n, label: n })),
    ],
    []
  );

  // ==========================================================================
  // THE 11 FILTERS  (sheet 03, filters 1–11)
  // ==========================================================================
  const runSearch = () => {
    const cls = MST_STUDENT_CLASS.find((c) => c.value === pStudentClass);

    // P04 — comma-separated, partial match
    const idTokens = pStudentNo.split(',').map((s) => s.trim()).filter(Boolean);

    // P05 — resolve group expansion into a concrete name list
    let nameIncludes = null;
    let nameExcludes = null;
    if (pScholarName === GROUP_EXCLUDE_KEY) nameExcludes = GROUP_EXCLUDE_MEMBERS;
    else if (SCHOLARSHIP_GROUPS[pScholarName]) nameIncludes = SCHOLARSHIP_GROUPS[pScholarName];
    else if (pScholarName) nameIncludes = [pScholarName];

    const out = records.filter((r) => {
      const student = findStudent(r.studentClassCd, r.studentNo);
      const dept = resolveDepartment(student);

      // #9 MANDATORY — 奨学金№ IS NOT NULL
      if (!r.scholarshipNo || !String(r.scholarshipNo).trim()) return false;

      // #11 MANDATORY — enrolment date must fall inside the department window
      if (!student || !dept) return false;
      if (!(student.enrollmentDate >= dept.startDate && student.enrollmentDate <= dept.endDate)) return false;

      // #1 学籍番号 contains (comma-separated, partial)
      if (idTokens.length > 0) {
        const hit = idTokens.some((tok) => (student.displayNo || '').includes(tok) || r.studentNo.includes(tok));
        if (!hit) return false;
      }

      // #2 学科CD
      if (pDept && student.departmentCd !== pDept) return false;

      // #3 学年
      if (pGrades.length > 0 && !pGrades.includes(String(student.grade))) return false;

      // #4 奨学金名 (with group expansion)
      const recName = (r.scholarshipName || '').trim();
      if (nameIncludes && !nameIncludes.includes(recName)) return false;
      if (nameExcludes && nameExcludes.includes(recName)) return false;

      // #5 留学生F — 1 => flag set, 0 => flag NULL/false
      if (pIntlFlag === '1' && !r.internationalF) return false;
      if (pIntlFlag === '0' && r.internationalF) return false;

      // #6 学生分類CD — undergrad 1..1, graduate 2..3
      if (cls && cls.range) {
        if (r.studentClassCd < cls.range[0] || r.studentClassCd > cls.range[1]) return false;
      }

      // #7 種別 — fuzzy; NULL is treated as a blank space before comparing
      if (pType) {
        const typeVal = (r.type ?? ' ').trim() || ' ';
        if (!typeVal.includes(pType)) return false;
      }

      // #8 異動FLG — ticked values are EXCLUDED (※選択した条件を除外する)
      if (pExcludeIrregular.length > 0) {
        const flag = (r.irregularFlag || '').trim();
        if (flag && pExcludeIrregular.includes(flag)) return false;
      }

      // #10 学籍区分 — 1 = enrolled only, 0 = not enrolled
      if (pEnrollment === '1' && student.enrollmentStatus !== '在学') return false;
      if (pEnrollment === '0' && student.enrollmentStatus === '在学') return false;

      // P06 給付支援区分 — multiple, comma separated
      if (pGrantSupportDiv) {
        const divs = pGrantSupportDiv.split(',').map((s) => s.trim()).filter(Boolean);
        if (divs.length && !divs.includes(String(r.grantSupportDiv || ''))) return false;
      }

      // P08 備考 — fuzzy
      if (pRemarks && !(r.remarks || '').includes(pRemarks)) return false;

      // P10 期間 — input must sit inside [期間開始年月, 期間終了年月]
      if (pPeriod) {
        const v = pPeriod.trim();
        if (!(r.periodStart && r.periodEnd && v >= r.periodStart && v <= r.periodEnd)) return false;
      }

      return true;
    });

    // Sort: 学生分類CD -> 学籍番号 -> 奨学金№
    out.sort((a, b) =>
      a.studentClassCd - b.studentClassCd ||
      a.studentNo.localeCompare(b.studentNo) ||
      String(a.scholarshipNo).localeCompare(String(b.scholarshipNo))
    );
    return out;
  };

  // The result set is derived, not stored: every screen recomputes it from the
  // prompt values, which themselves come from the URL. That is what makes the
  // label and update URLs work as standalone deep links.
  const results = useMemo(
    () => (searched ? runSearch() : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searched, records, pStudentClass, pDept, pGrades, pStudentNo, pScholarName,
      pGrantSupportDiv, pEnrollment, pRemarks, pType, pPeriod, pIntlFlag, pExcludeIrregular]
  );

  // B01 検索 — stays on /scholarships/search, but writes the criteria into the
  // URL so the result count is bookmarkable and Back returns to it.
  const handleSearch = () => {
    const found = runSearch();
    setSearched(true);
    navigate(`/scholarships/search?${buildQuery()}`);
    message.success(`Search complete (検索完了) — ${found.length} records (件)`);
  };

  const handleClear = () => {
    setPStudentClass(''); setPDept(''); setPGrades([]); setPStudentNo('');
    setPScholarName(''); setPGrantSupportDiv(''); setPEnrollment('1');
    setPRemarks(''); setPType(''); setPPeriod(''); setPIntlFlag('');
    setPExcludeIrregular([]); // no default state is specified for P12
    setSearched(false);
    navigate('/scholarships/search');
  };

  // Back to the prompt screen, keeping the criteria that got us here.
  const backToSearch = () => navigate(`/scholarships/search?${buildQuery()}`);


  // Decorate a record with its joined student/department for output rendering
  const decorate = (r, i) => {
    const student = findStudent(r.studentClassCd, r.studentNo);
    return { r, student, dept: resolveDepartment(student), index: i + 1 };
  };


  // ==========================================================================
  // B01 — EXCEL EXPORT
  // The design sheet lists 49 items (R01–R49), but R48 学生分類CD and
  // R49 学籍番号 are tagged 非表示項目 — they exist only as Cognos sort keys
  // (①昇順 / ②昇順). So the file carries 49 columns with those two HIDDEN,
  // leaving 47 visible to the user.
  // Re-runs the search against the source data, not the on-screen edits.
  // ==========================================================================
  // B01 downloads a file rather than opening a screen, so the "what you will
  // get" summary is shown in the confirmation dialog instead of a page.
  const handleExcel = () => {
    const visible = EXCEL_COLUMNS.filter((c) => !c.hidden).length;
    confirmPrint({
      t,
      detail:
        `Export ${results.length} records (件) to Excel?\n` +
        `Columns: ${visible} visible (${EXCEL_COLUMNS.length} written, 2 hidden sort keys)\n` +
        `Includes both name columns, all scholarship fields, laboratory, JASSO / loan / grant blocks.\n` +
        `Re-queries the data, so unsaved edits are not exported.`,
      onOk: doExcel,
    });
  };

  const doExcel = () => {
    try {
      const rows = runSearch(); // re-query, not the on-screen edits
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '/');
      const meta = [
        ['【学生支援課】奨学金（検索・一覧）'],
        [`作成日：${today}`],
        [`検索結果件数：${rows.length}`],
        [],
      ];
      const header = EXCEL_COLUMNS.map((c) => c.header);
      const body = rows.map((r, i) => {
        const ctx = decorate(r, i);
        return EXCEL_COLUMNS.map((c) => c.get(ctx));
      });

      const ws = XLSX.utils.aoa_to_sheet([...meta, header, ...body]);

      // 非表示項目: hide R48/R49 rather than dropping them, so the sort keys
      // stay in the file exactly as the design document defines them.
      ws['!cols'] = EXCEL_COLUMNS.map((c) => (c.hidden ? { hidden: true } : { wch: 14 }));

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, '奨学金データ');
      const stamp = today.replace(/\//g, '');
      XLSX.writeFile(wb, `奨学生-${stamp}.xlsx`);
      const visible = EXCEL_COLUMNS.filter((c) => !c.hidden).length;
      message.success(`Excel export complete (Excel出力完了) — ${rows.length} records (件) / ${visible} columns (列)`);
    } catch (e) {
      console.error(e);
      message.error('Excel generation failed. (Excel出力に失敗しました)');
    }
  };

  // ==========================================================================
  // B02–B05 — TACK SEALS
  // Two silent drops per the Carat label SQL:
  //   prefectureCd 98  -> unmailable, excluded from every sheet
  //   no guarantor row -> INNER JOIN 正保証人MST removes them from B02
  // ==========================================================================
  const buildLabels = (mode) => {
    const rows = runSearch();
    const seen = new Set();
    const labels = [];
    for (const r of rows) {
      const student = findStudent(r.studentClassCd, r.studentNo);
      if (!student) continue;
      if (student.address?.prefectureCd === '98') continue;             // rule A
      if (mode === 'guarantor' && !student.guarantor) continue;         // rule B

      const key = `${student.studentClassCd}|${student.studentNo}`;
      if (seen.has(key)) continue; // one sticker per student, not per award
      seen.add(key);

      const dept = resolveDepartment(student);
      const src = mode === 'guarantor' ? student.guarantor.address : student.address;
      const [l1, l2, l3] = packAddressLines(src);
      labels.push({
        postalCode: src.postalCode || '',
        line1: l1, line2: l2, line3: l3,
        studentName: `${student.lastName} ${student.firstName} 様`,
        guarantorName: student.guarantor
          ? `${student.guarantor.lastName} ${student.guarantor.firstName} 様` : '',
        jointName: student.guarantor
          ? `${student.lastName} ${student.firstName} 様 ／ ${student.guarantor.lastName} ${student.guarantor.firstName} 様`
          : `${student.lastName} ${student.firstName} 様`,
        displayNo: student.displayNo,
        deptAbbr: dept?.abbr || '',
        grade: student.grade,
      });
    }
    // DT7 印刷順 — display student number ascending
    labels.sort((a, b) => a.displayNo.localeCompare(b.displayNo));
    return labels;
  };

  const stickerData = useMemo(
    () => (screen === 'sticker' && stickerMode ? buildLabels(stickerMode) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [screen, stickerMode, records, results]
  );

  // B02–B05 — each label type gets its own URL, e.g.
  //   /scholarships/labels/guarantor?cls=1&enroll=1&searched=1
  const openSticker = (mode) => navigate(`/scholarships/labels/${mode}?${buildQuery()}`);

  const handlePrint = () => confirmPrint({ t, detail: 'Print the tack seals? (タックシールを印刷します。)', onOk: doPrint });

  const doPrint = () => {
    const win = window.open('', '_blank');
    win.document.write(`<html><head><title>${STICKER_MODES[stickerMode]?.report}</title>
      <style>
        body{margin:0;font-family:Meiryo,'MS PGothic',sans-serif;background:#fff;color:#000}
        .page{display:grid;grid-template-columns:1fr 1fr;gap:4mm;padding:10mm}
        .label{border:1px dashed #999;padding:6mm 5mm;min-height:35mm;font-size:10pt;box-sizing:border-box}
        .pc{font-size:9pt;margin-bottom:2px}
        .ad{font-size:10pt;line-height:1.5}
        .nm{font-size:12pt;font-weight:700;margin-top:4px}
        .id{font-size:8pt;color:#555;margin-top:4px}
        @media print{@page{size:B4;margin:10mm}}
      </style></head><body><div class="page">${printRef.current.innerHTML}</div></body></html>`);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const renderLabel = (lb, mode, i) => {
    if (mode === 'student-name') {
      return (
        <div className="label" key={i} style={{ textAlign: 'center' }}>
          <div className="nm" style={{ paddingTop: 12 }}>{lb.studentName}</div>
          <div className="id">{lb.deptAbbr}　{lb.grade}年　{lb.displayNo}</div>
        </div>
      );
    }
    const name = mode === 'guarantor' ? lb.guarantorName
      : mode === 'joint' ? lb.jointName : lb.studentName;
    return (
      <div className="label" key={i}>
        <div className="pc">〒{lb.postalCode}</div>
        <div className="ad">{lb.line1}</div>
        {lb.line2 && <div className="ad">{lb.line2}</div>}
        {lb.line3 && <div className="ad">{lb.line3}</div>}
        <div className="nm">{name}</div>
        <div className="id">{lb.deptAbbr}　{lb.grade}年　{lb.displayNo}</div>
      </div>
    );
  };

  // ==========================================================================
  // B06 — EDIT GRID (24 visible columns)
  // ==========================================================================
  // ==========================================================================
  // B06 — EDIT GRID (jsGrid, sheet 04)
  //
  // Behaviour taken from the design document's own screenshots of the live
  // Cognos screen (xl/media/image6.png, image7.png):
  //   - Rows render READ-ONLY. Each row carries a blue pencil (edit) and a red
  //     trash (delete) in the right-hand action column.
  //   - Clicking the pencil turns THAT ROW ONLY into inputs, and the action
  //     column swaps to a green check (confirm) and a red cross (cancel).
  //   - The green + in the action column header opens a blank INSERT row
  //     inline at the top of the grid — there is no modal anywhere.
  //   - Confirm -> URLinsert (new row) or URLupdate (existing row).
  //     Trash    -> URLdelete.
  // ==========================================================================

  // A not-yet-saved insert row uses this sentinel because its key columns are
  // still blank and cannot form a real 3-part key yet.
  const NEW_KEY = '__new__';

  // B06 一覧・更新 — its own URL, /scholarships/update?<criteria>
  const openGrid = () => navigate(`/scholarships/update?${buildQuery()}`);

  // Load the grid whenever the update URL is opened, including on a fresh page
  // load from a bookmarked link.
  useEffect(() => {
    if (screen !== 'grid') return;
    setGridRows(results.map((r) => ({ ...r })));
    setEditingKey(null);
    setDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, location.search, records]);

  const beginEdit = (row) => {
    setEditingKey(rowKey(row));
    setDraft({ ...row });
  };

  const beginInsert = () => {
    if (editingKey) {
      message.warning('Finish the current row first. (編集中の行を確定してください)');
      return;
    }
    setEditingKey(NEW_KEY);
    setDraft(blankRow());
  };

  const cancelEdit = () => {
    setEditingKey(null);
    setDraft(null);
  };

  const setDraftField = (field, val) => setDraft((d) => ({ ...d, [field]: val }));

  // Typing 学籍No auto-splits into 学生分類CD + 学籍番号 (Carat rows 326–331):
  //   学生分類CD = Left(学籍No, 1)   学籍番号 = Mid(学籍No, 2, 6)
  const setDraftDisplayNo = (val) => {
    const v = String(val || '').replace(/\s/g, '');
    setDraft((d) => ({
      ...d,
      _displayNo: v,
      studentClassCd: v.length >= 1 ? (Number(v.charAt(0)) || d.studentClassCd) : d.studentClassCd,
      studentNo: v.slice(1, 7),
    }));
  };

  // Confirm (green check) — URLinsert for a new row, URLupdate for an existing one.
  const commitEdit = () => {
    const d = draft;
    if (!d) return;

    // Validation (Carat row 125): without both keys the edit is undone.
    if (!String(d.studentNo || '').trim() || !String(d.scholarshipNo || '').trim()) {
      message.error('Student Number and Scholarship No. are required — the edit was undone. (学籍番号と奨学金№は必須です。保存を取り消しました。)');
      return;
    }

    const student = findStudent(d.studentClassCd, d.studentNo);
    if (!student) {
      message.error(`No student found for ${d.studentClassCd}${d.studentNo}. (該当する学生が存在しません)`);
      return;
    }

    const isInsert = editingKey === NEW_KEY;
    const key = rowKey(d);

    // The 3-part key must stay unique (学生分類CD + 学籍番号 + 奨学金№).
    const clash = records.some((r) => rowKey(r) === key) && (isInsert || key !== editingKey);
    if (clash) {
      message.error(`This key already exists: ${d.studentClassCd} / ${d.studentNo} / ${d.scholarshipNo}. (キーが重複しています)`);
      return;
    }

    confirmSave({
      t,
      detail: `${isInsert ? 'Insert' : 'Update'} ${d.studentClassCd}-${d.studentNo} / ${d.scholarshipNo}?`,
      onOk: () => {
        const clean = { ...d };
        delete clean._isNew;
        delete clean._displayNo;
        delete clean.__insertRow;
        // Keep the scholarship-side name in step with the student master.
        clean.scholarshipKanjiName = clean.scholarshipKanjiName || fullName(student);

        setRecords((prev) => {
          if (isInsert) return [...prev, clean];
          const i = prev.findIndex((x) => rowKey(x) === editingKey);
          if (i < 0) return [...prev, clean];
          const next = [...prev];
          next[i] = clean;
          return next;
        });

        setGridRows((prev) => (isInsert
          ? [clean, ...prev]
          : prev.map((r) => (rowKey(r) === editingKey ? clean : r))));

        setEditingKey(null);
        setDraft(null);
        message.success(isInsert ? 'Inserted (登録完了).' : 'Updated (更新完了).');
      },
    });
  };

  // Trash icon — URLdelete.
  const removeRow = (row) => {
    confirmDelete({
      t,
      itemLabel: `${row.studentClassCd}-${row.studentNo} / ${row.scholarshipNo}`,
      onOk: () => {
        const key = rowKey(row);
        setRecords((prev) => prev.filter((x) => rowKey(x) !== key));
        setGridRows((prev) => prev.filter((x) => rowKey(x) !== key));
        message.success('Deleted (削除完了).');
      },
    });
  };

  // ---- cell renderers -------------------------------------------------------
  const isEditing = (row) => editingKey !== null &&
    (editingKey === NEW_KEY ? row.__insertRow === true : rowKey(row) === editingKey);

  const dSel = (field, list, width = 90) => (
    <Select
      value={draft?.[field] ?? ' '}
      onChange={(v) => setDraftField(field, v)}
      style={{ width }}
      size="small"
    >
      {list.map((o) => (
        <Select.Option key={o} value={o}>{valueLabel(o)}</Select.Option>
      ))}
    </Select>
  );

  const dTxt = (field, width = 110, placeholder) => (
    <Input
      value={draft?.[field] ?? ''}
      onChange={(e) => setDraftField(field, e.target.value)}
      style={{ width }}
      size="small"
      placeholder={placeholder}
    />
  );

  // Read-only display of a stored value.
  // Read-only cell. Master values render bilingually; plain data (numbers,
  // dates, scholarship numbers) is shown untouched.
  const ro = (v) => {
    const s = String(v ?? '').trim();
    if (s === '') return <Text type="secondary">—</Text>;
    const en = VALUE_EN[s];
    if (!en) return s;
    return (
      <span>
        <span style={{ color: EN_COLOR }}>{en}</span>{' '}
        <span style={{ color: JP_COLOR, fontSize: 11 }}>({s})</span>
      </span>
    );
  };

  // Column header: code above, English then Japanese beneath.
  const ch = (code, en, jp) => (
    <div style={{ lineHeight: 1.3 }}>
      {code ? <div style={{ color: '#8c8c8c', fontSize: 10 }}>{code}</div> : null}
      <div style={{ color: EN_COLOR, fontSize: 12, fontWeight: 600 }}>{en}</div>
      <div style={{ color: JP_COLOR, fontSize: 10 }}>({jp})</div>
    </div>
  );

  // One helper for all 24 data columns: editor when the row is in edit mode,
  // plain read-only text otherwise.
  const cell = (row, editor, readonlyValue) => (isEditing(row) ? editor : ro(readonlyValue));

  const gridColumns = [
    {
      title: ch('R01', 'Irregularity Flag', '異動FLG'), key: 'irregularFlag', width: 130,
      render: (_, r) => cell(r, dSel('irregularFlag', MST_IRREGULAR_FLAG, 110), r.irregularFlag)
    },
    {
      title: ch('R02', 'Intl Student', '留学生F'), key: 'internationalF', align: 'center',
      render: (_, r) => (isEditing(r)
        ? <Checkbox checked={!!draft?.internationalF} onChange={(e) => setDraftField('internationalF', e.target.checked)} />
        : <Checkbox checked={!!r.internationalF} disabled />)
    },
    {
      title: ch('R03', 'Combined Use', '併用FLG'), key: 'combinedUseF', align: 'center',
      render: (_, r) => (isEditing(r)
        ? (
          <Select value={draft?.combinedUseF ? '*' : ' '} onChange={(v) => setDraftField('combinedUseF', v === '*')} style={{ width: 64 }} size="small">
            <Select.Option value=" ">(blank)</Select.Option>
            <Select.Option value="*">*</Select.Option>
          </Select>
        )
        : <span style={{ fontWeight: 700 }}>{r.combinedUseF ? '*' : ''}</span>)
    },
    {
      title: ch('R04', 'Student No.', '学籍No'), key: 'displayNo', width: 120,
      render: (_, r) => {
        if (isEditing(r)) {
          return (
            <Input
              value={draft?._displayNo ?? `${draft?.studentClassCd ?? ''}${draft?.studentNo ?? ''}`}
              onChange={(e) => setDraftDisplayNo(e.target.value)}
              style={{ width: 104 }} size="small" placeholder="e.g. 1250001"
            />
          );
        }
        return ro(findStudent(r.studentClassCd, r.studentNo)?.displayNo ?? `${r.studentClassCd}${r.studentNo}`);
      }
    },
    // R05–R08 are joined from the student masters — always read-only, and they
    // refresh live while typing 学籍No on an insert row.
    {
      title: ch('R05', 'Student Name', '学生氏名'), key: 'studentName', width: 130,
      render: (_, r) => {
        const src = isEditing(r) ? draft : r;
        return ro(fullName(findStudent(src.studentClassCd, src.studentNo)));
      }
    },
    {
      title: ch('R06', 'Grade', '学年'), key: 'grade', align: 'center',
      render: (_, r) => {
        const src = isEditing(r) ? draft : r;
        return ro(findStudent(src.studentClassCd, src.studentNo)?.grade);
      }
    },
    {
      title: ch('R07', 'Enrollment', '学籍'), key: 'enrollmentStatus',
      render: (_, r) => {
        const src = isEditing(r) ? draft : r;
        return ro(findStudent(src.studentClassCd, src.studentNo)?.enrollmentStatus);
      }
    },
    {
      title: ch('R08', 'Department', '学科名'), key: 'deptName', width: 150,
      render: (_, r) => {
        const src = isEditing(r) ? draft : r;
        return ro(resolveDepartment(findStudent(src.studentClassCd, src.studentNo))?.name);
      }
    },
    {
      title: ch('R09', 'Scholarship Name', '奨学金名'), key: 'scholarshipName', width: 200,
      render: (_, r) => cell(r, dSel('scholarshipName', MST_SCHOLARSHIP_NAME, 190), r.scholarshipName)
    },
    {
      title: ch('R10', 'Guarantee', '保証'), key: 'guarantee',
      render: (_, r) => cell(r, dSel('guarantee', MST_GUARANTEE, 76), r.guarantee)
    },
    {
      title: (
        <Tooltip title="1 / 2 = JASSO loan (第一種 interest-free / 第二種 interest-bearing) ・ 全 / 半 = university award (full / half amount). Inferred — not defined in the design document.">
          {ch('R11', 'Type', '種別')}
        </Tooltip>
      ),
      key: 'type',
      render: (_, r) => cell(r, dSel('type', MST_TYPE, 76), r.type)
    },
    {
      title: ch('R12', 'Lending Div.', '貸与区分'), key: 'lendingDiv',
      render: (_, r) => cell(r, dSel('lendingDiv', MST_LENDING_DIV, 92), r.lendingDiv)
    },
    {
      title: ch('R13', 'Grant Support Div.', '給付支援区分'), key: 'grantSupportDiv',
      render: (_, r) => cell(r, dTxt('grantSupportDiv', 80, '1-4'), r.grantSupportDiv)
    },
    {
      title: ch('R14', 'Support Detail', '支援区分内訳'), key: 'supportDetail',
      render: (_, r) => cell(r, dSel('supportDetail', MST_SUPPORT_DETAIL, 96), r.supportDetail)
    },
    {
      title: ch('R15', 'Scholarship No.', '奨学金№'), key: 'scholarshipNo', width: 140,
      render: (_, r) => cell(r, dTxt('scholarshipNo', 128, 'e.g. J2026-0001'), r.scholarshipNo)
    },
    {
      title: ch('R16', 'Adoption Type', '採用種別'), key: 'adoptionType',
      render: (_, r) => cell(r, dSel('adoptionType', MST_ADOPTION_TYPE, 88), r.adoptionType)
    },
    {
      title: ch('R17', 'Interest', '金利'), key: 'interest',
      render: (_, r) => cell(r, dSel('interest', MST_INTEREST, 76), r.interest)
    },
    {
      title: ch('R18', 'Amount Changed', '貸与額変更F'), key: 'lendingAmountChangedF', align: 'center',
      render: (_, r) => (isEditing(r)
        ? <Checkbox checked={!!draft?.lendingAmountChangedF} onChange={(e) => setDraftField('lendingAmountChangedF', e.target.checked)} />
        : <Checkbox checked={!!r.lendingAmountChangedF} disabled />)
    },
    {
      title: ch('R19', 'Lending Amount', '貸与額'), key: 'lendingAmount', align: 'right',
      render: (_, r) => cell(r, dTxt('lendingAmount', 92, '54000'), r.lendingAmount)
    },
    {
      title: ch('R20', 'Additional', '増額'), key: 'additionalAmount',
      render: (_, r) => cell(r, dSel('additionalAmount', ['', '増'], 76), r.additionalAmount)
    },
    {
      title: ch('R21', 'Period Start', '期間開始年月'), key: 'periodStart',
      render: (_, r) => cell(r, dTxt('periodStart', 92, 'YYYY/MM'), r.periodStart)
    },
    {
      title: ch('R22', 'Period End', '期間終了年月'), key: 'periodEnd',
      render: (_, r) => cell(r, dTxt('periodEnd', 92, 'YYYY/MM'), r.periodEnd)
    },
    {
      title: ch('R23', 'Last Payment', '最終交付日'), key: 'lastPaymentDate',
      render: (_, r) => cell(r, dTxt('lastPaymentDate', 104, 'YYYY/MM/DD'), r.lastPaymentDate)
    },
    {
      title: ch('R24', 'Remarks', '備考'), key: 'remarks',
      render: (_, r) => cell(r, dSel('remarks', MST_REMARKS, 92), r.remarks)
    },
    {
      // Action column. Its header carries the green + (insert), exactly as the
      // design document's screenshot of the live screen shows.
      title: (
        <div style={{ textAlign: 'center' }}>
          <Button
            type="text"
            size="small"
            icon={<PlusOutlined style={{ color: '#389e0d', fontSize: 18 }} />}
            onClick={beginInsert}
            title="Add new row (新規追加)"
          />
        </div>
      ),
      key: 'action', align: 'center', fixed: 'right', width: 96,
      render: (_, r) => (isEditing(r)
        ? (
          <Space size={4}>
            <Button type="text" size="small" onClick={commitEdit} title="Confirm (確定)"
              icon={<CheckOutlined style={{ color: '#389e0d', fontSize: 16 }} />} />
            <Button type="text" size="small" onClick={cancelEdit} title="Cancel (取消)"
              icon={<CloseOutlined style={{ color: '#cf1322', fontSize: 16 }} />} />
          </Space>
        )
        : (
          <Space size={4}>
            <Button type="text" size="small" disabled={!!editingKey} onClick={() => beginEdit(r)} title="Edit (編集)"
              icon={<EditOutlined style={{ color: editingKey ? '#d9d9d9' : '#1677ff', fontSize: 16 }} />} />
            <Button type="text" size="small" disabled={!!editingKey} onClick={() => removeRow(r)} title="Delete (削除)"
              icon={<DeleteOutlined style={{ color: editingKey ? '#d9d9d9' : '#cf1322', fontSize: 16 }} />} />
          </Space>
        )),
    },
  ];

  // The insert row is rendered as a synthetic first row of the table.
  const gridData = editingKey === NEW_KEY
    ? [{ ...draft, __insertRow: true }, ...gridRows]
    : gridRows;

  // ==========================================================================
  // RENDER
  // ==========================================================================
  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Title level={2} style={{ marginBottom: 4 }}>
          <L en="Scholarships — Search / List / Update" jp="【学生支援課】奨学金（検索・一覧・更新）" size={26} />
        </Title>
        <Paragraph type="secondary" style={{ marginBottom: 0 }}>
          R228 — Scholarship search, list, update, Excel export and B4 tack-seal printing.
        </Paragraph>
      </div>

      {/* ================= STAGE 1 — PROMPT PAGE ================= */}
      {/* ==================================================================
          MAIN PAGE —【奨学金】検索・一覧
          Laid out to match the design document's own screenshots of the live
          Cognos screen (xl/media/image1.png, image2.png, image3.png):
            form (2 grey-labelled panels)  ->  button row  ->  count  ->  list
          Everything sits on ONE page. Only「一覧・更新」leaves it, opening the
          update grid — which the text sheet confirms: 更新画面を別タブで表示.
          ================================================================== */}
      {screen === 'search' && (
        <Card bordered={false} bodyStyle={{ padding: 0 }}>
          {/* Blue title bar */}
          <div style={{
            background: '#dbe5f1', borderBottom: '1px solid #b8cce4',
            padding: '10px 16px', fontWeight: 700,
          }}>
            <L en="Scholarship — Search / List" jp="【奨学金】検索・一覧" size={15} />
          </div>

          {/* Sheet 02: every prompt P01–P12 is marked オプション (optional), and
              P07 在籍区分 is the only one carrying デフォルト：1. */}
          <div style={{ padding: '10px 16px 0' }}>
            <Alert
              type="info"
              showIcon
              message={
                <L
                  en="All 12 fields are optional. Leaving them blank returns every record."
                  jp="全ての項目は任意入力です。何も指定しない場合は全件が対象になります。"
                  block
                />
              }
              description={
                <L
                  en="Only P07 Enrollment has a default value — Enrolled only."
                  jp="デフォルト値があるのは P07 在籍区分（在籍者のみ）のみです。"
                  size={13}
                  block
                />
              }
            />
          </div>

          {/* ---------- SEARCH FORM : two panels side by side ---------- */}
          <div style={{ padding: 16 }}>
            <Row gutter={16}>
              {/* LEFT PANEL */}
              <Col xs={24} lg={10}>
                <table className="r228-form">
                  <tbody>
                    <tr>
                      <th><L en="Student Class" jp="学生分類" size={13} /></th>
                      <td>
                        <Select value={pStudentClass} style={{ width: '100%' }}
                          onChange={(v) => { setPStudentClass(v); setPDept(''); }}>
                          {MST_STUDENT_CLASS.map((c) => (
                            <Select.Option key={c.value} value={c.value}>{c.label}</Select.Option>
                          ))}
                        </Select>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Department" jp="学科" size={13} /></th>
                      <td>
                        <Select value={pDept} onChange={setPDept} style={{ width: '100%' }}
                          disabled={!pStudentClass}
                          placeholder={ls('Select', '選択')}>
                          <Select.Option value="">{ls('All', 'すべて')}</Select.Option>
                          {deptOptions.map((d) => (
                            <Select.Option key={d.cd} value={d.cd}>{`${d.cd} ${d.name}`}</Select.Option>
                          ))}
                        </Select>
                        {!pStudentClass && (
                          <div className="r228-hint">
                            <L en="Choose a Student Class first" jp="先に学生分類を選択してください" size={11} />
                          </div>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Grade" jp="学年" size={13} /></th>
                      <td>
                        <div className="r228-box">
                          {['1', '2', '3', '4'].map((g) => (
                            <div key={g}>
                              <Checkbox
                                checked={pGrades.includes(g)}
                                onChange={() => setPGrades((p) => p.includes(g) ? p.filter((x) => x !== g) : [...p, g])}
                              >{g}</Checkbox>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Student ID" jp="学籍番号" size={13} /></th>
                      <td>
                        <Input
                          value={pStudentNo}
                          placeholder="e.g. 1260001  or  1260001,1260002"
                          onChange={(e) => setPStudentNo(e.target.value)}
                        />
                        <div className="r228-hint">
                          <L en="Comma-separate to enter several" jp="※カンマ区切りで複数入力可" size={11} />
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Scholarship Name" jp="奨学金名" size={13} /></th>
                      <td>
                        <Select value={pScholarName} onChange={setPScholarName} style={{ width: '100%' }}
                          showSearch optionFilterProp="children" placeholder={ls('Select', '選択')}>
                          <Select.Option value="">{ls('All', 'すべて')}</Select.Option>
                          {scholarNameOptions.map((o) => (
                            <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>
                          ))}
                        </Select>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Grant Support Div." jp="給付支援区分" size={13} /></th>
                      <td>
                        <Input
                          value={pGrantSupportDiv}
                          placeholder="e.g. 1  or  1,2"
                          onChange={(e) => setPGrantSupportDiv(e.target.value)}
                        />
                        <div className="r228-hint">
                          <L en="Codes 1–4. Comma-separate to enter several" jp="コード1〜4。※カンマ区切りで複数入力可" size={11} />
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Enrollment" jp="在籍区分" size={13} /></th>
                      <td>
                        <Select value={pEnrollment} onChange={setPEnrollment} style={{ width: '100%' }}>
                          <Select.Option value="1">{ls('Enrolled only', '在籍者のみ')}</Select.Option>
                          <Select.Option value="0">{ls('Not enrolled', '在籍者以外')}</Select.Option>
                          <Select.Option value="">{ls('All', 'すべて')}</Select.Option>
                        </Select>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </Col>

              {/* RIGHT PANEL */}
              <Col xs={24} lg={10}>
                <table className="r228-form">
                  <tbody>
                    <tr>
                      <th><L en="Remarks" jp="備考" size={13} /></th>
                      <td>
                        <Input
                          value={pRemarks}
                          placeholder="e.g. 休学"
                          onChange={(e) => setPRemarks(e.target.value)}
                        />
                        <div className="r228-hint">
                          Expelled <b>除籍</b> ・ Leave of absence <b>休学</b> ・
                          Graduation research <b>卒研</b> ・ Credits <b>単位</b>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Type" jp="種別" size={13} /></th>
                      <td>
                        <Input
                          value={pType}
                          placeholder="e.g. 1"
                          onChange={(e) => setPType(e.target.value)}
                        />
                        {/* The document lists these 4 values but never defines
                            them. The readings below are inferred — see
                            Doc/Note.txt "TYPE (種別)". */}
                        <div className="r228-hint">
                          <div><b>1</b> / <b>2</b> — JASSO loan: interest-free 第一種 / interest-bearing 第二種</div>
                          <div><b>全</b> / <b>半</b> — university award: full amount / half amount</div>
                          <div style={{ fontStyle: 'italic', marginTop: 2 }}>
                            <L en="Meanings inferred — not stated in the design document"
                              jp="※設計書に定義がないため推定です" size={11} />
                          </div>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Period (Year/Month)" jp="期間(年月)" size={13} /></th>
                      <td>
                        <Input value={pPeriod} placeholder="2026/04"
                          onChange={(e) => setPPeriod(e.target.value)} />
                        {/* P10: one textbox, single value (テキストボックス / 単一).
                            The value is compared against the two stored columns
                            期間開始年月 and 期間終了年月 on each record. */}
                        <div className="r228-hint">
                          <L
                            en="Enter ONE month. Finds scholarships that were active in it."
                            jp="1つの年月を入力。その月に有効だった奨学金を検索します。"
                            size={11}
                          />
                          <div style={{ marginTop: 2 }}>
                            <L
                              en="input ≥ start month  and  input ≤ end month"
                              jp="入力値が期間開始年月以上、期間終了年月以下"
                              size={11}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <th><L en="Intl Student Flag" jp="留学生フラグ" size={13} /></th>
                      <td>
                        <Select value={pIntlFlag} onChange={setPIntlFlag} style={{ width: '100%' }}>
                          <Select.Option value="">{ls('Everyone', '全員')}</Select.Option>
                          <Select.Option value="1">{ls('International only', '留学生のみ表示')}</Select.Option>
                          <Select.Option value="0">{ls('Exclude international', '留学生を除いて表示')}</Select.Option>
                        </Select>
                      </td>
                    </tr>
                    <tr>
                      <th>
                        <L en="Irregularity" jp="異動者" size={13} /><br />
                        <span style={{ fontSize: 11, color: JP_COLOR }}>
                          (checked = excluded / チェック除外)
                        </span>
                      </th>
                      <td>
                        {/* Screenshot: every box starts TICKED, and ticking
                            EXCLUDES that status (※選択した条件を除外する). */}
                        <div className="r228-box r228-scroll">
                          {IRREGULAR_VALUES.map((f) => (
                            <div key={f}>
                              <Checkbox
                                checked={pExcludeIrregular.includes(f)}
                                onChange={() => setPExcludeIrregular((p) => p.includes(f) ? p.filter((x) => x !== f) : [...p, f])}
                              >
                                <L en={VALUE_EN[f] || f} jp={f} size={12} />
                              </Checkbox>
                            </div>
                          ))}
                        </div>
                        <div className="r228-links">
                          <a onClick={() => setPExcludeIrregular([...IRREGULAR_VALUES])}>
                            {ls('Select all', 'すべてを選択')}
                          </a>
                          <a onClick={() => setPExcludeIrregular([])}>
                            {ls('Clear all', 'すべての選択を解除')}
                          </a>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </Col>

              {/* SEARCH BUTTON — right of the form, as in the screenshot */}
              <Col xs={24} lg={4}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: 8 }}>
                  <Button type="primary" size="large" block onClick={handleSearch}
                    style={{ background: '#1f4e9c', borderColor: '#1f4e9c', height: 44 }}>
                    <span style={{ color: '#fff', fontWeight: 600 }}>Search</span>
                    <span style={{ color: 'rgba(255,255,255,.85)', fontSize: 11, marginLeft: 4 }}>(検索)</span>
                  </Button>
                  <Button block onClick={handleClear}>
                    <L en="Clear" jp="クリア" size={12} />
                  </Button>
                </div>
              </Col>
            </Row>

            {/* ---------- BUTTON ROW : 5 blue + 1 green ---------- */}
            <div className="r228-btnrow">
              <Button className="r228-b" onClick={handleExcel} disabled={!searched || results.length === 0}>
                <BtnLabel code="B01" en="Excel Export" jp="Excel出力" onPrimary />
              </Button>
              <Button className="r228-b" onClick={() => openSticker('guarantor')} disabled={!searched || results.length === 0}>
                <BtnLabel code="B02" en="Guarantor Seal" jp="正保証人シール" onPrimary />
              </Button>
              <Button className="r228-b" onClick={() => openSticker('student-address')} disabled={!searched || results.length === 0}>
                <BtnLabel code="B03" en="Student Address Seal" jp="学生現住所シール" onPrimary />
              </Button>
              <Button className="r228-b" onClick={() => openSticker('student-name')} disabled={!searched || results.length === 0}>
                <BtnLabel code="B04" en="Student Name Seal" jp="学生氏名シール" onPrimary />
              </Button>
              <Button className="r228-b" onClick={() => openSticker('joint')} disabled={!searched || results.length === 0}>
                <BtnLabel code="B05" en="Joint Name Seal" jp="連名シール" onPrimary />
              </Button>
              <Button className="r228-b r228-g" onClick={openGrid}
                disabled={!searched || results.length === 0}>
                <BtnLabel code="B06" en="List / Update" jp="一覧・更新" onPrimary />
              </Button>
            </div>

            {/* ---------- RESULT COUNT ---------- */}
            <div className="r228-countrow">
              <div className="r228-countlabel">
                <L en="Result Count" jp="検索結果件数" size={13} />
              </div>
              <div className="r228-countbox">
                {searched ? results.length : ''}
              </div>
              {/* R01 zero-state, exactly as the sheet specifies:
                  case when [検索結果件数] IS NULL then '0件' else ' ' end */}
              {searched && results.length === 0 && (
                <span className="r228-warn">
                  <L en="0 records" jp="0件" size={13} />
                </span>
              )}
            </div>

            {/* NO RESULT LIST HERE.
                Sheet 03「検索・一覧」states the page shows only:
                「対象のデータ件数と各画面への遷移ボタンを表示」
                — the record count and the transition buttons. The live-screen
                screenshot does show a list here, but that is not written spec,
                so the rows are reached via B06 一覧・更新 instead. */}
          </div>

          <style>{`
            .r228-form { width: 100%; border-collapse: collapse; }
            .r228-form th {
              width: 38%; text-align: left; font-weight: 400; vertical-align: top;
              background: #eeeeee; border: 1px solid #d9d9d9; padding: 7px 10px;
            }
            .r228-form td { border: 1px solid #d9d9d9; padding: 6px 10px; }
            .r228-hint { font-size: 11px; color: #888; margin-top: 2px; }
            .r228-box {
              border: 1px solid #d9d9d9; padding: 4px 8px; background: #fff;
            }
            .r228-scroll { max-height: 108px; overflow-y: auto; }
            .r228-links { margin-top: 4px; font-size: 11px; }
            .r228-links a { margin-right: 12px; }
            .r228-btnrow {
              display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px;
            }
            .r228-b {
              background: #1f4e9c !important; border-color: #1f4e9c !important;
              height: 38px;
            }
            .r228-b:disabled { opacity: .45; }
            .r228-g {
              background: #0f9d58 !important; border-color: #0f9d58 !important;
            }
            .r228-countrow {
              display: flex; align-items: center; gap: 0; margin-top: 14px;
            }
            .r228-countlabel {
              background: #eeeeee; border: 1px solid #d9d9d9;
              padding: 6px 14px; min-width: 150px;
            }
            .r228-countbox {
              border: 1px solid #d9d9d9; border-left: 0; padding: 6px 14px;
              min-width: 190px; text-align: center; font-weight: 700;
              font-size: 16px; background: #fff;
            }
            .r228-warn { color: #c00; margin-left: 14px; font-weight: 600; }
            .r228-list { margin-top: 14px; }
          `}</style>
        </Card>
      )}
      {/* ================= STAGE 3a — EDIT GRID ================= */}
      {screen === 'grid' && (
        <Card
          bordered={false}
          title={
            <Space>
              <L en="List / Update" jp="一覧・更新" size={16} />
              <Tag color="blue">{gridRows.length} {ls('records', '件')}</Tag>
              <Tag>24 {ls('columns', '列')}</Tag>
            </Space>
          }
          extra={
            <Button icon={<ArrowLeftOutlined />} onClick={backToSearch} disabled={!!editingKey}>
              <L en="Back" jp="戻る" size={13} />
            </Button>
          }
        >
          {/* One panel: what the screen shows, what you can do, and the
              add-a-row walkthrough. Same plain style as the label screens. */}
          <div className="r228-info" style={editingKey ? { borderLeftColor: '#faad14' } : undefined}>
            <div className="r228-info-head">
              {editingKey
                ? <L en="Row is open for editing — confirm with the green check, or cancel with the red cross."
                    jp="行を編集中です。緑のチェックで確定、赤の×で取消します。" size={14} />
                : <L en="Click the pencil to edit a row, the bin to delete it, or the green + in the header to add a new row."
                    jp="鉛筆で編集、ごみ箱で削除、ヘッダーの＋で新規追加します。" size={14} />}
            </div>

            <Row gutter={0} className="r228-pair">
              {/* LEFT CARD — the points */}
              <Col xs={24} md={13}>
                <div className="r228-sub">
                  <div className="r228-sub-head">
                    <L en="What this screen shows" jp="この画面の内容" size={13} />
                  </div>
                  <div className="r228-sub-body">
                    <ul className="r228-rulelist">
                      <li>24 columns shown<span className="j"> 表示24列</span> — 26 defined − 2 hidden sort keys</li>
                      <li>19 editable<span className="j"> 編集可19列</span> ・ 5 read-only<span className="j"> 読取専用5列</span>
                        <div className="j">Student No, Name, Grade, Enrollment, Department</div>
                      </li>
                      <li>Rows stay read-only until you click the pencil; one row at a time
                        <span className="j"> 同時に編集できるのは1行のみ</span></li>
                      <li>Primary key = Student Class + Student Number + Scholarship No.
                        <div className="j">主キー＝学生分類CD＋学籍番号＋奨学金№ ＝1人が複数の奨学金を持てる理由</div>
                      </li>
                    </ul>

                    <div className="r228-sub-sep" />

                    <div className="r228-use" style={{ marginTop: 0 }}>
                      <b>You can</b> <span className="j">操作</span>：{' '}
                      <Tag color="green">+ Add 追加</Tag>
                      <Tag color="blue">✎ Edit 編集</Tag>
                      <Tag color="red">🗑 Delete 削除</Tag>
                    </div>
                  </div>
                </div>
              </Col>

              {/* RIGHT CARD — the walkthrough */}
              <Col xs={24} md={11}>
                <div className="r228-sub">
                  <div className="r228-sub-head">
                    <L en="Adding a row — what happens" jp="新規追加の流れ" size={13} />
                  </div>
                  <div className="r228-sub-body">
                    <table className="r228-kv">
                      <tbody>
                        <tr>
                          <td className="n">1</td>
                          <td colSpan={2}>Blank row appears at the top (yellow)
                            <span className="j"> 先頭に空行（黄色）</span></td>
                        </tr>
                        <tr>
                          <td className="n">2</td>
                          <td colSpan={2}>Type the Student No, e.g. <b>1260001</b>
                            <span className="j"> 学籍Noを入力</span></td>
                        </tr>
                        <tr>
                          <td className="n">3</td>
                          <td colSpan={2}>
                            It splits: class <b>1</b> + number <b>260001</b>
                            <div style={{ color: '#389e0d' }}>
                              → Name, Grade, Enrollment, Department fill in automatically
                              <span className="j"> 氏名・学年・学籍・学科名が自動表示</span>
                            </div>
                          </td>
                        </tr>
                        <tr>
                          <td className="n">4</td>
                          <td colSpan={2}>Fill the rest, then press the green check
                            <span className="j"> 残りを入力し緑のチェックで確定</span></td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="r228-sub-sep" />

                    <div className="r228-use" style={{ marginTop: 0, color: '#c00' }}>
                      Save needs Student Number AND Scholarship No.
                      <span className="j" style={{ color: '#c66' }}> 保存には学籍番号と奨学金№の両方が必須</span>
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          </div>

          <style>{`
            .r228-info {
              background: #fff; border: 1px solid #d9e3f0; border-left: 4px solid #1677ff;
              border-radius: 4px; padding: 14px 18px; margin-bottom: 14px;
            }
            .r228-info-head {
              font-weight: 700; padding-bottom: 10px; margin-bottom: 12px;
              border-bottom: 1px solid #eef2f7;
            }
            .r228-info-title {
              font-weight: 700; font-size: 13px; color: #1f4e9c; margin-bottom: 6px;
            }
            /* Matching sub-cards, one per column */
            .r228-sub {
              background: #fff; border: 1px solid #e3e9f2; border-radius: 4px;
              height: 100%; display: flex; flex-direction: column;
            }
            /* The two halves join into a single box — one divider, no gap */
            .r228-pair > div:first-child .r228-sub {
              border-right: 0; border-radius: 4px 0 0 4px;
            }
            .r228-pair > div:last-child .r228-sub {
              border-radius: 0 4px 4px 0;
            }
            .r228-pair > div:first-child .r228-sub-head { border-radius: 4px 0 0 0; }
            .r228-pair > div:last-child .r228-sub-head { border-radius: 0 4px 0 0; }
            @media (max-width: 767px) {
              .r228-pair > div:first-child .r228-sub {
                border-right: 1px solid #e3e9f2; border-radius: 4px 4px 0 0;
              }
              .r228-pair > div:last-child .r228-sub {
                border-top: 0; border-radius: 0 0 4px 4px;
              }
            }
            .r228-sub-head {
              background: #f4f7fb; border-bottom: 1px solid #e3e9f2;
              padding: 7px 12px; font-weight: 700; border-radius: 4px 4px 0 0;
            }
            .r228-sub-body { padding: 12px; flex: 1; }
            /* One frame shared by the field list and the sample, so the two
               cards line up row for row. */
            .r228-lbl {
              border: 1px dashed #b0b8c4; background: #fff; color: #000;
              padding: 10px 14px; min-height: 132px; box-sizing: border-box;
            }
            .r228-lbl.center { text-align: center; }
            .r228-lbl-row {
              display: flex; align-items: baseline; gap: 8px;
              min-height: 21px; line-height: 21px;
            }
            .r228-lbl.center .r228-lbl-row { justify-content: center; }
            .r228-lbl-row .num {
              color: #9aa4b2; font-size: 11px; width: 14px; flex: none;
            }
            .r228-lbl-row .en { color: #1f2937; font-size: 13px; }
            .r228-lbl-row .jp { color: #6b7a90; font-size: 11px; }
            .r228-lbl-row .v { font-size: 13px; }
            .r228-lbl-row .v.sm { font-size: 11px; }
            .r228-lbl-row .v.name { font-size: 15px; font-weight: 700; }
            .r228-lbl-row .v.foot { color: #555; }
            .r228-sub-sep {
              border-top: 1px dashed #e8edf4; margin: 12px 0;
            }
            .r228-kv { border-collapse: collapse; }
            .r228-kv td { padding: 2px 0; vertical-align: top; font-size: 13px; }
            .r228-kv td.n { color: #9aa4b2; width: 22px; }
            .r228-rulelist { margin: 0; padding-left: 18px; font-size: 13px; color: #1f2937; }
            .r228-rulelist li { margin-bottom: 4px; }
            .r228-info .j { color: #6b7a90; font-size: 11px; }
            .r228-use { margin-top: 12px; font-size: 13px; color: #1f2937; }
          `}</style>
          <Table
            dataSource={gridData}
            columns={gridColumns}
            rowKey={(r, i) => (r.__insertRow ? '__insert__' : `${rowKey(r)}#${i}`)}
            rowClassName={(r) => (isEditing(r) ? 'r228-editing-row' : '')}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 20 }}
            size="small"
            bordered
            locale={{ emptyText: <Empty description={<L en="No matching data" jp="該当データなし" size={13} />} /> }}
          />
          {/* The live Cognos jsGrid tints the row being edited pale yellow. */}
          <style>{`.r228-editing-row > td { background: #fffbe6 !important; }`}</style>
        </Card>
      )}

      {/* ================= STAGE 3b — TACK SEAL PREVIEW ================= */}
      {screen === 'sticker' && (
        <Card
          bordered={false}
          title={
            <Space>
              <L en={STICKER_MODES[stickerMode]?.en} jp={STICKER_MODES[stickerMode]?.jp} size={16} />
              <Tag>{STICKER_MODES[stickerMode]?.report}</Tag>
              <Tag color="blue">{stickerData.length} {ls('labels', '枚')}</Tag>
            </Space>
          }
          extra={
            <Space>
              <Button icon={<ArrowLeftOutlined />} onClick={backToSearch}><L en="Back" jp="戻る" size={13} /></Button>
              <Button type="primary" icon={<PrinterOutlined />} onClick={handlePrint} disabled={stickerData.length === 0}>
                <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>Print</span>
                <span style={{ color: 'rgba(255,255,255,.85)', fontSize: 11, marginLeft: 4 }}>(印刷 / B4)</span>
              </Button>
            </Space>
          }
        >
          {/* Everything the operator needs before printing, in one panel:
              the count, the fields printed, the rules, and a worked sample.
              Plain white with a blue rail — coloured bilingual text is hard to
              read on a tinted background, so only the headings are coloured. */}
          <div className="r228-info">
            <div className="r228-info-head">
              <L
                en={`Search result ${results.length} records → ${stickerData.length} labels to print`}
                jp={`検索結果 ${results.length} 件 → 印刷対象 ${stickerData.length} 枚`}
                size={14}
              />
            </div>

            <Row gutter={0} className="r228-pair">
              {/* LEFT CARD — the points */}
              <Col xs={24} md={12}>
                <div className="r228-sub">
                  <div className="r228-sub-head">
                    <L en="What is printed on this label" jp="このシールに印刷される項目" size={13} />
                  </div>
                  <div className="r228-sub-body">
                    {/* Drawn as a label so it lines up with the sample beside
                        it — same dashed frame, same line order. */}
                    <div className="r228-lbl">
                      {STICKER_MODES[stickerMode]?.fields.map(([en, jp], i) => (
                        <div className="r228-lbl-row" key={jp}>
                          <span className="num">{i + 1}</span>
                          <span className="en">{en}</span>
                          <span className="jp">{jp}</span>
                        </div>
                      ))}
                    </div>

                    <div className="r228-sub-sep" />

                    <div className="r228-info-title">
                      <L en="Rules" jp="ルール" size={13} />
                    </div>
                    <ul className="r228-rulelist">
                      <li>B4 paper · 2 per row · sorted by student number
                        <span className="j"> B4用紙・1行2枚・学籍No順</span></li>
                      <li>Address is packed from 5 parts into 3 lines, 30 bytes per line
                        <span className="j"> 住所は5項目を30バイト単位で3行に編集</span></li>
                      <li>Prefecture code 98 (overseas / unknown) is skipped
                        <span className="j"> 都道府県CD=98は除外</span></li>
                      {stickerMode === 'guarantor' && (
                        <li>Students with no registered guarantor are skipped
                          <span className="j"> 正保証人が未登録の学生も除外</span></li>
                      )}
                      <li>So the label count can be less than the search count
                        <span className="j"> 印刷枚数は検索件数より少なくなる場合あり</span></li>
                    </ul>

                    <div className="r228-sub-sep" />

                    <div className="r228-use" style={{ marginTop: 0 }}>
                      <b>Used for</b> <span className="j">用途</span>：{' '}
                      {STICKER_MODES[stickerMode]?.useEn}
                      <span className="j"> {STICKER_MODES[stickerMode]?.useJp}</span>
                    </div>
                  </div>
                </div>
              </Col>

              {/* RIGHT CARD — the sample */}
              <Col xs={24} md={12}>
                <div className="r228-sub">
                  <div className="r228-sub-head">
                    <L en="Sample (how one label looks)" jp="サンプル（1枚の見た目）" size={13} />
                  </div>
                  <div className="r228-sub-body">
                {(() => {
                  const sm = STICKER_MODES[stickerMode]?.sample || {};
                  const nameOnly = stickerMode === 'student-name';
                  // Same .r228-lbl frame as the field list on the left, so the
                  // two cards read as a matched pair: item -> example.
                  return (
                    <div className={`r228-lbl${nameOnly ? ' center' : ''}`}>
                      {!nameOnly && <div className="r228-lbl-row"><span className="v sm">〒{sm.postalCode}</span></div>}
                      {!nameOnly && <div className="r228-lbl-row"><span className="v">{sm.line1}</span></div>}
                      {!nameOnly && sm.line2 && <div className="r228-lbl-row"><span className="v">{sm.line2}</span></div>}
                      {!nameOnly && sm.line3 && <div className="r228-lbl-row"><span className="v">{sm.line3}</span></div>}
                      <div className="r228-lbl-row"><span className="v name">{sm.name}</span></div>
                      <div className="r228-lbl-row"><span className="v sm foot">{sm.foot}</span></div>
                    </div>
                  );
                })()}
                    <div className="r228-note">
                      Example only — the real labels are below.
                      <span className="j"> 見本です。実際のシールは下に表示されます。</span>
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          </div>

          <style>{`
            .r228-info {
              background: #fff; border: 1px solid #d9e3f0; border-left: 4px solid #1677ff;
              border-radius: 4px; padding: 14px 18px; margin-bottom: 14px;
            }
            .r228-info-head {
              font-weight: 700; padding-bottom: 10px; margin-bottom: 12px;
              border-bottom: 1px solid #eef2f7;
            }
            .r228-info-title {
              font-weight: 700; font-size: 13px; color: #1f4e9c; margin-bottom: 6px;
            }
            /* Matching sub-cards, one per column */
            .r228-sub {
              background: #fff; border: 1px solid #e3e9f2; border-radius: 4px;
              height: 100%; display: flex; flex-direction: column;
            }
            /* The two halves join into a single box — one divider, no gap */
            .r228-pair > div:first-child .r228-sub {
              border-right: 0; border-radius: 4px 0 0 4px;
            }
            .r228-pair > div:last-child .r228-sub {
              border-radius: 0 4px 4px 0;
            }
            .r228-pair > div:first-child .r228-sub-head { border-radius: 4px 0 0 0; }
            .r228-pair > div:last-child .r228-sub-head { border-radius: 0 4px 0 0; }
            @media (max-width: 767px) {
              .r228-pair > div:first-child .r228-sub {
                border-right: 1px solid #e3e9f2; border-radius: 4px 4px 0 0;
              }
              .r228-pair > div:last-child .r228-sub {
                border-top: 0; border-radius: 0 0 4px 4px;
              }
            }
            .r228-sub-head {
              background: #f4f7fb; border-bottom: 1px solid #e3e9f2;
              padding: 7px 12px; font-weight: 700; border-radius: 4px 4px 0 0;
            }
            .r228-sub-body { padding: 12px; flex: 1; }
            /* One frame shared by the field list and the sample, so the two
               cards line up row for row. */
            .r228-lbl {
              border: 1px dashed #b0b8c4; background: #fff; color: #000;
              padding: 10px 14px; min-height: 132px; box-sizing: border-box;
            }
            .r228-lbl.center { text-align: center; }
            .r228-lbl-row {
              display: flex; align-items: baseline; gap: 8px;
              min-height: 21px; line-height: 21px;
            }
            .r228-lbl.center .r228-lbl-row { justify-content: center; }
            .r228-lbl-row .num {
              color: #9aa4b2; font-size: 11px; width: 14px; flex: none;
            }
            .r228-lbl-row .en { color: #1f2937; font-size: 13px; }
            .r228-lbl-row .jp { color: #6b7a90; font-size: 11px; }
            .r228-lbl-row .v { font-size: 13px; }
            .r228-lbl-row .v.sm { font-size: 11px; }
            .r228-lbl-row .v.name { font-size: 15px; font-weight: 700; }
            .r228-lbl-row .v.foot { color: #555; }
            .r228-sub-sep {
              border-top: 1px dashed #e8edf4; margin: 12px 0;
            }
            .r228-kv { border-collapse: collapse; }
            .r228-kv td { padding: 2px 0; vertical-align: top; font-size: 13px; }
            .r228-kv td.n { color: #9aa4b2; width: 22px; }
            .r228-kv td.e { color: #1f2937; padding-right: 10px; white-space: nowrap; }
            .r228-kv td.j { color: #6b7a90; font-size: 11px; }
            .r228-rulelist { margin: 0; padding-left: 18px; font-size: 13px; color: #1f2937; }
            .r228-rulelist li { margin-bottom: 3px; }
            .r228-info .j { color: #6b7a90; font-size: 11px; }
            .r228-use { margin-top: 12px; font-size: 13px; color: #1f2937; }
            .r228-note { margin-top: 6px; font-size: 11px; color: #8c99ab; }
          `}</style>
          <div
            ref={printRef}
            style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 12,
              background: '#fff', border: '1px solid #e8e8e8', borderRadius: 4, color: '#000',
            }}
          >
            <style>{`
              .label{border:1px dashed #999;padding:12px 14px;min-height:120px;box-sizing:border-box}
              .pc{font-size:11px;margin-bottom:2px}
              .ad{font-size:13px;line-height:1.5}
              .nm{font-size:15px;font-weight:700;margin-top:6px}
              .id{font-size:11px;color:#555;margin-top:6px}
            `}</style>
            {stickerData.map((lb, i) => renderLabel(lb, stickerMode, i))}
            {stickerData.length === 0 && (
              <div style={{ gridColumn: '1/-1', padding: '40px 0', textAlign: 'center' }}>
                <L
                  en="Nothing to print — every record matched an exclusion rule."
                  jp="印刷対象がありません（全件が除外条件に該当しました）。"
                  size={13} block
                />
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
