import React, { useMemo, useState } from 'react';
import { Table, Button, Space, Select, Input, Checkbox, Typography, message, Modal } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';
import { PlusOutlined, SaveOutlined, DeleteOutlined, EditOutlined, ArrowLeftOutlined, FileExcelOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  mockDb,
  SCHOLARSHIP_NAME_MASTER,
  IRREGULARITY_FLAG_MASTER,
  TYPE_MASTER,
  LENDING_DIV_MASTER,
  SUPPORT_DIV_DETAIL_MASTER,
  ADOPTION_TYPE_MASTER,
  INTEREST_RATE_MASTER,
  GUARANTEE_MASTER,
  splitScholarshipStudentNo,
} from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { criteriaFromSearchParams, filterScholarships } from './scholarshipSearch';
import { exportScholarshipsToExcel } from './scholarshipExcel';

const { Text } = Typography;

// R228 Note.md §7 — Screen 3 / B06, the editable table (jsGrid-in-HTML in
// the original Cognos design; a plain antd Table here). Shows EXACTLY the
// records the search found — §7's "It has no search box of its own" — so
// this screen only ever reads criteria from the URL, it never lets the user
// change them; going back to Search is the only way to change criteria.
//
// §7.2's most important warning: the primary key is spread across THREE
// columns (学生分類CD + 学籍番号 + 奨学金№), two of which (学生分類CD,
// 学籍番号) are hidden from the visible grid. Every save/delete below
// carries all three explicitly — "Never identify a row by its position on
// screen" — rows are keyed by their own studentClassCd+studentId+
// scholarshipNo triple, not by table index, specifically because deleting
// or adding rows shifts everyone else's index.

const rowKeyOf = (r) => `${r.studentClassCd}|${r.studentId}|${r.scholarshipNo}`;

const emptyRow = () => ({
  isNew: true,
  studentClassCd: null,
  studentId: '',
  scholarshipNo: '',
  studentName: '',
  grade: '',
  statusCd: '',
  departmentCd: '',
  irregularFlag: '',
  internationalStudentF: false,
  combinedUseF: false,
  name: SCHOLARSHIP_NAME_MASTER[1], // first real option after the blank/space sentinel
  guarantee: '',
  type: '',
  lendingDiv: LENDING_DIV_MASTER[1],
  grantSupportDiv: '',
  supportDivDetail: '',
  adoptionType: '',
  interestRate: '',
  lendingAmountChanged: '',
  amount: '',
  additionalAmount: '',
  periodStart: '',
  periodEnd: '',
  lastPayDate: '',
  remarks: '',
});

