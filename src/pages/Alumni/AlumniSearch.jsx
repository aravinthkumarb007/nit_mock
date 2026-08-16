import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Table, Button, Select, Input, Checkbox, Space, Row, Col, Tag, Modal, message } from 'antd';
import { SearchOutlined, ClearOutlined, PlusOutlined, PrinterOutlined, FileExcelOutlined, BookOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { JOB_TITLE_OPTIONS, JOB_TITLE_MAP } from '../Correspondence/correspondenceLogic';

// R235 B03/B04 (校長宛/個人宛タックシール) — same "restore the prior mock's
// client-side print behavior" stand-in used by Correspondence's own
// TackSealModal (see businessRules/correspondence.js's documented rationale
// for why this isn't a rebuild of the real target Cognos report, whose
// design workbook was never supplied). mode: 'principal' addresses the
// label to the school principal; 'individual' addresses it to the named
// teacher.
function TackSealModal({ open, mode, onClose, list, serialNo, excludeInvalid }) {
  const { t } = useLanguage();
  const printRef = useRef(null);
  const filtered = excludeInvalid ? list.filter(a => a.postalCode && a.stopStatus === '発送') : list;

  const doPrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open('', '_blank', 'width=800,height=600');
    win.document.write(`
      <html><head><title>タックシール印刷 (R235)</title>
      <style>
        body { margin: 0; font-family: serif; }
        .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; padding: 12px; }
        .label { border: 1px dashed #999; padding: 12px; min-height: 100px; box-sizing: border-box; font-size: 11px; }
        .postal { font-size: 12px; font-weight: bold; margin-bottom: 4px; }
        .address { margin-bottom: 4px; line-height: 1.4; }
        .name { font-size: 13px; font-weight: bold; text-align: right; margin-top: 10px; }
        .seq { font-size: 9px; color: #555; text-align: right; }
      </style></head><body>${content}</body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const handlePrint = () => {
    confirmPrint({ t, detail: `対象 ${filtered.length} 件のタックシールを印刷します。`, onOk: doPrint });
  };

  return (
    <Modal
      title={<span style={{ color: 'var(--color-primary)', fontWeight: 700 }}>{mode === 'principal' ? '校長宛タックシール印刷 (B03)' : '個人宛タックシール印刷 (B04)'}</span>}
      open={open} onCancel={onClose} width={750}
      footer={<Space><Button icon={<PrinterOutlined />} type="primary" onClick={handlePrint}>{t('print')}</Button><Button onClick={onClose}>{t('close')}</Button></Space>}
    >
      <div style={{ marginBottom: 12, fontSize: 12 }}>対象件数: <strong>{filtered.length}</strong> 件</div>
      <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid #e0e0e0', padding: 8 }}>
        <div ref={printRef} className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
          {filtered.map((a, idx) => (
            <div key={a.id || idx} className="label" style={{ border: '1px dashed #999', padding: 10 }}>
              <div className="postal">〒 {a.postalCode || '___-____'}</div>
              <div className="address">{a.highSchoolPref} {a.city} {a.town} {a.streetNo}</div>
              <div style={{ fontWeight: 'bold' }}>{a.highSchoolName}</div>
              <div className="name" style={{ fontSize: 13, textAlign: 'right', marginTop: 8 }}>
                {mode === 'principal' ? '校長 殿' : `${a.name || '教員'} 様`}
              </div>
              {serialNo && <div className="seq" style={{ fontSize: 9, textAlign: 'right', color: '#666' }}>No. {idx + 1}</div>}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

// R235 P06: fixed 2-value category list (category is NOT freely selectable
// like R231's full 発送分類 dropdown — only the two alumni-teacher codes).
const CATEGORY_OPTIONS = [
  { value: '2', label: '2 高校教員 (High School Teacher)' },
  { value: '22', label: '22 中学校教員 (Junior High Teacher)' },
];

// R235 (【卒業生教員管理】検索・一覧): search screen for graduates who became
// teachers at high/junior-high schools.
//
// REBUILT — the single most significant finding of this pass (see
// businessRules/alumni.js screenBehavior and mockData.js's getAlumniTeachers
// comment): this is NOT a separate record type. R235's own drill-through
// definitions (D01/D02/D07/D09, all pointing at Module 6's R231/R232/R233
// screens) and Module 6's own R231/R232/R233 design docs, read completely
// independently, BOTH confirm alumni-teacher rows are ordinary
// 001_T_日工大通信発送先 (Correspondence dispatch) records with 発送分類CD IN
// (2,22) — the SAME table, not a parallel one. The previous mock
// (Alumni.jsx) stored these in a totally separate `alumni` array with its
// own save/delete functions and a different job-title master than
// Correspondence used for the identical field — this rebuild reads/writes
// mockDb's dispatches array directly (via getAlumniTeachers/
// saveAlumniTeacher) and shares correspondenceLogic.js's JOB_TITLE_OPTIONS,
// so an edit made from either module's UI is immediately visible in both.
export default function AlumniSearch() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [allTeachers, setAllTeachers] = useState([]);
  const [results, setResults] = useState(null); // null = not yet searched

  // P01-P10 search fields.
  const [category, setCategory] = useState('2'); // P06 — required, defaults to 高校教員 per the prior mock's convention
  const [prefFilter, setPrefFilter] = useState(''); // P01
  const [nameFilter, setNameFilter] = useState(''); // P02
  const [deptFilter, setDeptFilter] = useState(''); // P03
  const [showSerial, setShowSerial] = useState(false); // P04 連番
  const [excludeUnprintable, setExcludeUnprintable] = useState(false); // P05
  const [schoolCdFilter, setSchoolCdFilter] = useState(''); // P07
  const [schoolNameFilter, setSchoolNameFilter] = useState(''); // P08
  const [jobTitleFilter, setJobTitleFilter] = useState(''); // P09
  const [alumniOnly, setAlumniOnly] = useState(true); // P10 卒業生在籍校のみ, default CHECKED
  const [tackModal, setTackModal] = useState({ open: false, mode: 'principal' });

  const reload = () => setAllTeachers(mockDb.getAlumniTeachers());
  useEffect(() => { reload(); }, []);

  // R235 filter #1 (03.レポート設計(検索結果) B108): the "卒業生在籍校のみ"
  // (P10) checkbox controls TWO fundamentally different queries, not just an
  // extra AND condition:
  //   unchecked -> show schools with NO alumni teacher on file for the
  //                selected category (ID is null OR 発送分類CD not in (2,22))
  //   checked   -> show the alumni-teacher records themselves, filtered to
  //                the selected category (発送分類CD = PRM_発送分類CD)
  // The PREVIOUS mock's `matchAlumniOnly` implementation ("vals.alumniOnly
  // === false || record has a non-blank name") did not implement the
  // unchecked branch's real meaning at all — it just let every record
  // through unless a name happened to be blank, which is not what "schools
  // WITHOUT an alumni teacher" means. Because the unchecked branch needs the
  // full school master (to find schools with zero matching teacher rows)
  // rather than the teacher list itself, and the real production system
  // still renders it as a school-code/school-name grid, this rebuild
  // implements it against mockDb.getSchoolMasters() while keeping the
  // teacher-columns grid for the checked (default) branch — see
  // runSearchUnchecked() below.
  const runSearchChecked = (list) => {
    let out = list.filter(a => a.classificationCd === category);
    if (prefFilter) out = out.filter(a => (a.highSchoolPref || '').includes(prefFilter));
    if (nameFilter) out = out.filter(a => (a.name || '').includes(nameFilter));
    if (deptFilter) out = out.filter(a => (a.graduationDept || '').includes(deptFilter));
    if (schoolCdFilter) out = out.filter(a => (a.highSchoolCd || '').includes(schoolCdFilter));
    if (schoolNameFilter) out = out.filter(a => (a.highSchoolName || '').includes(schoolNameFilter));
    if (jobTitleFilter) out = out.filter(a => a.jobTitleCd === jobTitleFilter);
    if (excludeUnprintable) out = out.filter(a => !!a.postalCode && a.stopStatus === '発送');
    return out;
  };

  // Schools that have NO alumni-teacher record on file for the selected
  // category — the unchecked-checkbox branch (see comment above).
  const runSearchUnchecked = () => {
    const schools = mockDb.getSchoolMasters();
    const teacherSchoolCds = new Set(allTeachers.filter(a => a.classificationCd === category).map(a => a.highSchoolCd));
    let out = schools.filter(s => !teacherSchoolCds.has(s.cd));
    if (prefFilter) out = out.filter(s => (s.pref || '').includes(prefFilter));
    if (schoolCdFilter) out = out.filter(s => (s.cd || '').includes(schoolCdFilter));
    if (schoolNameFilter) out = out.filter(s => (s.name || '').includes(schoolNameFilter));
    // No name/dept/job-title/postal fields exist on a school-master row —
    // those filters simply don't apply when nothing has matched yet.
    return out.map(s => ({
      id: `school-${s.cd}`, highSchoolCd: s.cd, highSchoolName: s.name, highSchoolPref: s.pref,
      scheduleType: s.schedule, establishment: s.establishment, _isEmptySchoolRow: true,
    }));
  };

  const handleSearch = () => {
    setResults(alumniOnly ? runSearchChecked(allTeachers) : runSearchUnchecked());
  };
  const handleReset = () => {
    setCategory('2');
    setPrefFilter('');
    setNameFilter('');
    setDeptFilter('');
    setShowSerial(false);
    setExcludeUnprintable(false);
    setSchoolCdFilter('');
    setSchoolNameFilter('');
    setJobTitleFilter('');
    setAlumniOnly(true);
    setResults(null);
  };

  const displayList = results !== null ? results : runSearchChecked(allTeachers);

  const handleExcelExport = () => {
    if (displayList.length === 0) {
      message.warning('出力するデータがありません (No data to export)');
      return;
    }
    confirmPrint({
      t,
      detail: `対象 ${displayList.length} 件をEXCEL出力します。よろしいですか？ (Export ${displayList.length} record(s) to Excel?)`,
      onOk: () => {
        const headers = ['県名', '学校CD', '学校名', '定時', '職名', '氏名', '卒業年月', '卒業学科', '〒', '都道府県', '区郡市', '町村字', '丁・地番・番地', 'ｱﾊﾟｰﾄ・ﾏﾝｼｮﾝ等', 'TEL', '備考'];
        const rows = displayList.map(a => [
          a.highSchoolPref || '', a.highSchoolCd || '', a.highSchoolName || '', a.scheduleType || '',
          JOB_TITLE_MAP[a.jobTitleCd] || '', a.name || '', a.graduationYm || '', a.graduationDept || '',
          a.postalCode || '', a.prefecture || '', a.city || '', a.town || '', a.streetNo || '', a.building || '', a.tel || '', a.remarks || '',
        ]);
        const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '卒業生教員一覧');
        XLSX.writeFile(wb, `卒業生教員一覧_${category}.xlsx`);
        message.success('EXCELデータを出力しました (Excel exported successfully)');
      },
    });
  };

  const columns = [
    { title: 'No.', key: 'no', width: 50, render: (_, __, i) => i + 1 },
    { title: '県名 (Prefecture)', dataIndex: 'highSchoolPref', width: 90 },
    {
      title: '学校CD (School Code)',
      dataIndex: 'highSchoolCd',
      width: 110,
      // R235 R4/D08: row-number/school-code drillthrough is only wired when
      // 卒業生有無='有り' (i.e. the checked/alumniOnly branch) per the
      // documented "卒業生切替" variable — school-master-only rows (the
      // unchecked branch) have no per-row teacher record to drill into, so
      // they route straight to the school-master EDIT screen instead.
      render: (cd, r) => cd ? (
        <Button type="link" style={{ padding: 0 }} onClick={() => navigate(`/alumni/schools/${cd}`)}>{cd}</Button>
      ) : '—',
    },
    { title: '学校名 (School Name)', dataIndex: 'highSchoolName', width: 160, ellipsis: true },
    { title: '定時 (Schedule)', dataIndex: 'scheduleType', width: 80 },
    ...(alumniOnly ? [
      { title: '職名 (Job Title)', dataIndex: 'jobTitleCd', width: 100, render: (cd) => JOB_TITLE_MAP[cd] || cd || '—' },
      {
        title: '氏名 (Name)', dataIndex: 'name', width: 130,
        render: (name, r) => (
          <Button type="link" style={{ padding: 0, fontWeight: 600 }} onClick={() => navigate(`/correspondence/edit/${r.id}`)}>{name || '—'}</Button>
        ),
      },
      { title: '卒業年月 (Grad. Year-Month)', dataIndex: 'graduationYm', width: 100, render: (v) => v ? `${v.slice(0, 4)}/${v.slice(4, 6)}` : '—' },
      { title: '卒業学科 (Grad. Dept)', dataIndex: 'graduationDept', width: 130 },
    ] : [
      { title: '設立 (Establishment)', dataIndex: 'establishment', width: 90 },
    ]),
  ];

  return (
    <div>
      <PageHeader
        title={t('alm_title')}
        subtitle={t('alm_subtitle')}
        action={
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/correspondence/new', { state: { classificationCd: category } })}>
              {t('add')}
            </Button>
            <Button icon={<BookOutlined />} onClick={() => navigate('/alumni/schools/new')}>
              {t('alm_schoolMasterTitle')}
            </Button>
          </Space>
        }
      />

      <SectionCard title="Search Conditions (検索条件)">
        <Row gutter={[16, 12]}>
          <Col xs={24} md={6}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>発送分類 (Category) *</div>
            <Select value={category} onChange={setCategory} style={{ width: '100%' }}>
              {CATEGORY_OPTIONS.map(c => <Select.Option key={c.value} value={c.value}>{c.label}</Select.Option>)}
            </Select>
          </Col>
          <Col xs={24} md={6}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>都道府県 (Prefecture)</div>
            <Input placeholder="部分一致 (contains)" value={prefFilter} onChange={(e) => setPrefFilter(e.target.value)} />
          </Col>
          <Col xs={24} md={6}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>卒業生氏名 (Graduate Name)</div>
            <Input placeholder="部分一致 (contains)" value={nameFilter} onChange={(e) => setNameFilter(e.target.value)} disabled={!alumniOnly} />
          </Col>
          <Col xs={24} md={6}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>卒業学科名 (Graduation Dept.)</div>
            <Input placeholder="部分一致 (contains)" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} disabled={!alumniOnly} />
          </Col>

          <Col xs={24} md={6}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>学校CD (School Code)</div>
            <Input placeholder="部分一致 (contains)" value={schoolCdFilter} onChange={(e) => setSchoolCdFilter(e.target.value)} />
          </Col>
          <Col xs={24} md={6}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>学校名 (School Name)</div>
            <Input placeholder="部分一致 (contains)" value={schoolNameFilter} onChange={(e) => setSchoolNameFilter(e.target.value)} />
          </Col>
          <Col xs={24} md={6}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>職名 (Job Title)</div>
            <Select allowClear placeholder="すべて (All)" value={jobTitleFilter || undefined} onChange={(v) => setJobTitleFilter(v || '')} style={{ width: '100%' }} disabled={!alumniOnly}>
              {JOB_TITLE_OPTIONS.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
            </Select>
          </Col>

          <Col xs={24} md={6}>
            <Checkbox checked={showSerial} onChange={(e) => setShowSerial(e.target.checked)}>
              連番 (Show serial number on labels)
            </Checkbox>
          </Col>
          <Col xs={24} md={8}>
            <Checkbox checked={excludeUnprintable} onChange={(e) => setExcludeUnprintable(e.target.checked)} disabled={!alumniOnly}>
              印刷不可除外 (Exclude un-printable)
            </Checkbox>
          </Col>
          <Col xs={24} md={10}>
            <Checkbox checked={alumniOnly} onChange={(e) => setAlumniOnly(e.target.checked)}>
              卒業生在籍校のみ (Alumni-Staffed Schools Only — unchecking shows schools with NO alumni teacher)
            </Checkbox>
          </Col>
        </Row>

        <Row justify="end" style={{ marginTop: 16 }}>
          <Space>
            <Button icon={<ClearOutlined />} onClick={handleReset}>{t('reset')}</Button>
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('search')}</Button>
          </Space>
        </Row>
      </SectionCard>

      <SectionCard
        title={`検索結果 (Results): ${displayList.length} 件`}
        noMargin
        bodyStyle={{ padding: 0 }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '8px 12px' }}>
          <Button size="small" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: '名簿(PDF)を出力します。', onOk: () => window.print() })}>
            名簿印刷 (B01)
          </Button>
          <Button size="small" icon={<FileExcelOutlined />} onClick={handleExcelExport}>EXCEL出力 (B02)</Button>
          <Button size="small" icon={<PrinterOutlined />} onClick={() => setTackModal({ open: true, mode: 'principal' })} disabled={!alumniOnly}>
            校長宛タックシール (B03)
          </Button>
          <Button size="small" icon={<PrinterOutlined />} onClick={() => setTackModal({ open: true, mode: 'individual' })} disabled={!alumniOnly}>
            個人宛タックシール (B04)
          </Button>
        </div>
        <Table
          bordered
          size="small"
          dataSource={displayList}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 15 }}
          scroll={{ x: 900 }}
          locale={{ emptyText: t('noResults') }}
        />
      </SectionCard>

      <TackSealModal
        open={tackModal.open}
        mode={tackModal.mode}
        onClose={() => setTackModal({ ...tackModal, open: false })}
        list={displayList}
        serialNo={showSerial}
        excludeInvalid={excludeUnprintable}
      />
    </div>
  );
}
