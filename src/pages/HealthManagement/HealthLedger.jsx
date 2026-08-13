import React, { useState, useEffect } from 'react';
import { Card, Table, Space, Button, Form, Input, message, Typography, Row, Col, Divider, Select, Checkbox, Tabs, Alert, Modal } from 'antd';
import { SearchOutlined, ArrowLeftOutlined, SaveOutlined, PrinterOutlined, FileTextOutlined, AlertOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import HistoryTable from './components/HistoryTable';
import StudentHealthHeader from './components/StudentHealthHeader';
import HealthResultsNotificationModal from './components/HealthResultsNotificationModal';
import ReexamNoticeModal from './components/ReexamNoticeModal';
import HealthCertificateModal from './components/HealthCertificateModal';
import { colors, space, radius } from './components/tokens';
import {
  DEPARTMENTS,
  resolveDepartmentName,
  computeExamFiscalYear,
  isPostVendorChange,
  gradeOptionsFor,
  isAbnormalGrade,
  computeBmi,
  gradeBmi,
  validateHeightWeightPair,
  isReexamEligible,
} from './healthLogic';

const { Title, Paragraph, Text } = Typography;
const { Option } = Select;

const GENDERS = {
  '1': 'Male (男性)',
  '2': 'Female (女性)',
};

// R02 design doc (03. レポート設計, R06/表示順位): the list's real primary sort
// key is 表示順位 ("display order"), a hidden column joined in via 学科CD —
// i.e. departments have a defined display order, not just an alphabetical
// or insertion order. No canonical order table exists yet in mockData, so
// this derives it from DEPARTMENTS' own key order (the closest existing
// analog) until a real 表示順位 source is supplied. Student ID is the
// documented secondary sort (R01, "②昇順").
const DEPARTMENT_DISPLAY_ORDER = Object.keys(DEPARTMENTS).reduce((acc, code, idx) => {
  acc[code] = idx;
  return acc;
}, {});

function compareByDisplayOrderThenId(a, b) {
  const orderA = DEPARTMENT_DISPLAY_ORDER[a.departmentCd] ?? 999;
  const orderB = DEPARTMENT_DISPLAY_ORDER[b.departmentCd] ?? 999;
  if (orderA !== orderB) return orderA - orderB;
  return a.id.localeCompare(b.id);
}

function SectionHeaderBar({ children, style }) {
  return (
    <div
      style={{
        background: 'var(--color-hover)',
        padding: '6px 12px',
        fontWeight: 'bold',
        border: '1px solid var(--color-border)',
        borderLeft: `5px solid ${colors.primary}`,
        fontSize: 13,
        color: 'var(--color-accent-dark)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// R02 02_1 — the Init / Retest-1 / Retest-2 measurement rows share the same
// fields; this consolidates the surrounding JSX/styling only. BMI is
// recomputed on every height/weight change (healthLogic.computeBmi), and
// the height/weight PAIRED delete/register rule (validateHeightWeightPair)
// is checked here inline so the user sees the error before even attempting
// to save.
function MeasurementRow({ index, label, suffix, form, style }) {
  const [pairError, setPairError] = useState(null);

  const recompute = () => {
    const h = form.getFieldValue(`height${suffix}`);
    const w = form.getFieldValue(`weight${suffix}`);
    const bmi = computeBmi(h, w);
    form.setFieldsValue({ [`bmi${suffix}`]: bmi ?? '' });
    setPairError(validateHeightWeightPair(h, w));
  };

  return (
    <div style={{ padding: space.sm, background: 'var(--color-hover)', borderRadius: radius.md, marginBottom: space.sm, ...style }}>
      <Text strong>{index}. {label}</Text>
      <Row gutter={16} style={{ marginTop: space.xs }}>
        <Col span={4}>
          <Form.Item name={`height${suffix}`} label="Height (cm)">
            <Input type="number" step="0.1" onChange={recompute} />
          </Form.Item>
        </Col>
        <Col span={4}>
          <Form.Item name={`weight${suffix}`} label="Weight (kg)">
            <Input type="number" step="0.1" onChange={recompute} />
          </Form.Item>
        </Col>
        <Col span={4}>
          <Form.Item name={`waist${suffix}`} label="Waist (cm)">
            <Input type="number" step="0.1" />
          </Form.Item>
        </Col>
        <Col span={4}>
          <Form.Item name={`bmi${suffix}`} label="BMI (auto)">
            <Input readOnly style={{ background: 'var(--color-hover)' }} />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item name={`date${suffix}`} label="Date of Measure">
            <Input type="date" />
          </Form.Item>
        </Col>
      </Row>
      {pairError && (
        <Alert type="error" showIcon message={pairError} style={{ marginTop: 4 }} />
      )}
    </div>
  );
}

export default function HealthLedger() {
  const { t } = useLanguage();
  const [view, setView] = useState('list'); // 'list' or 'detail'
  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [selected, setSelected] = useState(null);
  const [isCertOpen, setIsCertOpen] = useState(false);
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const [isReexamOpen, setIsReexamOpen] = useState(false);
  // R02 design doc (02. プロンプト設計, V01/フリーワード入力有無): tracks whether
  // the *last executed* search had a free word, independent of the form's
  // live value.
  const [lastFreeWord, setLastFreeWord] = useState('');

  const [searchForm] = Form.useForm();
  const [detailForm] = Form.useForm();

  // Tab 4 (Infirmary Usage / 医務室利用状況) native states
  const [tab4Year, setTab4Year] = useState('');
  const [tab4YearMonth, setTab4YearMonth] = useState('');
  const [tab4Date, setTab4Date] = useState('');
  const [tab4Category, setTab4Category] = useState('');
  const [tab4DiseaseName, setTab4DiseaseName] = useState('');
  const [tab4SortOrder, setTab4SortOrder] = useState('降順');
  const [tab4FilteredVisits, setTab4FilteredVisits] = useState([]);
  const [isTab4AddOpen, setIsTab4AddOpen] = useState(false);
  const [isTab4DetailOpen, setIsTab4DetailOpen] = useState(false);
  const [tab4SelectedVisit, setTab4SelectedVisit] = useState(null);
  const [tab4AddForm] = Form.useForm();

  const loadRecords = () => {
    const students = mockDb.getStudents();
    const healthRecords = mockDb.getHealthRecords();

    const joined = students.map((s) => {
      const hr = healthRecords.find((h) => h.studentId === s.id) || {};
      return {
        key: s.id,
        id: s.id,
        lastName: s.lastName,
        firstName: s.firstName,
        lastNameKana: s.lastNameKana,
        firstNameKana: s.firstNameKana,
        departmentCd: s.departmentCd,
        studentClassCd: s.studentClassCd,
        grade: s.grade,
        statusCd: s.statusCd,
        genderCd: s.genderCd,
        birthDate: s.birthDate,
        address: s.address || {},
        guarantor: s.guarantor || {},
        emergencyContact: s.emergencyContact || {},

        // Basic Details / Ledger header (R02 — assumption: blood type/RH/
        // exam date live in the Ledger body, not the shared header; see
        // businessRules/healthManagement.js openQuestions)
        inspectionDate: hr.inspectionDate || hr.date || '2026-04-10',
        bloodType: hr.bloodType || 'A',
        rhFactor: hr.rhFactor || '+',
        anamnesis: hr.anamnesis || '',
        presentSymptoms: hr.presentSymptoms || '',
        handbookStatus: hr.handbookStatus || 'なし',
        physicalDisability: hr.physicalDisability || 'なし',
        reasonableAccommodation: hr.reasonableAccommodation || 'なし',
        specialNotes: hr.specialNotes || 'なし',

        // Vision
        visionResult: hr.visionResult || 'A',
        visionRight: hr.visionRight || '1.2',
        visionLeft: hr.visionLeft || '1.2',
        correctedRight: hr.correctedRight || '',
        correctedLeft: hr.correctedLeft || '',

        // Hearing
        hearingResult: hr.hearingResult || 'A',
        hearingRight1000Init: hr.hearingRight1000Init || '正常',
        hearingRight4000Init: hr.hearingRight4000Init || '正常',
        hearingLeft1000Init: hr.hearingLeft1000Init || '正常',
        hearingLeft4000Init: hr.hearingLeft4000Init || '正常',
        hearingRight1000Re: hr.hearingRight1000Re || '',
        hearingRight4000Re: hr.hearingRight4000Re || '',
        hearingLeft1000Re: hr.hearingLeft1000Re || '',
        hearingLeft4000Re: hr.hearingLeft4000Re || '',

        // Physical measurements
        physicalResult: hr.physicalResult || 'A',
        heightInit: hr.heightInit ?? hr.height ?? 172.5,
        weightInit: hr.weightInit ?? hr.weight ?? 65.0,
        waistInit: hr.waistInit ?? 78.0,
        bmiInit: hr.bmiInit ?? computeBmi(hr.heightInit ?? hr.height ?? 172.5, hr.weightInit ?? hr.weight ?? 65.0),
        dateInit: hr.dateInit || hr.date || '2026-04-10',

        heightRe1: hr.heightRe1 || '',
        weightRe1: hr.weightRe1 || '',
        waistRe1: hr.waistRe1 || '',
        bmiRe1: hr.bmiRe1 || '',
        dateRe1: hr.dateRe1 || '',

        heightRe2: hr.heightRe2 || '',
        weightRe2: hr.weightRe2 || '',
        waistRe2: hr.waistRe2 || '',
        bmiRe2: hr.bmiRe2 || '',
        dateRe2: hr.dateRe2 || '',

        // Urinalysis
        urineResult: hr.urineResult || 'A',
        urineProteinInit: hr.urineProteinInit || '正常',
        urineProteinSignInit: hr.urineProteinSignInit || '-',
        urineUrobilinInit: hr.urineUrobilinInit || '正常',
        urineUrobilinSignInit: hr.urineUrobilinSignInit || '-',
        urineOccultInit: hr.urineOccultInit || '正常',
        urineOccultSignInit: hr.urineOccultSignInit || '-',
        urineSugarInit: hr.urineSugarInit || '正常',
        urineSugarSignInit: hr.urineSugarSignInit || '-',
        urineNotesInit: hr.urineNotesInit || '',
        urineDateInit: hr.urineDateInit || hr.date || '2026-04-10',

        urineProteinRe1: hr.urineProteinRe1 || '',
        urineProteinSignRe1: hr.urineProteinSignRe1 || '',
        urineSugarRe1: hr.urineSugarRe1 || '',
        urineSugarSignRe1: hr.urineSugarSignRe1 || '',
        urineOccultRe1: hr.urineOccultRe1 || '',
        urineOccultSignRe1: hr.urineOccultSignRe1 || '',
        urineNotesRe1: hr.urineNotesRe1 || '',
        urineDateRe1: hr.urineDateRe1 || '',

        // Blood pressure
        bpResult: hr.bpResult || 'A',
        bpSystolicInit: hr.bpSystolicInit ?? 120,
        bpSystolicRankInit: hr.bpSystolicRankInit || '正常',
        bpDiastolicInit: hr.bpDiastolicInit ?? 80,
        bpDiastolicRankInit: hr.bpDiastolicRankInit || '正常',
        bpNotesInit: hr.bpNotesInit || '',
        bpDateInit: hr.bpDateInit || hr.date || '2026-04-10',

        // Chest / ECG / Internal medicine
        chestResult: hr.chestResult || 'A',
        chestNotes: hr.chestNotes || '所見なし',
        chestCategory: hr.chestCategory || '通常',
        chestDate: hr.chestDate || hr.date || '2026-04-10',

        ecgResult: hr.ecgResult || 'A',
        ecgNotes: hr.ecgNotes || '所見なし',
        ecgDate: hr.ecgDate || hr.date || '2026-04-10',

        internalResult: hr.internalResult || 'A',
        internalNotes: hr.internalNotes || '所見なし',
        internalDate: hr.internalDate || hr.date || '2026-04-10',

        remarks: hr.remarks || '',

        // Blood panel (LDL/TG/liver enzymes) — discontinued from FY2023 per
        // the vendor-change rule; still modeled for pre-2023 exam records.
        ldl: hr.ldl || '',
        ldlJudgment: hr.ldlJudgment || 'A',
        tgPost: hr.tgPost || '',
        tgFasting: hr.tgFasting || '',
        tgJudgment: hr.tgJudgment || 'A',
        got: hr.got || '',
        gpt: hr.gpt || '',
        gtp: hr.gtp || hr.ggtp_m || hr.ggtp_w || '',
        gtpJudgmentM: hr.gtpJudgmentM || 'A',
        gtpJudgmentF: hr.gtpJudgmentF || 'A',
        liverJudgment: hr.liverJudgment || 'A',
      };
    });
    const sorted = [...joined].sort(compareByDisplayOrderThenId);
    setRecords(sorted);
    setFiltered(sorted);
  };

  useEffect(() => {
    loadRecords();
  }, []);

  // R02 design doc (02. プロンプト設計, V01/R07/R08): when a free-word value
  // is entered, the report adds two extra columns — ソース (which field the
  // match came from) and フリーワード (the matched text itself).
  const resolveFreeWordSource = (record, freeWord) => {
    if (!freeWord) return null;
    const needle = freeWord.toLowerCase();
    const candidates = [
      { source: 'Student ID (学籍番号)', value: record.id },
      { source: 'Name Kanji (氏名漢字)', value: `${record.lastName}${record.firstName}` },
      { source: 'Name Kana (氏名カナ)', value: `${record.lastNameKana}${record.firstNameKana}` },
    ];
    const hit = candidates.find((c) => c.value && c.value.toLowerCase().includes(needle));
    return hit ? { source: hit.source, freeWord } : { source: null, freeWord };
  };

  const handleSearch = (values) => {
    const list = records.filter((r) => {
      const matchId = !values.studentId || r.id.toLowerCase().includes(values.studentId.toLowerCase());
      const matchDept = !values.department || r.departmentCd === values.department;
      const matchGrade = !values.grade || r.grade === parseInt(values.grade, 10);
      const matchLastKana = !values.lastNameKana || r.lastNameKana.toLowerCase().includes(values.lastNameKana.toLowerCase());
      const matchFirstKana = !values.firstNameKana || r.firstNameKana.toLowerCase().includes(values.firstNameKana.toLowerCase());
      const matchEnrolled = !values.enrolledOnly || r.statusCd === 'active';
      const matchFree = !values.freeWord || (
        r.id.includes(values.freeWord) ||
        `${r.lastName}${r.firstName}`.includes(values.freeWord) ||
        `${r.lastNameKana}${r.firstNameKana}`.includes(values.freeWord)
      );
      return matchId && matchDept && matchGrade && matchLastKana && matchFirstKana && matchEnrolled && matchFree;
    });
    list.sort(compareByDisplayOrderThenId);
    const withSource = values.freeWord
      ? list.map((r) => ({ ...r, _freeWordMatch: resolveFreeWordSource(r, values.freeWord) }))
      : list.map((r) => ({ ...r, _freeWordMatch: null }));
    setFiltered(withSource);
    setLastFreeWord(values.freeWord || '');
  };

  const handleReset = () => {
    searchForm.resetFields();
    setFiltered(records);
    setLastFreeWord('');
  };

  const openDetail = (record) => {
    setSelected(record);
    detailForm.setFieldsValue(record);
    const list = mockDb.getClinicVisits().filter((v) => v.studentId === record.id);
    list.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    setTab4FilteredVisits(list);
    setView('detail');
  };

  const handleSave = (values) => {
    // Height/weight paired-registration validation (R02 CHK_BMI再１身長/体重)
    // across all 3 measurement groups before allowing the save to proceed.
    const pairErrors = [
      validateHeightWeightPair(values.heightInit, values.weightInit) && 'Initial exam',
      validateHeightWeightPair(values.heightRe1, values.weightRe1) && 'Retest 1',
      validateHeightWeightPair(values.heightRe2, values.weightRe2) && 'Retest 2',
    ].filter(Boolean);
    if (pairErrors.length) {
      message.error(`Height and weight must be registered or deleted together (${pairErrors.join(', ')}).`);
      return;
    }
    confirmSave({
      t,
      detail: 'Save changes to this student health record (学生健康管理データ)?',
      onOk: () => doSave(values),
    });
  };

  const doSave = (values) => {
    const updatedHr = {
      studentId: selected.id,
      year: 2026,
      inspectionDate: values.inspectionDate || '2026-04-10',
      date: values.inspectionDate || '2026-04-10',
      bloodType: values.bloodType,
      rhFactor: values.rhFactor,
      anamnesis: values.anamnesis,
      presentSymptoms: values.presentSymptoms,
      handbookStatus: values.handbookStatus,
      physicalDisability: values.physicalDisability,
      reasonableAccommodation: values.reasonableAccommodation,
      specialNotes: values.specialNotes,

      visionResult: values.visionResult,
      visionRight: values.visionRight,
      visionLeft: values.visionLeft,
      correctedRight: values.correctedRight,
      correctedLeft: values.correctedLeft,

      hearingResult: values.hearingResult,
      hearingRight1000Init: values.hearingRight1000Init,
      hearingRight4000Init: values.hearingRight4000Init,
      hearingLeft1000Init: values.hearingLeft1000Init,
      hearingLeft4000Init: values.hearingLeft4000Init,
      hearingRight1000Re: values.hearingRight1000Re,
      hearingRight4000Re: values.hearingRight4000Re,
      hearingLeft1000Re: values.hearingLeft1000Re,
      hearingLeft4000Re: values.hearingLeft4000Re,

      physicalResult: values.physicalResult,
      heightInit: values.heightInit ? parseFloat(values.heightInit) : '',
      weightInit: values.weightInit ? parseFloat(values.weightInit) : '',
      waistInit: values.waistInit ? parseFloat(values.waistInit) : '',
      bmiInit: computeBmi(values.heightInit, values.weightInit),
      dateInit: values.dateInit,

      heightRe1: values.heightRe1 ? parseFloat(values.heightRe1) : '',
      weightRe1: values.weightRe1 ? parseFloat(values.weightRe1) : '',
      waistRe1: values.waistRe1 ? parseFloat(values.waistRe1) : '',
      bmiRe1: computeBmi(values.heightRe1, values.weightRe1),
      dateRe1: values.dateRe1,

      heightRe2: values.heightRe2 ? parseFloat(values.heightRe2) : '',
      weightRe2: values.weightRe2 ? parseFloat(values.weightRe2) : '',
      waistRe2: values.waistRe2 ? parseFloat(values.waistRe2) : '',
      bmiRe2: computeBmi(values.heightRe2, values.weightRe2),
      dateRe2: values.dateRe2,

      urineResult: values.urineResult,
      urineProteinInit: values.urineProteinInit,
      urineProteinSignInit: values.urineProteinSignInit,
      urineUrobilinInit: values.urineUrobilinInit,
      urineUrobilinSignInit: values.urineUrobilinSignInit,
      urineOccultInit: values.urineOccultInit,
      urineOccultSignInit: values.urineOccultSignInit,
      urineSugarInit: values.urineSugarInit,
      urineSugarSignInit: values.urineSugarSignInit,
      urineNotesInit: values.urineNotesInit,
      urineDateInit: values.urineDateInit,

      bpResult: values.bpResult,
      bpSystolicInit: values.bpSystolicInit ? parseInt(values.bpSystolicInit, 10) : '',
      bpSystolicRankInit: values.bpSystolicRankInit,
      bpDiastolicInit: values.bpDiastolicInit ? parseInt(values.bpDiastolicInit, 10) : '',
      bpDiastolicRankInit: values.bpDiastolicRankInit,
      bpNotesInit: values.bpNotesInit,
      bpDateInit: values.bpDateInit,

      chestResult: values.chestResult,
      chestNotes: values.chestNotes,
      chestCategory: values.chestCategory,
      chestDate: values.chestDate,

      ecgResult: values.ecgResult,
      ecgNotes: values.ecgNotes,
      ecgDate: values.ecgDate,

      internalResult: values.internalResult,
      internalNotes: values.internalNotes,
      internalDate: values.internalDate,

      remarks: values.remarks,

      ldl: values.ldl,
      ldlJudgment: values.ldlJudgment,
      tgPost: values.tgPost,
      tgFasting: values.tgFasting,
      tgJudgment: values.tgJudgment,
      got: values.got,
      gpt: values.gpt,
      gtp: values.gtp,
      gtpJudgmentM: values.gtpJudgmentM,
      gtpJudgmentF: values.gtpJudgmentF,
      liverJudgment: values.liverJudgment,
    };

    mockDb.saveHealthRecord(updatedHr);
    loadRecords();
    setView('list');
    message.success('Student health record updated successfully. (学生健康管理データを更新しました。)');
  };

  // ---- List view columns ----
  const listColumns = [
    { title: 'Student ID (学籍番号)', dataIndex: 'id', key: 'id', sorter: (a, b) => a.id.localeCompare(b.id) },
    { title: 'Grade (学年)', dataIndex: 'grade', key: 'grade', render: (val) => `${val}年` },
    { title: 'Name Kana (氏名カナ)', dataIndex: 'lastNameKana', key: 'lastNameKana', render: (_, r) => `${r.lastNameKana} ${r.firstNameKana}` },
    {
      title: 'Name Kanji (氏名漢字)',
      dataIndex: 'lastName',
      key: 'lastName',
      render: (_, r) => (
        <Button type="link" onClick={() => openDetail(r)} style={{ padding: 0, fontWeight: 'bold' }}>
          {r.lastName} {r.firstName}
        </Button>
      ),
    },
    { title: 'Department (学科)', dataIndex: 'departmentCd', key: 'departmentCd', render: (_, r) => resolveDepartmentName(r) },
    ...(lastFreeWord ? [
      { title: 'Source (ソース)', key: 'freeWordSource', render: (_, r) => r._freeWordMatch?.source || <Text type="secondary">—</Text> },
      { title: 'Free Word (フリーワード)', key: 'freeWordValue', render: (_, r) => r._freeWordMatch?.freeWord || '' },
    ] : []),
    {
      title: 'Actions (操作)',
      key: 'actions',
      render: (_, r) => (
        <Space>
          <Button size="small" icon={<PrinterOutlined />} onClick={() => { setSelected(r); setIsCertOpen(true); }}>Certificate (R09)</Button>
        </Space>
      ),
    },
  ];

  // ---- Health Checkup History (R04 inline tab) rows ----
  const getMedicalHistoryRows = () => {
    if (!selected) return [];
    return [
      { key: '2026', date: '2026/03', anamnesis: selected.anamnesis, symptoms: selected.presentSymptoms },
      { key: '2025', date: '2025/03', anamnesis: '', symptoms: '' },
      { key: '2024', date: '2024/03', anamnesis: '', symptoms: '' },
    ];
  };

  const getHearingHistoryRows = () => {
    if (!selected) return [];
    return [
      {
        key: '2026', date: '2026/03',
        hearing: selected.hearingResult === 'A' ? '異常無し' : '所見あり',
        right: selected.hearingRight1000Init === '正常' ? '無' : '有',
        left: selected.hearingLeft1000Init === '正常' ? '無' : '有',
        xray: selected.chestResult === 'A' ? '異常なし' : '所見あり',
        ecg: selected.ecgResult === 'A' ? '異常なし' : '所見あり',
        internal: selected.internalResult === 'A' ? '異常なし' : '所見あり',
      },
      { key: '2025', date: '2025/03', hearing: '異常無し', right: '無', left: '無', xray: '異常なし', ecg: '異常なし', internal: '異常なし' },
      { key: '2024', date: '2024/03', hearing: '異常無し', right: '無', left: '無', xray: '異常なし', ecg: '異常なし', internal: '異常なし' },
    ];
  };

  const getBodyHistoryRows = () => {
    if (!selected) return [];
    const heightVal = parseFloat(selected.heightInit || 160.8);
    const weightVal = parseFloat(selected.weightInit || 75.1);
    const waistVal = parseFloat(selected.waistInit || 92.1);
    return [
      { key: '2026', date: '2026/03', height: heightVal.toFixed(1), weight: weightVal.toFixed(1), bmi: computeBmi(heightVal, weightVal), waist: waistVal.toFixed(1), visionRight: selected.visionRight, visionLeft: selected.visionLeft, correctedRight: selected.correctedRight || '0.9', correctedLeft: selected.correctedLeft || '1.2' },
      { key: '2025', date: '2025/03', height: (heightVal - 1.2).toFixed(1), weight: (weightVal - 2.5).toFixed(1), bmi: computeBmi(heightVal - 1.2, weightVal - 2.5), waist: (waistVal - 1.5).toFixed(1), visionRight: '1.2', visionLeft: '1.2', correctedRight: '0.9', correctedLeft: '1.2' },
      { key: '2024', date: '2024/03', height: (heightVal - 2.8).toFixed(1), weight: (weightVal - 5.0).toFixed(1), bmi: computeBmi(heightVal - 2.8, weightVal - 5.0), waist: (waistVal - 3.0).toFixed(1), visionRight: '1.5', visionLeft: '1.2', correctedRight: '0.9', correctedLeft: '1.2' },
    ];
  };

  // R04 red-flag rules: LDL/TG(post/fast)/GOT/GPT flag on judgment="D";
  // γ-GTP is sex-conditional (male: gtpJudgmentM, female: gtpJudgmentF);
  // urine protein/sugar/urobilin/occult all share ONE urine judgment column
  // in the real spec — this mock keeps per-field signs for display but
  // flags are computed from the shared judgment fields where documented.
  const getBloodHistoryRows = () => {
    if (!selected) return [];
    const examFY = computeExamFiscalYear(selected.inspectionDate);
    const postVendor = isPostVendorChange(examFY);
    return [
      {
        key: '2026', date: '2026/03',
        ldl: postVendor ? '' : selected.ldl,
        tgPost: postVendor ? '' : selected.tgPost,
        tgFasting: postVendor ? '' : selected.tgFasting,
        got: postVendor ? '' : selected.got,
        gpt: postVendor ? '' : selected.gpt,
        gtp: postVendor ? '' : selected.gtp,
        gtpJudgment: selected.genderCd === '2' ? selected.gtpJudgmentF : selected.gtpJudgmentM,
        protein: selected.urineProteinSignInit,
        sugar: selected.urineSugarSignInit,
        urobilin: selected.urineUrobilinSignInit,
        occult: selected.urineOccultSignInit,
        bpSystolic: selected.bpSystolicInit,
        bpDiastolic: selected.bpDiastolicInit,
        urineJudgment: selected.urineResult,
        bpJudgment: selected.bpResult,
        ldlJudgment: selected.ldlJudgment,
        tgJudgment: selected.tgJudgment,
      },
      { key: '2025', date: '2025/03', ldl: '', tgPost: '', tgFasting: '', got: '', gpt: '', gtp: '', protein: '-', sugar: '-', urobilin: '-', occult: '-', bpSystolic: '120', bpDiastolic: '76' },
      { key: '2024', date: '2024/03', ldl: '', tgPost: '', tgFasting: '', got: '', gpt: '', gtp: '', protein: '-', sugar: '-', urobilin: '-', occult: '-', bpSystolic: '118', bpDiastolic: '74' },
    ];
  };

  const tab3MedicalColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date', width: '15%', align: 'center' },
    { title: 'Past Illnesses (既往症)', dataIndex: 'anamnesis', key: 'anamnesis', width: '42.5%' },
    { title: 'Current Symptoms (現症)', dataIndex: 'symptoms', key: 'symptoms', width: '42.5%' },
  ];

  const tab3HearingColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date', align: 'center' },
    { title: 'Hearing (聴覚)', dataIndex: 'hearing', key: 'hearing', align: 'center' },
    { title: 'Right (聴覚右)', dataIndex: 'right', key: 'right', align: 'center' },
    { title: 'Left (聴覚左)', dataIndex: 'left', key: 'left', align: 'center' },
    { title: 'Chest X-Ray (間接X線)', dataIndex: 'xray', key: 'xray', align: 'center' },
    { title: 'ECG (心電図)', dataIndex: 'ecg', key: 'ecg', align: 'center' },
    { title: 'Internal Medicine (内科検診所見)', dataIndex: 'internal', key: 'internal', align: 'center' },
  ];

  const tab3BodyColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date', align: 'center' },
    { title: 'Height (身長)', dataIndex: 'height', key: 'height', align: 'center' },
    { title: 'Weight (体重)', dataIndex: 'weight', key: 'weight', align: 'center' },
    { title: 'BMI', dataIndex: 'bmi', key: 'bmi', align: 'center' },
    { title: 'Waist (腹囲)', dataIndex: 'waist', key: 'waist', align: 'center' },
    { title: 'Unaided R (裸眼右)', dataIndex: 'visionRight', key: 'visionRight', align: 'center', render: (v) => v || '' },
    { title: 'Unaided L (裸眼左)', dataIndex: 'visionLeft', key: 'visionLeft', align: 'center', render: (v) => v || '' },
    { title: 'Corrected R (矯正右)', dataIndex: 'correctedRight', key: 'correctedRight', align: 'center', render: (v) => v || '' },
    { title: 'Corrected L (矯正左)', dataIndex: 'correctedLeft', key: 'correctedLeft', align: 'center', render: (v) => v || '' },
  ];

  const flagStyle = { color: '#c0392b', fontWeight: 'bold' };
  const tab3BloodColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date', align: 'center' },
    { title: <span style={{ color: '#c0392b' }}>LDL (LDLｺﾚｽﾃﾛｰﾙ)</span>, dataIndex: 'ldl', key: 'ldl', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.ldlJudgment) ? flagStyle : undefined}>{v || ''}</span> },
    { title: <span style={{ color: '#d35400' }}>TG Post (中性脂肪 食後)</span>, dataIndex: 'tgPost', key: 'tgPost', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.tgJudgment) ? flagStyle : undefined}>{v || ''}</span> },
    { title: <span style={{ color: '#d35400' }}>TG Fast (中性脂肪 空腹)</span>, dataIndex: 'tgFasting', key: 'tgFasting', align: 'center', render: (v) => v || '' },
    { title: 'GOT', dataIndex: 'got', key: 'got', align: 'center', render: (v) => v || '' },
    { title: 'GPT', dataIndex: 'gpt', key: 'gpt', align: 'center', render: (v) => v || '' },
    { title: 'γ-GTP', dataIndex: 'gtp', key: 'gtp', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.gtpJudgment) ? flagStyle : undefined}>{v || ''}</span> },
    { title: <span style={{ color: '#2980b9' }}>Protein (蛋白値)</span>, dataIndex: 'protein', key: 'protein', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.urineJudgment) ? flagStyle : undefined}>{v}</span> },
    { title: <span style={{ color: '#2980b9' }}>Sugar (糖値)</span>, dataIndex: 'sugar', key: 'sugar', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.urineJudgment) ? flagStyle : undefined}>{v}</span> },
    { title: <span style={{ color: '#2980b9' }}>Urobilin (ｳﾛﾋﾞﾘ値)</span>, dataIndex: 'urobilin', key: 'urobilin', align: 'center' },
    { title: <span style={{ color: '#2980b9' }}>Occult (血潜血値)</span>, dataIndex: 'occult', key: 'occult', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.urineJudgment) ? flagStyle : undefined}>{v}</span> },
    { title: <span style={{ color: '#c0392b' }}>BP Upper (血圧上)</span>, dataIndex: 'bpSystolic', key: 'bpSystolic', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.bpJudgment) ? flagStyle : undefined}>{v}</span> },
    { title: <span style={{ color: '#c0392b' }}>BP Lower (血圧下)</span>, dataIndex: 'bpDiastolic', key: 'bpDiastolic', align: 'center', render: (v, r) => <span style={isAbnormalGrade(r.bpJudgment) ? flagStyle : undefined}>{v}</span> },
  ];

  const handleTab4Search = () => {
    let list = mockDb.getClinicVisits().filter((v) => v.studentId === selected.id);
    if (tab4Year) list = list.filter((v) => v.date.startsWith(tab4Year));
    if (tab4YearMonth) { const ym = tab4YearMonth.replace(/\//g, '-'); list = list.filter((v) => v.date.includes(ym)); }
    if (tab4Date) { const dt = tab4Date.replace(/\//g, '-'); list = list.filter((v) => v.date === dt); }
    if (tab4Category) list = list.filter((v) => v.category.includes(tab4Category));
    if (tab4DiseaseName) list = list.filter((v) => (v.symptom && v.symptom.includes(tab4DiseaseName)) || (v.treatment && v.treatment.includes(tab4DiseaseName)));
    if (tab4SortOrder === '昇順') list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    else list.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    setTab4FilteredVisits(list);
  };

  const handleTab4Clear = () => {
    setTab4Year(''); setTab4YearMonth(''); setTab4Date(''); setTab4Category(''); setTab4DiseaseName(''); setTab4SortOrder('降順');
    const list = mockDb.getClinicVisits().filter((v) => v.studentId === selected.id);
    list.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    setTab4FilteredVisits(list);
  };

  const handleTab4Save = (values) => {
    confirmSave({ t, detail: 'Register this new clinic consultation log for the selected student?', onOk: () => doTab4Save(values) });
  };

  const doTab4Save = (values) => {
    const newVisit = {
      id: `V${Date.now().toString().slice(-4)}`,
      studentId: selected.id,
      date: values.date || new Date().toISOString().slice(0, 10),
      time: values.time || '10:00',
      category: values.category || '内科相談 (Internal Consultation)',
      symptom: values.symptom || '',
      treatment: values.treatment || '',
      docNotes: values.docNotes || '',
    };
    mockDb.saveClinicVisit(newVisit);
    const list = mockDb.getClinicVisits().filter((v) => v.studentId === selected.id);
    list.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    setTab4FilteredVisits(list);
    setIsTab4AddOpen(false);
    tab4AddForm.resetFields();
    message.success('Clinic consultation log saved. (医務室利用状況を登録しました。)');
  };

  const examFiscalYear = selected ? computeExamFiscalYear(selected.inspectionDate) : null;
  const postVendorChange = isPostVendorChange(examFiscalYear);
  const gradeOptions = gradeOptionsFor(examFiscalYear);
  const reexamJudgments = selected ? {
    ldl: selected.ldlJudgment, tgPost: selected.tgJudgment, tgFasting: selected.tgJudgment,
    got: selected.liverJudgment, gpt: selected.liverJudgment,
    gtpM: selected.gtpJudgmentM, gtpW: selected.gtpJudgmentF,
    ecg: selected.ecgResult, chestXray: selected.chestResult,
  } : {};
  const reexamEligible = selected ? isReexamEligible(reexamJudgments) : false;

  return (
    <div>
      {view === 'list' ? (
        <div>
          <div style={{ marginBottom: 24 }}>
            <Title level={3}>Student List (【健康管理センター】学生一覧)</Title>
            <Paragraph>
              Register health checkup results, track measurement history, and issue health-related certificates and notices for regular school diagnostics.
            </Paragraph>
          </div>

          <Row gutter={24}>
            <Col span={7}>
              <Card title="Search Filters (検索条件設定)" bordered={false} className="premium-card">
                <Form form={searchForm} layout="vertical" onFinish={handleSearch} initialValues={{ enrolledOnly: true }}>
                  <Form.Item name="studentId" label="Student ID (学籍番号)">
                    <Input placeholder="例: 20261001" />
                  </Form.Item>
                  <Form.Item name="department" label="Department (学科)">
                    <Select placeholder="All Departments (すべて)">
                      <Option value="">All (すべて)</Option>
                      {Object.entries(DEPARTMENTS).map(([code, name]) => <Option key={code} value={code}>{name}</Option>)}
                    </Select>
                  </Form.Item>
                  <Form.Item name="grade" label="Grade (学年)">
                    <Select placeholder="All Grades (すべて)">
                      <Option value="">All (すべて)</Option>
                      <Option value="1">1st Year (1年)</Option>
                      <Option value="2">2nd Year (2年)</Option>
                      <Option value="3">3rd Year (3年)</Option>
                      <Option value="4">4th Year (4年)</Option>
                    </Select>
                  </Form.Item>
                  <Row gutter={8}>
                    <Col span={12}>
                      <Form.Item name="lastNameKana" label="Last Name Kana (姓カナ)">
                        <Input placeholder="シバサキ" />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item name="firstNameKana" label="First Name Kana (名カナ)">
                        <Input placeholder="カスミ" />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Form.Item name="freeWord" label="Free Word (フリーワード)">
                    <Input placeholder="Name or Reading (名前やふりがな)" />
                  </Form.Item>
                  <Form.Item name="enrolledOnly" valuePropName="checked">
                    <Checkbox>Show Enrolled Only (在籍者のみ表示)</Checkbox>
                  </Form.Item>
                  <Form.Item style={{ margin: 0, textAlign: 'right' }}>
                    <Space>
                      <Button onClick={handleReset}>{t('reset')}</Button>
                      <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>{t('search')}</Button>
                    </Space>
                  </Form.Item>
                </Form>
              </Card>
            </Col>

            <Col span={17}>
              <Card title="Student Registry Ledger (学生台帳一覧)" bordered={false}>
                <Table bordered size="small" columns={listColumns} dataSource={filtered} rowKey="id" pagination={{ pageSize: 10 }} locale={{ emptyText: t('noResults') }} />
              </Card>
            </Col>
          </Row>
        </div>
      ) : (
        <div>
          <div style={{ marginBottom: 16 }}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => setView('list')}>Back to Student List (学生一覧に戻る)</Button>
          </div>

          <div style={{ marginBottom: 16 }}>
            <Title level={3}>Student Health Card Details (【健康管理センター】学生健康管理 R02)</Title>
          </div>

          {/* Shared header component (R02～R09ヘッダー共通) — used identically
              across this Ledger and all print buttons below. */}
          <StudentHealthHeader student={selected} />

          {postVendorChange && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: space.md }}
              message={`Exam fiscal year ${examFiscalYear}: FY2023 vendor-change scale in effect`}
              description="LDL, triglycerides, GOT/GPT, γ-GTP, and urobilin are permanently blank from FY2023 onward (new vendor's feed no longer supplies them). Judgment fields use the new A/B/C/D1/D2/E scale, and abnormal-value flags now fire on D, D1, D2, or E (previously D only)."
            />
          )}

          <Tabs defaultActiveKey="1" type="card" className="premium-tabs" style={{ marginBottom: 24 }}>
            {/* Tab 1: Student Health Management (学生健康管理) — R02 main form */}
            <Tabs.TabPane tab="Student Health Management (学生健康管理)" key="1">
              <Form form={detailForm} layout="vertical" onFinish={handleSave}>
                <Tabs defaultActiveKey="1" type="line" style={{ background: '#fff', padding: 16, borderRadius: 8 }}>
                  <Tabs.TabPane tab="Basic Details (基本情報・既往症等)" key="1-1">
                    <Row gutter={16}>
                      <Col span={8}>
                        <Form.Item name="inspectionDate" label="Inspection Date (検査年月日)" rules={[{ required: true, message: 'Inspection date is required.' }]}>
                          <Input type="date" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="bloodType" label="Blood Type (血液型)">
                          <Select>
                            <Option value="A">Type A (A型)</Option>
                            <Option value="B">Type B (B型)</Option>
                            <Option value="O">Type O (O型)</Option>
                            <Option value="AB">Type AB (AB型)</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="rhFactor" label="RH Factor (RH要因)">
                          <Select>
                            <Option value="+">Rh+ (陽性)</Option>
                            <Option value="-">Rh- (陰性)</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={16}>
                      <Col span={12}>
                        <Form.Item name="anamnesis" label="Anamnesis/Past Illness (既往症)">
                          <Input.TextArea rows={2} placeholder="Enter relevant anamnesis notes" />
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item name="presentSymptoms" label="Present Symptoms (現症)">
                          <Input.TextArea rows={2} placeholder="Enter present symptom findings" />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={16}>
                      <Col span={6}>
                        <Form.Item name="handbookStatus" label="Disability Handbook (手帳有無)">
                          <Select>
                            <Option value="なし">No (なし)</Option>
                            <Option value="あり">Yes (あり)</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item name="physicalDisability" label="Physical Disability (身体障がいの有無)">
                          <Select>
                            <Option value="なし">No (なし)</Option>
                            <Option value="あり">Yes (あり)</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item name="reasonableAccommodation" label="Accommodations (合理的配慮の有無)">
                          <Select>
                            <Option value="なし">No (なし)</Option>
                            <Option value="あり">Yes (あり)</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item name="specialNotes" label="Life-Threatening Special Notes (命に係わる特記)">
                          <Select>
                            <Option value="なし">No (なし)</Option>
                            <Option value="あり">Yes (あり)</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                    </Row>
                  </Tabs.TabPane>

                  <Tabs.TabPane tab="Vision & Hearing (視力・聴覚)" key="1-2">
                    <Title level={5}>■ Vision Tests (視力検査)</Title>
                    <Row gutter={16}>
                      <Col span={6}><Form.Item name="visionRight" label="Unaided Right (裸眼 視力右)"><Input placeholder="e.g. 1.2" /></Form.Item></Col>
                      <Col span={6}><Form.Item name="visionLeft" label="Unaided Left (裸眼 視力左)"><Input placeholder="e.g. 1.2" /></Form.Item></Col>
                      <Col span={6}><Form.Item name="correctedRight" label="Corrected Right (矯正 視力右)"><Input placeholder="e.g. 1.5" /></Form.Item></Col>
                      <Col span={6}><Form.Item name="correctedLeft" label="Corrected Left (矯正 視力左)"><Input placeholder="e.g. 1.5" /></Form.Item></Col>
                    </Row>
                    <Form.Item name="visionResult" label="Vision Decision (視力 総合判定)">
                      <Select style={{ width: 220 }}>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select>
                    </Form.Item>

                    <Divider />

                    <Title level={5}>■ Auditory Test - Initial (聴覚検査 初診)</Title>
                    <Row gutter={16}>
                      <Col span={6}><Form.Item name="hearingRight1000Init" label="Right 1000Hz (右1000Hz 初)"><Select><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="hearingRight4000Init" label="Right 4000Hz (右4000Hz 初)"><Select><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="hearingLeft1000Init" label="Left 1000Hz (左1000Hz 初)"><Select><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="hearingLeft4000Init" label="Left 4000Hz (左4000Hz 初)"><Select><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                    </Row>

                    <Title level={5}>■ Auditory Test - Recheck 1 (聴覚検査 再検査1)</Title>
                    <Row gutter={16}>
                      <Col span={6}><Form.Item name="hearingRight1000Re" label="Right 1000Hz (右1000Hz 再)"><Select allowClear placeholder="-"><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="hearingRight4000Re" label="Right 4000Hz (右4000Hz 再)"><Select allowClear placeholder="-"><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="hearingLeft1000Re" label="Left 1000Hz (左1000Hz 再)"><Select allowClear placeholder="-"><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="hearingLeft4000Re" label="Left 4000Hz (左4000Hz 再)"><Select allowClear placeholder="-"><Option value="正常">Normal (正常)</Option><Option value="所見あり">Findings (所見あり)</Option></Select></Form.Item></Col>
                    </Row>
                    <Form.Item name="hearingResult" label="Auditory Decision (聴力 総合判定)">
                      <Select style={{ width: 220 }}>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select>
                    </Form.Item>
                  </Tabs.TabPane>

                  <Tabs.TabPane tab="Physical Measurements (身体計測)" key="1-3">
                    <Title level={5}>■ Measurement Entries (計測項目)</Title>
                    <Text type="secondary" style={{ display: 'block', marginBottom: space.sm }}>
                      Height and weight must be registered or deleted together (R02 validation rule) — entering only one triggers an inline error below that row.
                    </Text>
                    <MeasurementRow index={1} label="Initial Measurements (初診記録)" suffix="Init" form={detailForm} />
                    <MeasurementRow index={2} label="Re-examination 1 (再検査 1)" suffix="Re1" form={detailForm} />
                    <MeasurementRow index={3} label="Re-examination 2 (再検査 2)" suffix="Re2" form={detailForm} style={{ marginBottom: 0 }} />
                    <div style={{ marginTop: 16 }}>
                      <Form.Item name="physicalResult" label="Measurements Decision (身体計測 総合判定)">
                        <Select style={{ width: 220 }}>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select>
                      </Form.Item>
                    </div>
                  </Tabs.TabPane>

                  <Tabs.TabPane tab="Urinalysis & Blood Pressure (尿検査・血圧)" key="1-4">
                    <Title level={5}>■ Urinalysis Parameters (尿検査項目)</Title>
                    <Row gutter={16}>
                      <Col span={6}><Form.Item name="urineProteinInit" label="Urine Protein (尿蛋白 初)"><Select><Option value="正常">Normal (正常)</Option><Option value="擬陽性">Trace (擬陽性)</Option><Option value="陽性">Positive (陽性)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="urineProteinSignInit" label="Protein Sign (蛋白符号 初)"><Select><Option value="-">-</Option><Option value="+-">+-</Option><Option value="+">+</Option><Option value="2+">2+</Option><Option value="3+">3+</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="urineSugarInit" label="Urine Glucose (尿糖 初)"><Select><Option value="正常">Normal (正常)</Option><Option value="陽性">Positive (陽性)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="urineSugarSignInit" label="Glucose Sign (尿糖符号 初)"><Select><Option value="-">-</Option><Option value="+">+</Option></Select></Form.Item></Col>
                    </Row>
                    <Row gutter={16}>
                      <Col span={12}><Form.Item name="urineNotesInit" label="Urinalysis Findings (尿初診所見)"><Input placeholder="Enter diagnostic urinalysis notes" /></Form.Item></Col>
                      <Col span={12}><Form.Item name="urineDateInit" label="Test Date (尿検査日 初)"><Input type="date" /></Form.Item></Col>
                    </Row>
                    <Form.Item name="urineResult" label="Urine Decision (尿検査 総合判定)">
                      <Select style={{ width: 220 }}>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select>
                    </Form.Item>

                    <Divider />

                    <Title level={5}>■ Blood Pressure (血圧測定)</Title>
                    <Row gutter={16}>
                      <Col span={6}><Form.Item name="bpSystolicInit" label="BP Upper (血圧上 mmHg)"><Input type="number" /></Form.Item></Col>
                      <Col span={6}><Form.Item name="bpSystolicRankInit" label="Upper Decision"><Select><Option value="正常">Normal (正常)</Option><Option value="高血圧">Hypertensive (高血圧)</Option></Select></Form.Item></Col>
                      <Col span={6}><Form.Item name="bpDiastolicInit" label="BP Lower (血圧下 mmHg)"><Input type="number" /></Form.Item></Col>
                      <Col span={6}><Form.Item name="bpDiastolicRankInit" label="Lower Decision"><Select><Option value="正常">Normal (正常)</Option><Option value="高血圧">Hypertensive (高血圧)</Option></Select></Form.Item></Col>
                    </Row>
                    <Form.Item name="bpResult" label="Blood Pressure Decision (血圧 総合判定)">
                      <Select style={{ width: 220 }}>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select>
                    </Form.Item>
                  </Tabs.TabPane>

                  <Tabs.TabPane tab="Diagnostics (内科・胸部・心電図)" key="1-5">
                    <Title level={5}>■ Chest X-Ray Examination (胸部X線検査)</Title>
                    <Row gutter={16}>
                      <Col span={8}><Form.Item name="chestResult" label="Chest Decision"><Select>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select></Form.Item></Col>
                      <Col span={8}><Form.Item name="chestCategory" label="Chest Category"><Select><Option value="通常">Normal (通常)</Option><Option value="撮影済">Completed (撮影済)</Option><Option value="未撮影">Untested (未撮影)</Option></Select></Form.Item></Col>
                      <Col span={8}><Form.Item name="chestDate" label="Test Date"><Input type="date" /></Form.Item></Col>
                    </Row>
                    <Form.Item name="chestNotes" label="Chest Findings (胸部所見)"><Input placeholder="Enter chest X-Ray findings" /></Form.Item>

                    <Divider />

                    <Title level={5}>■ ECG / Electrocardiogram (心電図検査)</Title>
                    <Row gutter={16}>
                      <Col span={12}><Form.Item name="ecgResult" label="ECG Decision"><Select>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select></Form.Item></Col>
                      <Col span={12}><Form.Item name="ecgDate" label="Test Date"><Input type="date" /></Form.Item></Col>
                    </Row>
                    <Form.Item name="ecgNotes" label="ECG Findings (心電図所見)"><Input placeholder="Enter ECG abnormalities" /></Form.Item>

                    <Divider />

                    <Title level={5}>■ Internal Medicine Diagnostics (内科初診)</Title>
                    <Row gutter={16}>
                      <Col span={12}><Form.Item name="internalResult" label="Internal Decision"><Select>{gradeOptions.map((g) => <Option key={g.value} value={g.value}>{g.label}</Option>)}</Select></Form.Item></Col>
                      <Col span={12}><Form.Item name="internalDate" label="Examination Date"><Input type="date" /></Form.Item></Col>
                    </Row>
                    <Form.Item name="internalNotes" label="Internal Findings (内科所見)"><Input placeholder="Enter stethoscope/auscultation details" /></Form.Item>

                    <Divider />

                    {!postVendorChange && (
                      <>
                        <Title level={5}>■ Blood Panel (血液検査) — discontinued from FY2023</Title>
                        <Row gutter={16}>
                          <Col span={8}><Form.Item name="ldl" label="LDL Cholesterol (LDLコレステロール)"><Input /></Form.Item></Col>
                          <Col span={8}><Form.Item name="tgPost" label="Triglycerides, post-meal (中性脂肪 食後)"><Input /></Form.Item></Col>
                          <Col span={8}><Form.Item name="tgFasting" label="Triglycerides, fasting (中性脂肪 空腹)"><Input /></Form.Item></Col>
                        </Row>
                        <Row gutter={16}>
                          <Col span={8}><Form.Item name="got" label="GOT"><Input /></Form.Item></Col>
                          <Col span={8}><Form.Item name="gpt" label="GPT"><Input /></Form.Item></Col>
                          <Col span={8}><Form.Item name="gtp" label="γ-GTP"><Input /></Form.Item></Col>
                        </Row>
                        <Divider />
                      </>
                    )}

                    <Form.Item name="remarks" label="Overall Clinical Remarks (総合備考)">
                      <Input.TextArea rows={3} placeholder="Enter general comments, special accommodations, or overall findings" />
                    </Form.Item>
                  </Tabs.TabPane>
                </Tabs>

                <div style={{ marginTop: 24, padding: '16px 24px', background: '#fff', border: '1px solid #f0f0f0', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Button icon={<PrinterOutlined />} onClick={() => setIsResultsOpen(true)}>Results Notification (結果通知書 R07)</Button>
                    <Button icon={<AlertOutlined />} onClick={() => setIsReexamOpen(true)} disabled={!reexamEligible} title={!reexamEligible ? 'Not eligible: no field carries grade D on the first-round exam' : undefined}>
                      Re-exam Notice (再検査のお知らせ R08)
                    </Button>
                    <Button icon={<FileTextOutlined />} onClick={() => setIsCertOpen(true)}>Certificate (健康診断証明書 R09)</Button>
                  </Space>
                  <Space>
                    <Button onClick={() => setView('list')}>{t('cancel')}</Button>
                    <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>{t('save')} (健康状態保存)</Button>
                  </Space>
                </div>
              </Form>
            </Tabs.TabPane>

            {/* Tab 2: Student Card (学生カード) */}
            <Tabs.TabPane tab="Student Card (学生カード)" key="2">
              <SectionCard noMargin bodyStyle={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Meiryo, "MS PGothic", sans-serif' }}>
                <div style={{ marginBottom: 20 }}>
                  <SectionHeaderBar>学生現住所 (Student Current Address)</SectionHeaderBar>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, border: '1px solid #d9d9d9' }}>
                    <tbody>
                      <tr>
                        <th style={thStyle}>郵便番号 (Postal Code)</th>
                        <td style={tdStyle}>{selected?.address?.postalCode || '270-1431'}</td>
                        <th style={thStyle}>都道府県 (Prefecture)</th>
                        <td style={tdStyle}>{selected?.address?.prefecture || '千葉県'}</td>
                      </tr>
                      <tr>
                        <th style={thStyle}>電話番号 (Phone Number)</th>
                        <td style={tdStyle}>{selected?.address?.phone || '047-492-4669'}</td>
                        <th style={thStyle}>市区町村 (City/District)</th>
                        <td style={tdStyle}>{selected?.address?.city || '白井市'}</td>
                      </tr>
                      <tr>
                        <th style={thStyle}>住所 (Street)</th>
                        <td style={tdStyle} colSpan={3}>{selected?.address?.street || '根 342-144'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <SectionHeaderBar>緊急連絡先 (Emergency Contact)</SectionHeaderBar>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, border: '1px solid #d9d9d9' }}>
                    <tbody>
                      <tr>
                        <th style={thStyle}>氏名 (Name)</th>
                        <td style={tdStyle}>{selected?.emergencyContact?.name || '—'}</td>
                        <th style={thStyle}>関係 (Relation)</th>
                        <td style={tdStyle}>{selected?.emergencyContact?.relation || '—'}</td>
                      </tr>
                      <tr>
                        <th style={thStyle}>電話番号 (Phone)</th>
                        <td style={tdStyle} colSpan={3}>{selected?.emergencyContact?.phone || '—'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <SectionHeaderBar>正保証人 (Primary Guarantor)</SectionHeaderBar>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, border: '1px solid #d9d9d9' }}>
                    <tbody>
                      <tr>
                        <th style={thStyle}>氏名 (Name)</th>
                        <td style={tdStyle}>{selected?.guarantor?.lastName} {selected?.guarantor?.firstName}</td>
                        <th style={thStyle}>続柄 (Relation)</th>
                        <td style={tdStyle}>{selected?.guarantor?.relation || '—'}</td>
                      </tr>
                      <tr>
                        <th style={thStyle}>住所 (Address)</th>
                        <td style={tdStyle} colSpan={3}>{selected?.guarantor?.prefecture} {selected?.guarantor?.city} {selected?.guarantor?.street}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </SectionCard>
            </Tabs.TabPane>

            {/* Tab 3: Health Checkup History (健診履歴, R04) — per healthLogic
                comments, R04's own drill-through/button tables are empty in
                the source, so this is an inline tab rather than a route. */}
            <Tabs.TabPane tab="Health Checkup History (健診履歴 R04)" key="3">
              <HistoryTable title="Medical History / Anamnesis (既往歴等)" dataSource={getMedicalHistoryRows()} columns={tab3MedicalColumns} />
              <HistoryTable title="Hearing & Diagnostics (聴覚等)" dataSource={getHearingHistoryRows()} columns={tab3HearingColumns} scroll={{ x: 'max-content' }} />
              <HistoryTable title="Body Measurements (身体測定等)" dataSource={getBodyHistoryRows()} columns={tab3BodyColumns} scroll={{ x: 'max-content' }} />
              <HistoryTable title="Blood Test & Urinalysis/BP Results (血液検査結果等)" dataSource={getBloodHistoryRows()} columns={tab3BloodColumns} scroll={{ x: 'max-content' }} style={{ marginBottom: 0 }} />
            </Tabs.TabPane>

            {/* Tab 4: Infirmary Usage Status (医務室利用状況) */}
            <Tabs.TabPane tab="Infirmary Usage Status (医務室利用状況)" key="4">
              <SectionCard title="Medical Office Usage Logs (【健康管理センター】医務室利用状況一覧)" noMargin bodyStyle={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Meiryo, "MS PGothic", sans-serif' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-hover)', fontSize: '11px', marginBottom: '16px' }}>
                  <tbody>
                    <tr>
                      <td style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)', padding: '4px 6px', fontWeight: 'bold', color: 'var(--color-primary)', width: '10%' }}>Academic Year (年度)</td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px', width: '20%' }}>
                        <input type="text" value={tab4Year} onChange={(e) => setTab4Year(e.target.value)} style={{ border: '1px solid var(--color-border)', borderRadius: radius.sm, width: '160px', height: '18px', padding: '1px 3px', boxSizing: 'border-box' }} />
                      </td>
                      <td style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)', padding: '4px 6px', fontWeight: 'bold', color: 'var(--color-primary)', width: '8%' }}>Category (分類)</td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px', width: '22%' }}>
                        <select value={tab4Category} onChange={(e) => setTab4Category(e.target.value)} style={{ border: '1px solid var(--color-border)', borderRadius: radius.sm, width: '160px', height: '20px', padding: '1px', boxSizing: 'border-box' }}>
                          <option value="">Select (選択)</option>
                          <option value="血圧検尿身体測定">BP/Urine/Physical (血圧検尿身体測定)</option>
                          <option value="内科相談">Internal Consult (内科相談)</option>
                          <option value="応急処置">First Aid (応急処置)</option>
                        </select>
                      </td>
                      <td style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)', padding: '4px 6px', fontWeight: 'bold', color: 'var(--color-primary)', width: '10%' }}>Sort Order (ソート順)</td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px', width: '30%' }}>
                        <select value={tab4SortOrder} onChange={(e) => setTab4SortOrder(e.target.value)} style={{ border: '1px solid var(--color-border)', borderRadius: radius.sm, width: '160px', height: '20px', padding: '1px', boxSizing: 'border-box' }}>
                          <option value="降順">Date Descending (日時（降順）)</option>
                          <option value="昇順">Date Ascending (日時（昇順）)</option>
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)', padding: '4px 6px', fontWeight: 'bold', color: 'var(--color-primary)' }}>Year/Month (年月)</td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px' }}>
                        <input type="text" value={tab4YearMonth} onChange={(e) => setTab4YearMonth(e.target.value)} style={{ border: '1px solid var(--color-border)', borderRadius: radius.sm, width: '160px', height: '18px', padding: '1px 3px', boxSizing: 'border-box' }} />
                      </td>
                      <td style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)', padding: '4px 6px', fontWeight: 'bold', color: 'var(--color-primary)' }}>Disease Name (病名)</td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px' }} colSpan={3}>
                        <input type="text" value={tab4DiseaseName} onChange={(e) => setTab4DiseaseName(e.target.value)} style={{ border: '1px solid var(--color-border)', borderRadius: radius.sm, width: '280px', height: '18px', padding: '1px 3px', boxSizing: 'border-box' }} />
                      </td>
                    </tr>
                    <tr>
                      <td style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)', padding: '4px 6px', fontWeight: 'bold', color: 'var(--color-primary)' }}>Date (年月日)</td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px' }}>
                        <input type="text" value={tab4Date} onChange={(e) => setTab4Date(e.target.value)} style={{ border: '1px solid var(--color-border)', borderRadius: radius.sm, width: '160px', height: '18px', padding: '1px 3px', boxSizing: 'border-box' }} />
                      </td>
                      <td style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)', padding: '4px 6px', fontWeight: 'bold', color: 'var(--color-primary)' }}>Student ID (学籍番号)</td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px' }}>
                        <input type="text" value={selected?.id} disabled style={{ border: '1px solid var(--color-border)', borderRadius: radius.sm, width: '160px', height: '18px', padding: '1px 3px', boxSizing: 'border-box', background: 'var(--color-disabled)', cursor: 'not-allowed' }} />
                      </td>
                      <td style={{ border: '1px solid var(--color-border)', padding: '4px 6px' }} colSpan={2}>
                        <button onClick={handleTab4Search} style={btnPrimaryStyle}>Search (検索)</button>
                        <button onClick={handleTab4Clear} style={btnDefaultStyle}>Clear (クリア)</button>
                        <button onClick={() => setIsTab4AddOpen(true)} style={btnPrimaryStyle}>Add (追加)</button>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid var(--color-border)', fontSize: '11px', marginTop: '12px' }}>
                  <thead>
                    <tr style={{ background: 'var(--color-hover)' }}>
                      <th style={thHeadStyle}>Date (日付)</th>
                      <th style={thHeadStyle}>Time (時間)</th>
                      <th style={thHeadStyle}>Student ID (学籍番号)</th>
                      <th style={{ ...thHeadStyle, textAlign: 'left' }}>Name (氏名)</th>
                      <th style={{ ...thHeadStyle, textAlign: 'left' }}>Category (分類)</th>
                      <th style={{ ...thHeadStyle, textAlign: 'left' }}>Disease Name (病名)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tab4FilteredVisits.map((v) => (
                      <tr key={v.id} style={{ background: '#fff' }}>
                        <td style={tdCenterStyle}>
                          <a href="#" onClick={(e) => { e.preventDefault(); setTab4SelectedVisit(v); setIsTab4DetailOpen(true); }} style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>
                            {v.date ? v.date.replace(/-/g, '/') : ''}
                          </a>
                        </td>
                        <td style={tdCenterStyle}>{v.time || '-'}</td>
                        <td style={tdCenterStyle}>{v.studentId}</td>
                        <td style={{ border: '1px solid var(--color-border)', padding: '6px 8px' }}>{selected ? `${selected.lastName} ${selected.firstName}` : ''}</td>
                        <td style={{ border: '1px solid var(--color-border)', padding: '6px 8px' }}>{v.category ? v.category.split(' ')[0] : '-'}</td>
                        <td style={{ border: '1px solid var(--color-border)', padding: '6px 8px' }}>{v.symptom || v.treatment || '-'}</td>
                      </tr>
                    ))}
                    {tab4FilteredVisits.length === 0 && (
                      <tr><td colSpan={6} style={{ border: '1px solid var(--color-border)', padding: '12px', textAlign: 'center', color: 'var(--color-disabled)' }}>{t('noResults')}</td></tr>
                    )}
                  </tbody>
                </table>
              </SectionCard>
            </Tabs.TabPane>
          </Tabs>
        </div>
      )}

      <HealthResultsNotificationModal open={isResultsOpen} onClose={() => setIsResultsOpen(false)} student={selected} healthRecord={selected} />
      <ReexamNoticeModal open={isReexamOpen} onClose={() => setIsReexamOpen(false)} student={selected} judgments={reexamJudgments} findings={{ ecgFinding: selected?.ecgNotes, chestXrayFinding: selected?.chestNotes }} />
      <HealthCertificateModal open={isCertOpen} onClose={() => setIsCertOpen(false)} student={selected} healthRecord={selected} />

      {/* Tab 4 detail/add modals */}
      <TabFourModals
        isDetailOpen={isTab4DetailOpen}
        onDetailClose={() => setIsTab4DetailOpen(false)}
        visit={tab4SelectedVisit}
        studentLabel={selected ? `${selected.lastName} ${selected.firstName}` : ''}
        isAddOpen={isTab4AddOpen}
        onAddClose={() => setIsTab4AddOpen(false)}
        addForm={tab4AddForm}
        onAddFinish={handleTab4Save}
        studentId={selected?.id}
      />
    </div>
  );
}

