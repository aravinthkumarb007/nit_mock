import React, { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Form, Input, Select, DatePicker, Space,
  Modal, message, Row, Col, Tag
} from 'antd';
import {
  SearchOutlined, PlusOutlined, EditOutlined,
  DeleteOutlined, ClearOutlined
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmDelete } from '../../utils/confirm';

const { Option } = Select;

const POSITIONS = [
  'Captain (部長)',
  'Vice-Captain (副部長)',
  'Secretary (書記)',
  'Treasurer (会計)',
  'Member (一般)',
];

const DEPARTMENTS = [
  { value: 'M', label: 'Mechanical Engineering (機械工学科)' },
  { value: 'E', label: 'Electrical & Electronic Engineering (電気電子工学科)' },
  { value: 'I', label: 'Information Engineering (情報工学科)' },
  { value: 'A', label: 'Advanced Engineering (専攻科)' },
];

const cognosStyle = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Meiryo, "MS PGothic", sans-serif',
  fontSize: 13,
};

// R222 — Club Member Registration / Update (クラブ員登録・更新)
export default function ClubsMembers() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [clubOptions, setClubOptions] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null); // null = new
  const [pendingValues, setPendingValues] = useState(null);
  const [searchForm] = Form.useForm();
  const [editForm] = Form.useForm();

  const loadData = useCallback(() => {
    const allMembers = mockDb.getClubMembers();
    setMembers(allMembers);
    setFiltered(allMembers);
    const clubs = mockDb.getClubMasters();
    setClubOptions(clubs.map(c => ({ value: c.clubCode, label: `${c.clubCode} — ${c.clubName}` })));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Module 5 report (screenBehavior — R223 drill-throughs): consume route
  // state sent by ClubsRoster.jsx's Student-ID drill-through
  // (editMemberId) and page-level Add button (openAdd), then clear the
  // state so returning to this screen later (e.g. via browser back) doesn't
  // re-trigger the modal.
  useEffect(() => {
    if (!location.state) return;
    if (location.state.editMemberId) {
      const target = mockDb.getClubMembers().find(m => m.id === location.state.editMemberId);
      if (target) openEdit(target);
      else message.warning('Member record not found.');
    } else if (location.state.openAdd) {
      openAdd();
    }
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // Auto-fill club name when club code is selected in modal
  const handleClubSelect = (clubCode) => {
    const club = mockDb.getClubMasters().find(c => c.clubCode === clubCode);
    if (club) {
      editForm.setFieldValue('clubName', club.clubName);
    }
  };

  // Auto-fill student info when student ID is entered.
  // Module 5 report (fieldRules): grade/department are a one-time snapshot
  // taken at registration — on an edit of an existing membership row, do
  // NOT let this lookup re-sync them to the student's current values (the
  // Select fields are already disabled in that case, but this guard keeps
  // the underlying form state from silently drifting too).
  const handleStudentLookup = () => {
    const sid = editForm.getFieldValue('studentId');
    if (!sid) return;
    const student = mockDb.getStudentById(sid);
    if (student) {
      editForm.setFieldsValue({
        studentName: `${student.lastName} ${student.firstName} (${student.lastNameKana} ${student.firstNameKana})`,
        ...(editTarget ? {} : { department: student.departmentCd, grade: student.grade }),
      });
      message.success('Student record found.');
    } else {
      message.warning('Student ID not found — you may enter details manually.');
    }
  };

  // ── Search ─────────────────────────────────────────────────────────────────
  const handleSearch = (values) => {
    let result = [...members];
    if (values.clubCode) {
      result = result.filter(m => m.clubCode?.toLowerCase().includes(values.clubCode.toLowerCase()));
    }
    if (values.clubName) {
      result = result.filter(m => m.clubName?.toLowerCase().includes(values.clubName.toLowerCase()));
    }
    if (values.academicYear) {
      result = result.filter(m => m.academicYear === values.academicYear);
    }
    if (values.studentId) {
      result = result.filter(m => m.studentId?.includes(values.studentId));
    }
    if (values.studentName) {
      result = result.filter(m => m.studentName?.toLowerCase().includes(values.studentName.toLowerCase()));
    }
    setFiltered(result);
  };

  const handleReset = () => {
    searchForm.resetFields();
    setFiltered(members);
  };

  // ── Add / Edit ─────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditTarget(null);
    editForm.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditTarget(record);
    editForm.setFieldsValue({
      ...record,
      joinDate: record.joinDate ? dayjs(record.joinDate) : null,
      leaveDate: record.leaveDate ? dayjs(record.leaveDate) : null,
    });
    setModalOpen(true);
  };

  // Step 1: validate then show confirmation
  // Module 5 report (fieldRules — "Grade, gender, and academic category on
  // the membership row"): these are a ONE-TIME snapshot copied from the
  // student master at registration time and must never re-sync afterward.
  // On an edit of an existing row, grade/department are rendered read-only
  // (see the modal form below) so the form cannot submit changed values for
  // them in the first place; as a defense-in-depth belt-and-suspenders
  // measure we also force the payload back to editTarget's original values
  // here, in case a disabled AntD field is ever bypassed.
  const handleModalNext = () => {
    editForm.validateFields().then((values) => {
      const payload = {
        ...values,
        joinDate: values.joinDate ? values.joinDate.format('YYYY-MM-DD') : null,
        leaveDate: values.leaveDate ? values.leaveDate.format('YYYY-MM-DD') : null,
      };
      if (editTarget) {
        payload.id = editTarget.id;
        payload.grade = editTarget.grade;
        payload.department = editTarget.department;
      }
      setPendingValues(payload);
      setModalOpen(false);
      setConfirmOpen(true);
    });
  };

  // Step 2: confirmed — persist.
  // NOTE: this screen already shows a bespoke "Input Confirmation" review
  // table (every field) before this handler runs, which is itself the
  // enterprise confirm-before-save step. We still gate the actual mockDb
  // write behind confirmSave() per convention, but keep the detail text
  // short since the review table above already covers specifics.
  //
  // R221 §fieldRules / R222 (Module 5 report): this screen — not
  // ClubsMaster.jsx — is the correct write-owner of the club master's 10
  // member-count columns. On add, increment the new member's grade/gender/
  // total buckets. On edit, if the member's grade changed (the only bucket
  // key that can legitimately differ between the pre-edit record and the
  // post-edit payload, since grade/gender/department are otherwise locked
  // read-only above), decrement the OLD grade's bucket and increment the
  // NEW grade's bucket so the totals stay correct.
  const handleConfirmSave = () => {
    confirmSave({
      t,
      detail: t('saveMemberDetail'),
      onOk: () => {
        const student = mockDb.getStudentById(pendingValues.studentId);
        const genderCd = student?.genderCd;

        if (editTarget) {
          // Edit: adjust old bucket down, new bucket up (no-op if grade
          // and club/year are unchanged, since both deltas land on the
          // same bucket and net to zero via two calls below).
          mockDb.adjustClubHeadcount(editTarget.clubCode, editTarget.academicYear, editTarget.grade, genderCd, -1);
          mockDb.adjustClubHeadcount(pendingValues.clubCode, pendingValues.academicYear, pendingValues.grade, genderCd, +1);
        } else {
          // New registration: increment only.
          mockDb.adjustClubHeadcount(pendingValues.clubCode, pendingValues.academicYear, pendingValues.grade, genderCd, +1);
        }

        mockDb.saveClubMember(pendingValues);
        message.success(editTarget ? 'Member record updated.' : 'New member registered.');
        setConfirmOpen(false);
        setPendingValues(null);
        loadData();
      },
    });
  };

  const handleConfirmBack = () => {
    setConfirmOpen(false);
    setModalOpen(true);
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = (record) => {
    confirmDelete({
      t,
      itemLabel: `${record.studentName} — ${record.clubName}`,
      onOk: () => {
        // R221 §fieldRules / R222: decrement the club master's headcount
        // bucket this member belonged to — mirror of the increment on add.
        const student = mockDb.getStudentById(record.studentId);
        mockDb.adjustClubHeadcount(record.clubCode, record.academicYear, record.grade, student?.genderCd, -1);
        mockDb.deleteClubMember(record.id);
        message.success('Member record deleted.');
        loadData();
      },
    });
  };

  // ── Table columns ──────────────────────────────────────────────────────────
  const columns = [
    {
      title: 'Club Code (クラブコード)',
      dataIndex: 'clubCode',
      key: 'clubCode',
      width: 120,
    },
    {
      title: 'Club Name (クラブ名)',
      dataIndex: 'clubName',
      key: 'clubName',
      width: 200,
    },
    {
      title: 'Academic Year (年度)',
      dataIndex: 'academicYear',
      key: 'academicYear',
      width: 100,
    },
    {
      title: 'Student ID (学籍番号)',
      dataIndex: 'studentId',
      key: 'studentId',
      width: 110,
    },
    {
      title: 'Student Name (氏名)',
      dataIndex: 'studentName',
      key: 'studentName',
      width: 200,
    },
    {
      title: 'Dept. (学科)',
      dataIndex: 'department',
      key: 'department',
      width: 80,
      render: (val) => {
        const colors = { M: 'blue', E: 'orange', I: 'green', A: 'purple' };
        return <Tag color={colors[val] || 'default'}>{val}</Tag>;
      },
    },
    {
      title: 'Grade (学年)',
      dataIndex: 'grade',
      key: 'grade',
      width: 70,
    },
    {
      title: 'Position (役職)',
      dataIndex: 'position',
      key: 'position',
      width: 140,
    },
    {
      title: 'Join Date (加入日)',
      dataIndex: 'joinDate',
      key: 'joinDate',
      width: 100,
    },
    {
      title: 'Leave Date (退部日)',
      dataIndex: 'leaveDate',
      key: 'leaveDate',
      width: 100,
      render: (val) => val || '—',
    },
    {
      title: 'Remarks (備考)',
      dataIndex: 'remarks',
      key: 'remarks',
    },
    {
      title: 'Actions (操作)',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(record)}
            style={{ fontSize: 12 }}
          >
            {t('edit')}
          </Button>
          <Button
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
            style={{ fontSize: 12 }}
          >
            {t('delete')}
          </Button>
        </Space>
      ),
    },
  ];

  // ── Confirmation table rows ────────────────────────────────────────────────
  const confirmRows = pendingValues
    ? [
        { label: 'Club Code (クラブコード)', value: pendingValues.clubCode },
        { label: 'Club Name (クラブ名)', value: pendingValues.clubName },
        { label: 'Academic Year (年度)', value: pendingValues.academicYear },
        { label: 'Student ID (学籍番号)', value: pendingValues.studentId },
        { label: 'Student Name (氏名)', value: pendingValues.studentName },
        { label: 'Department (学科)', value: pendingValues.department },
        { label: 'Grade (学年)', value: pendingValues.grade },
        { label: 'Position (役職)', value: pendingValues.position },
        { label: 'Join Date (加入日)', value: pendingValues.joinDate || '—' },
        { label: 'Leave Date (退部日)', value: pendingValues.leaveDate || '—' },
        { label: 'Remarks (備考)', value: pendingValues.remarks || '—' },
      ]
    : [];

  return (
    <div style={cognosStyle}>
      {/* ── Page Header ── */}
      <div
        style={{
          background: 'var(--color-primary)',
          color: '#fff',
          padding: '6px 12px',
          marginBottom: 12,
          fontWeight: 'bold',
          fontSize: 14,
        }}
      >
        【学内クラブ活動】Club Member Registration / Update (R222)
      </div>

      {/* ── Search Panel ── */}
      <div
        style={{
          border: '1px solid var(--color-border)',
          padding: '10px 14px',
          marginBottom: 12,
          background: 'var(--color-bg-container)',
        }}
      >
        <Form form={searchForm} layout="inline" onFinish={handleSearch}>
          <Form.Item name="clubCode" label={<span style={cognosStyle}>Club Code (クラブコード)</span>}>
            <Input style={{ width: 120, ...cognosStyle }} />
          </Form.Item>
          <Form.Item name="clubName" label={<span style={cognosStyle}>Club Name (クラブ名)</span>}>
            <Input style={{ width: 160, ...cognosStyle }} />
          </Form.Item>
          <Form.Item name="academicYear" label={<span style={cognosStyle}>Academic Year (年度)</span>}>
            <Input style={{ width: 80, ...cognosStyle }} placeholder="2026" />
          </Form.Item>
          <Form.Item name="studentId" label={<span style={cognosStyle}>Student ID (学籍番号)</span>}>
            <Input style={{ width: 110, ...cognosStyle }} />
          </Form.Item>
          <Form.Item name="studentName" label={<span style={cognosStyle}>Student Name (氏名)</span>}>
            <Input style={{ width: 150, ...cognosStyle }} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SearchOutlined />}
                style={{ background: '#1a50a1', borderColor: '#1a50a1', ...cognosStyle }}
              >
                {t('search')}
              </Button>
              <Button icon={<ClearOutlined />} onClick={handleReset} style={cognosStyle}>
                {t('reset')}
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={openAdd}
                style={{ background: '#217645', borderColor: '#217645', ...cognosStyle }}
              >
                {t('add')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </div>

      {/* ── Results Table ── */}
      <div style={{ overflowX: 'auto' }}>
        <Table
          columns={columns}
          dataSource={filtered}
          rowKey="id"
          size="small"
          bordered
          scroll={{ x: 1400 }}
          pagination={{ pageSize: 20, showSizeChanger: false }}
          locale={{ emptyText: t('noResults') }}
          style={cognosStyle}
        />
      </div>

      {/* ── Add / Edit Modal ── */}
      <Modal
        title={
          editTarget
            ? 'Edit Member Record — Update (更新)'
            : 'New Member Registration (新規登録)'
        }
        open={modalOpen}
        onOk={handleModalNext}
        onCancel={() => setModalOpen(false)}
        okText="Next → Confirm (確認へ)"
        cancelText="Cancel (キャンセル)"
        width={640}
        styles={{ body: cognosStyle }}
      >
        <Form form={editForm} layout="vertical" style={cognosStyle}>
          {/* Club selector */}
          <Row gutter={16}>
            <Col span={10}>
              <Form.Item
                name="clubCode"
                label="Club Code (クラブコード)"
                rules={[{ required: true, message: t('clubCodeRequired') }]}
              >
                <Select
                  showSearch
                  placeholder="Select club"
                  style={cognosStyle}
                  onChange={handleClubSelect}
                  optionFilterProp="label"
                  options={clubOptions}
                />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item
                name="clubName"
                label="Club Name (クラブ名)"
                rules={[{ required: true, message: t('clubNameRequired') }]}
              >
                <Input style={cognosStyle} placeholder="Auto-filled from club code" />
              </Form.Item>
            </Col>
          </Row>

          {/* Academic year */}
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="academicYear"
                label="Academic Year (年度)"
                rules={[{ required: true, message: t('targetYearRequired') }]}
                initialValue="2026"
              >
                <Input style={cognosStyle} placeholder="2026" />
              </Form.Item>
            </Col>
          </Row>

          {/* Student lookup */}
          <Row gutter={16} align="bottom">
            <Col span={10}>
              <Form.Item
                name="studentId"
                label="Student ID (学籍番号)"
                rules={[{ required: true, message: t('studentIdRequired') }]}
              >
                <Input style={cognosStyle} placeholder="e.g. 20261001" />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item label=" " colon={false}>
                <Button onClick={handleStudentLookup} style={cognosStyle}>
                  Lookup Student (学生検索)
                </Button>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="studentName"
            label="Student Name (氏名)"
            rules={[{ required: true, message: t('studentNameRequired') }]}
          >
            <Input style={cognosStyle} placeholder="Auto-filled after lookup, or enter manually" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              {/* Module 5 report (fieldRules — "Grade, gender, and academic
                  category on the membership row"): explicitly documented as
                  copied ONCE from the student master at registration time
                  and never re-synced afterward — a deliberate historical
                  snapshot so a past year's roster still shows what
                  department/grade a student held during that specific
                  club-year. Locked read-only when editing an existing row;
                  still editable/auto-populated (via Lookup Student) at
                  initial registration. */}
              <Form.Item name="department" label="Department (学科)">
                <Select style={cognosStyle} placeholder="Select department" allowClear disabled={!!editTarget}>
                  {DEPARTMENTS.map(d => (
                    <Option key={d.value} value={d.value}>{d.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="grade" label="Grade (学年)">
                <Select style={cognosStyle} placeholder="—" allowClear disabled={!!editTarget}>
                  {[1, 2, 3, 4, 5].map(g => (
                    <Option key={g} value={g}>{g}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="position"
                label="Position (役職)"
                initialValue="Member (一般)"
              >
                <Select style={cognosStyle}>
                  {POSITIONS.map(p => (
                    <Option key={p} value={p}>{p}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="joinDate"
                label="Join Date (加入日)"
                rules={[{ required: true, message: t('joinDateRequired') }]}
              >
                <DatePicker style={{ width: '100%', ...cognosStyle }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="leaveDate" label="Leave Date (退部日)">
                <DatePicker style={{ width: '100%', ...cognosStyle }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="remarks" label="Remarks (備考)">
            <Input.TextArea rows={2} style={cognosStyle} />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── Confirmation Modal ── */}
      <Modal
        title="Input Confirmation (入力内容確認)"
        open={confirmOpen}
        onOk={handleConfirmSave}
        onCancel={handleConfirmBack}
        okText="Save (保存)"
        cancelText="← Back (戻る)"
        width={520}
        styles={{ body: cognosStyle }}
      >
        <p style={{ color: '#555', marginBottom: 12 }}>
          Please confirm the details below before saving. (以下の内容で登録します。よろしいですか？)
        </p>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: 13,
            fontFamily: cognosStyle.fontFamily,
          }}
        >
          <tbody>
            {confirmRows.map((row) => (
              <tr key={row.label}>
                <td
                  style={{
                    background: '#d0ddf0',
                    border: '1px solid #b5b8c8',
                    padding: '4px 8px',
                    fontWeight: 'bold',
                    width: '45%',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.label}
                </td>
                <td
                  style={{
                    border: '1px solid #b5b8c8',
                    padding: '4px 8px',
                  }}
                >
                  {row.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Modal>
    </div>
  );
}