export default function ScholarshipsUpdate() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);

  const students = useMemo(() => mockDb.getStudents(), []);

  // §7.3: "After every save or delete the screen re-reads from the server.
  // It does not just patch the row on screen." Modeled here by re-running
  // the filter against a freshly-read mockDb snapshot on every reload(),
  // rather than mutating the `rows` array locally after a save/delete.
  const [reloadTick, setReloadTick] = useState(0);
  const rows = useMemo(() => {
    const allScholarships = mockDb.getScholarships ? mockDb.getScholarships() : [];
    const filtered = filterScholarships(allScholarships, students, criteria);
    return filtered.map(r => {
      const student = students.find(s => s.id === r.studentId);
      return {
        ...r,
        studentName: student ? `${student.lastName} ${student.firstName}` : '',
        grade: student?.grade ?? '',
        statusCd: student?.statusCd === 'active' ? '在籍' : '非在籍',
        departmentCd: student?.departmentCd || '',
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, criteria, reloadTick]);

  const [editingKey, setEditingKey] = useState(null);
  const [draftRows, setDraftRows] = useState({}); // rowKey -> in-progress edits
  const [newRows, setNewRows] = useState([]); // freshly-added, not-yet-saved rows

  const reload = () => setReloadTick(t => t + 1);

  const startEdit = (record) => {
    setEditingKey(rowKeyOf(record));
    setDraftRows(prev => ({ ...prev, [rowKeyOf(record)]: { ...record } }));
  };

  const cancelEdit = (record) => {
    setEditingKey(null);
    setDraftRows(prev => {
      const next = { ...prev };
      delete next[rowKeyOf(record)];
      return next;
    });
  };

  const setDraftField = (key, field, val) => {
    setDraftRows(prev => ({ ...prev, [key]: { ...prev[key], [field]: val } }));
  };

  // §7.4 Step 6 / §7.4's "SAVE RULE — THE ONLY ONE IN THE XL": if 学籍番号
  // or 奨学金№ is empty, the edit is undone. This is the ONLY validation
  // rule the doc specifies — deliberately not adding range checks,
  // start-before-end checks, or duplicate checks, since the doc explicitly
  // warns against inventing extra validation the operators don't have today.
  const validateRow = (row) => {
    if (!row.studentId || !row.scholarshipNo) {
      message.error(t('sch_saveRuleError'));
      return false;
    }
    return true;
  };

  const commitSave = (key, row) => {
    if (!validateRow(row)) return;
    confirmSave({
      t,
      detail: t('saveScholarshipRowDetail'),
      onOk: () => {
        mockDb.saveScholarship({
          studentClassCd: row.studentClassCd,
          studentId: row.studentId,
          scholarshipNo: row.scholarshipNo,
          name: row.name,
          guarantee: row.guarantee,
          type: row.type,
          lendingDiv: row.lendingDiv,
          supportDiv: row.grantSupportDiv,
          supportDivDetail: row.supportDivDetail,
          adoptionType: row.adoptionType,
          interestRate: row.interestRate,
          lendingAmountChanged: !!row.lendingAmountChanged,
          amount: row.amount,
          additionalAmount: row.additionalAmount,
          periodStart: row.periodStart,
          periodEnd: row.periodEnd,
          lastPayDate: row.lastPayDate,
          irregularFlag: row.irregularFlag,
          internationalStudentF: !!row.internationalStudentF,
          combinedUseF: !!row.combinedUseF,
          remarks: row.remarks,
          status: 'active',
          date: row.periodStart ? `${row.periodStart.replace('/', '-')}-01` : new Date().toISOString().slice(0, 10),
        });
        setNewRows(prev => prev.filter(r => rowKeyOf(r) !== key));
        setEditingKey(null);
        setDraftRows(prev => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        message.success(t('sch_saveSuccess'));
        reload();
      },
    });
  };

  // §7.5: confirmation is REQUIRED, exact copy, and — critically — NO is
  // the default/focused button so a stray Enter key does not delete the
  // record. AntD's Modal.confirm supports this directly via
  // autoFocusButton: 'cancel'; the shared confirmDelete() helper does not
  // expose that option, so this dialog is built directly here rather than
  // reused, specifically to get this one safety behavior right.
  const handleDelete = (record) => {
    const key = rowKeyOf(record);
    const isUnsavedNew = newRows.some(r => rowKeyOf(r) === key);
    Modal.confirm({
      title: t('sch_deleteConfirmTitle'),
      icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      content: t('sch_deleteConfirmMessage'),
      okText: t('sch_deleteYes'),
      okType: 'danger',
      cancelText: t('sch_deleteNo'),
      autoFocusButton: 'cancel',
      onOk: () => {
        if (!isUnsavedNew) {
          mockDb.deleteScholarship(record.studentClassCd, record.studentId, record.scholarshipNo);
        }
        setNewRows(prev => prev.filter(r => rowKeyOf(r) !== key));
        reload();
        message.success(t('sch_deleteSuccess'));
      },
    });
  };

  // §7.4: click + Add -> a BLANK ROW OPENS IN THE TABLE (not a popup, not
  // another page). Steps 2-4: typing the student number splits it
  // automatically and auto-fills 4 read-only fields once a real student is
  // found.
  const handleAddRow = () => {
    const row = emptyRow();
    setNewRows(prev => [...prev, row]);
    setEditingKey(rowKeyOf(row));
    setDraftRows(prev => ({ ...prev, [rowKeyOf(row)]: row }));
  };

  // §7.4 Step 2-4: typing the student number splits it into studentClassCd
  // + studentId, then auto-fills studentName/grade/statusCd/departmentCd
  // from the matched student record. These 4 fields are READ-ONLY (§7.1
  // R05-R08) — they can only ever come from this lookup, never be typed
  // directly.
  const handleStudentNoChange = (key, raw) => {
    const { studentClassCd, studentId } = splitScholarshipStudentNo(raw);
    const student = students.find(s => s.id === studentId);
    setDraftRows(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        studentClassCd,
        studentId,
        studentName: student ? `${student.lastName} ${student.firstName}` : '',
        grade: student?.grade ?? '',
        statusCd: student?.statusCd === 'active' ? '在籍' : '非在籍',
        departmentCd: student?.departmentCd || '',
      },
    }));
  };

  const handleExport = () => {
    const allScholarships = mockDb.getScholarships ? mockDb.getScholarships() : [];
    const filtered = filterScholarships(allScholarships, students, criteria);
    const filename = exportScholarshipsToExcel(filtered);
    message.success(t('sch_exportSuccess', { filename }));
  };

  const displayRows = [...rows, ...newRows];

  const editableSelect = (record, field, options, width = 90) => {
    const key = rowKeyOf(record);
    const isEditing = editingKey === key;
    const draft = draftRows[key] || record;
    if (!isEditing) return draft[field] || '';
    return (
      <Select value={draft[field] || ''} onChange={v => setDraftField(key, field, v)} style={{ width }}>
        {options.map(o => <Select.Option key={o} value={o === ' ' ? '' : o}>{o === ' ' ? ' ' : o}</Select.Option>)}
      </Select>
    );
  };

  const editableInput = (record, field, width = 90, type = 'text') => {
    const key = rowKeyOf(record);
    const isEditing = editingKey === key;
    const draft = draftRows[key] || record;
    if (!isEditing) return String(draft[field] ?? '');
    return <Input type={type} value={draft[field] ?? ''} onChange={e => setDraftField(key, field, e.target.value)} style={{ width }} />;
  };

  const editableCheckbox = (record, field) => {
    const key = rowKeyOf(record);
    const isEditing = editingKey === key;
    const draft = draftRows[key] || record;
    if (!isEditing) return draft[field] ? '✓' : '';
    return <Checkbox checked={!!draft[field]} onChange={e => setDraftField(key, field, e.target.checked)} />;
  };

  // §7.1: 26 columns defined, 2 hidden (studentClassCd, studentId are the
  // sort keys — but NOTE: unlike the Excel export, studentId (学籍番号) is
  // also the field the operator TYPES to identify/add a row, so it can't be
  // fully hidden here the way it is in the read-only Excel output; shown as
  // the "Student No" column instead, doubling as both the visible ID and
  // the underlying sort key. studentClassCd is the one genuinely hidden
  // column (derived automatically, never shown or typed directly).
  const columns = [
    {
      title: t('sch_colIrregular'), key: 'irregularFlag', width: 100,
      render: (_, r) => editableSelect(r, 'irregularFlag', IRREGULARITY_FLAG_MASTER, 90),
    },
    {
      title: t('sch_colIntl'), key: 'internationalStudentF', width: 70, align: 'center',
      render: (_, r) => editableCheckbox(r, 'internationalStudentF'),
    },
    {
      title: t('sch_colCombined'), key: 'combinedUseF', width: 70, align: 'center',
      render: (_, r) => editableCheckbox(r, 'combinedUseF'),
    },
    {
      title: t('sch_colStudentNo'), key: 'studentId', width: 140,
      render: (_, r) => {
        const key = rowKeyOf(r);
        const isEditing = editingKey === key;
        const draft = draftRows[key] || r;
        if (!isEditing) return draft.studentId || '';
        return (
          <Input
            value={draft.studentId || ''}
            onChange={e => handleStudentNoChange(key, e.target.value)}
            placeholder="1260001"
            style={{ width: 130 }}
          />
        );
      },
    },
    { title: t('sch_colStudentName'), key: 'studentName', width: 130, render: (_, r) => r.studentName },
    { title: t('sch_colGrade'), key: 'grade', width: 60, render: (_, r) => r.grade },
    { title: t('sch_colEnrollment'), key: 'statusCd', width: 80, render: (_, r) => r.statusCd },
    { title: t('sch_colDepartment'), key: 'departmentCd', width: 90, render: (_, r) => r.departmentCd },
    {
      title: t('sch_colScholarshipName'), key: 'name', width: 160,
      render: (_, r) => editableSelect(r, 'name', SCHOLARSHIP_NAME_MASTER, 150),
    },
    {
      title: t('sch_colGuarantee'), key: 'guarantee', width: 80,
      render: (_, r) => editableSelect(r, 'guarantee', GUARANTEE_MASTER, 70),
    },
    {
      title: t('sch_colType'), key: 'type', width: 70,
      render: (_, r) => editableSelect(r, 'type', TYPE_MASTER, 60),
    },
    {
      title: t('sch_colLendingDiv'), key: 'lendingDiv', width: 90,
      render: (_, r) => editableSelect(r, 'lendingDiv', LENDING_DIV_MASTER, 80),
    },
    {
      title: t('sch_colGrantSupportDiv'), key: 'grantSupportDiv', width: 110,
      render: (_, r) => editableInput(r, 'grantSupportDiv', 100),
    },
    {
      title: t('sch_colSupportDivDetail'), key: 'supportDivDetail', width: 100,
      render: (_, r) => editableSelect(r, 'supportDivDetail', SUPPORT_DIV_DETAIL_MASTER, 90),
    },
    {
      title: t('sch_colScholarshipNo'), key: 'scholarshipNo', width: 130,
      render: (_, r) => editableInput(r, 'scholarshipNo', 120),
    },
    {
      title: t('sch_colAdoptionType'), key: 'adoptionType', width: 90,
      render: (_, r) => editableSelect(r, 'adoptionType', ADOPTION_TYPE_MASTER, 80),
    },
    {
      title: t('sch_colInterestRate'), key: 'interestRate', width: 70,
      render: (_, r) => editableSelect(r, 'interestRate', INTEREST_RATE_MASTER, 60),
    },
    {
      title: t('sch_colAmountChanged'), key: 'lendingAmountChanged', width: 90,
      render: (_, r) => editableInput(r, 'lendingAmountChanged', 80),
    },
    {
      title: t('sch_colAmount'), key: 'amount', width: 100,
      render: (_, r) => editableInput(r, 'amount', 90, 'number'),
    },
    {
      title: t('sch_colAdditional'), key: 'additionalAmount', width: 90,
      render: (_, r) => editableInput(r, 'additionalAmount', 80),
    },
    {
      title: t('sch_colPeriodStart'), key: 'periodStart', width: 100,
      render: (_, r) => editableInput(r, 'periodStart', 90),
    },
    {
      title: t('sch_colPeriodEnd'), key: 'periodEnd', width: 100,
      render: (_, r) => editableInput(r, 'periodEnd', 90),
    },
    {
      title: t('sch_colLastPay'), key: 'lastPayDate', width: 110,
      render: (_, r) => editableInput(r, 'lastPayDate', 100),
    },
    {
      title: t('sch_colRemarks'), key: 'remarks', width: 130,
      render: (_, r) => editableInput(r, 'remarks', 120),
    },
    {
      title: t('sch_colActions'), key: 'actions', width: 110, fixed: 'right',
      render: (_, record) => {
        const key = rowKeyOf(record);
        const isEditing = editingKey === key;
        if (isEditing) {
          return (
            <Space>
              <Button size="small" type="primary" icon={<SaveOutlined />} onClick={() => commitSave(key, draftRows[key])} />
              <Button size="small" onClick={() => cancelEdit(record)}>{t('cancel')}</Button>
            </Space>
          );
        }
        return (
          <Space>
            <Button size="small" icon={<EditOutlined />} onClick={() => startEdit(record)} />
            <Button size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)} />
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('sch_updateTitle')}
        subtitle={t('sch_updateSubtitle')}
        action={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/scholarships/search')}>{t('back')}</Button>
            <Button icon={<PlusOutlined />} onClick={handleAddRow}>{t('add')}</Button>
            <Button icon={<FileExcelOutlined />} onClick={handleExport}>{t('export')}</Button>
          </Space>
        }
      />
      <SectionCard noMargin bodyStyle={{ padding: 0 }}>
        <Table
          dataSource={displayRows}
          columns={columns}
          rowKey={rowKeyOf}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 20 }}
          size="small"
          bordered
          locale={{ emptyText: t('noResults') }}
        />
      </SectionCard>
      <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
        {t('sch_keyColumnsNote')}
      </Text>
    </div>
  );
}