const thStyle = { background: '#fcfcfc', border: '1px solid #d9d9d9', padding: '8px 12px', width: '15%', textAlign: 'left', fontWeight: 'normal', color: '#666' };
const tdStyle = { border: '1px solid #d9d9d9', padding: '8px 12px', width: '35%' };
const thHeadStyle = { border: '1px solid var(--color-border)', padding: '6px 8px', textAlign: 'center', fontWeight: 'normal', color: 'var(--color-accent-dark)' };
const tdCenterStyle = { border: '1px solid var(--color-border)', padding: '6px 8px', textAlign: 'center' };
const btnPrimaryStyle = { backgroundColor: 'var(--color-primary)', color: 'white', border: '1px solid var(--color-primary)', borderRadius: 4, width: '90px', height: '21px', fontSize: '11px', marginRight: '8px', cursor: 'pointer' };
const btnDefaultStyle = { backgroundColor: '#fff', color: 'var(--color-accent-dark)', border: '1px solid var(--color-border)', borderRadius: 4, width: '90px', height: '21px', fontSize: '11px', marginRight: '8px', cursor: 'pointer' };

// Split out to keep the main component body shorter — these two modals are
// pure presentation for Tab 4 (Infirmary Usage), unrelated to the R02/R04/
// R07/R08/R09 business logic above.
function TabFourModals({ isDetailOpen, onDetailClose, visit, studentLabel, isAddOpen, onAddClose, addForm, onAddFinish, studentId }) {
  return (
    <>
      <Modal title="Consultation Details (医務室利用状況詳細)" open={isDetailOpen} onCancel={onDetailClose} footer={[<Button key="close" onClick={onDetailClose}>Close (閉じる)</Button>]}>
        {visit && (
          <div style={{ fontSize: '12px', lineHeight: 1.8 }}>
            <Row gutter={16} style={{ marginBottom: 12 }}>
              <Col span={12}><strong>Date (日付):</strong> {visit.date}</Col>
              <Col span={12}><strong>Time (時間):</strong> {visit.time}</Col>
            </Row>
            <Row gutter={16} style={{ marginBottom: 12 }}>
              <Col span={12}><strong>Student ID (学籍番号):</strong> {visit.studentId}</Col>
              <Col span={12}><strong>Name (氏名):</strong> {studentLabel}</Col>
            </Row>
            <div style={{ marginBottom: 12 }}><strong>Category (分類):</strong><div>{visit.category}</div></div>
            <div style={{ marginBottom: 12 }}><strong>Symptom/Disease (病名・症状):</strong><div style={{ background: 'var(--color-hover)', padding: 8, border: '1px solid var(--color-border)' }}>{visit.symptom || 'None'}</div></div>
            <div style={{ marginBottom: 12 }}><strong>Treatment Administered (処置内容):</strong><div style={{ background: 'var(--color-hover)', padding: 8, border: '1px solid var(--color-border)' }}>{visit.treatment || 'None'}</div></div>
            {visit.docNotes && <div><strong>Doctor Notes (医師所見):</strong><div style={{ background: '#fffbe6', padding: 8, border: '1px solid #ffe58f' }}>{visit.docNotes}</div></div>}
          </div>
        )}
      </Modal>

      <Modal title="Add Visitation Log (医務室利用状況新規登録)" open={isAddOpen} onCancel={onAddClose} footer={null}>
        <Form form={addForm} onFinish={onAddFinish} layout="vertical">
          <Row gutter={16}>
            <Col span={12}><Form.Item name="studentId" label="Student ID (学籍番号)" initialValue={studentId}><Input disabled /></Form.Item></Col>
            <Col span={12}><Form.Item name="date" label="Visit Date (利用日)" initialValue={new Date().toISOString().slice(0, 10)} rules={[{ required: true, message: 'Visit date is required.' }]}><Input type="date" /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="time" label="Time of Visit (利用時間)" initialValue={new Date().toTimeString().slice(0, 5)} rules={[{ required: true, message: 'Visit time is required.' }]}><Input placeholder="e.g. 10:30" /></Form.Item></Col>
            <Col span={12}>
              <Form.Item name="category" label="Category (分類)" initialValue="血圧検尿身体測定">
                <Select>
                  <Select.Option value="血圧検尿身体測定">血圧検尿身体測定 (BP/Urine/Physical)</Select.Option>
                  <Select.Option value="内科相談">内科相談 (Internal Consult)</Select.Option>
                  <Select.Option value="応急処置">応急処置 (First Aid/Treatment)</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="symptom" label="Disease Name / Symptoms (病名・症状)" rules={[{ required: true, message: 'Disease name / symptoms are required.' }]}><Input placeholder="e.g. 尿検査（未提出➡異常なし）" /></Form.Item>
          <Form.Item name="treatment" label="Treatment Given (処置内容)" rules={[{ required: true, message: 'Treatment details are required.' }]}><Input placeholder="e.g. 経過観察、水分補給" /></Form.Item>
          <Form.Item name="docNotes" label="Doctor Findings (医師所見・備考)"><Input.TextArea rows={2} placeholder="Optional physician remarks" /></Form.Item>
          <Form.Item style={{ textAlign: 'right', margin: 0 }}>
            <Space>
              <Button onClick={onAddClose}>Cancel</Button>
              <Button type="primary" htmlType="submit">Save (登録)</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
