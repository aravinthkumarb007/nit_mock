import React, { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Form, Input, Select, DatePicker, Space,
  Modal, message, Row, Col, Tag, Card, Typography, Divider, Alert
} from 'antd';
import {
  SearchOutlined, PlusOutlined, EditOutlined,
  DeleteOutlined, ClearOutlined, TeamOutlined, UserAddOutlined, FilterOutlined, CheckCircleOutlined
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmDelete } from '../../utils/confirm';

const { Option } = Select;
const { Title, Text, Paragraph } = Typography;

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

  const handleClubSelect = (clubCode) => {
    const club = mockDb.getClubMasters().find(c => c.clubCode === clubCode);
    if (club) {
      editForm.setFieldValue('clubName', club.clubName);
    }
  };

  const handleStudentLookup = () => {
    const sid = editForm.getFieldValue('studentId');
    if (!sid) return;
    const student = mockDb.getStudentById(sid);
    if (!student) {
      message.warning('Student ID not found — you may enter details manually.');
      return;
    }

    if (!editTarget) {
      const clubCode = editForm.getFieldValue('clubCode');
      const academicYear = editForm.getFieldValue('academicYear');
      const studentClassCd = student.studentClassCd;

      if (![1, 2, 3].includes(Number(studentClassCd))) {
        message.error(`This student's classification (学生分類CD=${studentClassCd ?? '不明'}) is not eligible for club membership registration. Only undergraduate/graduate students (学生分類CD 1・2・3) can be registered.`);
        editForm.setFieldsValue({ studentName: '' });
        return;
      }

      if (clubCode && academicYear) {
        const existing = mockDb.getClubMembers().find(
          m => m.studentId === sid && m.clubCode === clubCode && m.academicYear === academicYear
        );
        if (existing) {
          message.error(`入会済の会員です。 (This student is already registered as a member of this club for ${academicYear}.)`);
          editForm.setFieldsValue({ studentName: '' });
          return;
        }
      }
    }

    editForm.setFieldsValue({
      studentName: `${student.lastName} ${student.firstName} (${student.lastNameKana} ${student.firstNameKana})`,
      ...(editTarget ? {} : { department: student.departmentCd, grade: student.grade }),
    });
    message.success('Student record found.');
  };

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

  const handleModalNext = () => {
    editForm.validateFields().then((values) => {
      if (!editTarget) {
        const student = mockDb.getStudentById(values.studentId);
        if (student && ![1, 2, 3].includes(Number(student.studentClassCd))) {
          message.error(`This student's classification (学生分類CD=${student.studentClassCd ?? '不明'}) is not eligible for club membership registration.`);
          return;
        }
        const duplicate = mockDb.getClubMembers().find(
          m => m.studentId === values.studentId && m.clubCode === values.clubCode && m.academicYear === values.academicYear
        );
        if (duplicate) {
          message.error(`入会済の会員です。 (This student is already registered as a member of this club for ${values.academicYear}.)`);
          return;
        }
      }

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

  const handleConfirmSave = () => {
    confirmSave({
      t,
      detail: t('saveMemberDetail'),
      onOk: () => {
        const student = mockDb.getStudentById(pendingValues.studentId);
        const genderCd = student?.genderCd;

        if (editTarget) {
          mockDb.adjustClubHeadcount(editTarget.clubCode, editTarget.academicYear, editTarget.grade, genderCd, -1);
          mockDb.adjustClubHeadcount(pendingValues.clubCode, pendingValues.academicYear, pendingValues.grade, genderCd, +1);
        } else {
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

  const handleDelete = (record) => {
    confirmDelete({
      t,
      itemLabel: `${record.studentName} — ${record.clubName}`,
      onOk: () => {
        const student = mockDb.getStudentById(record.studentId);
        mockDb.adjustClubHeadcount(record.clubCode, record.academicYear, record.grade, student?.genderCd, -1);
        mockDb.deleteClubMember(record.id);
        message.success('Member record deleted.');
        loadData();
      },
    });
  };

  const columns = [
    {
      title: 'Club Code (コード)',
      dataIndex: 'clubCode',
      key: 'clubCode',
      width: 120,
      render: (val) => <Text strong style={{ color: '#1677ff' }}>{val}</Text>
    },
    {
      title: 'Club Name (クラブ名)',
      dataIndex: 'clubName',
      key: 'clubName',
      width: 210,
      render: (val) => <Text strong>{val}</Text>
    },
    {
      title: 'Year (年度)',
      dataIndex: 'academicYear',
      key: 'academicYear',
      width: 90,
      align: 'center'
    },
    {
      title: 'Student ID (学籍番号)',
      dataIndex: 'studentId',
      key: 'studentId',
      width: 130,
      render: (val) => <Tag color="blue">{val}</Tag>
    },
    {
      title: 'Student Name (氏名)',
      dataIndex: 'studentName',
      key: 'studentName',
      width: 200,
    },
    {
      title: 'Dept (学科)',
      dataIndex: 'department',
      key: 'department',
      width: 90,
      align: 'center',
      render: (val) => {
        const colors = { M: 'blue', E: 'orange', I: 'green', A: 'purple' };
        return <Tag color={colors[val] || 'default'} style={{ fontWeight: 600 }}>{val}</Tag>;
      },
    },
    {
      title: 'Grade (学年)',
      dataIndex: 'grade',
      key: 'grade',
      width: 80,
      align: 'center',
      render: (val) => <Text strong>{val} Year</Text>
    },
    {
      title: 'Position (役職)',
      dataIndex: 'position',
      key: 'position',
      width: 160,
      render: (val) => {
        const isLeader = val?.includes('Captain') || val?.includes('部長');
        return <Tag color={isLeader ? 'gold' : 'cyan'}>{val}</Tag>;
      }
    },
    {
      title: 'Join Date (加入日)',
      dataIndex: 'joinDate',
      key: 'joinDate',
      width: 110,
    },
    {
      title: 'Leave Date (退部日)',
      dataIndex: 'leaveDate',
      key: 'leaveDate',
      width: 110,
      render: (val) => val ? <Text type="secondary">{val}</Text> : <Tag color="green">Active</Tag>,
    },
    {
      title: 'Remarks (備考)',
      dataIndex: 'remarks',
      key: 'remarks',
    },
    {
      title: 'Actions (操作)',
      key: 'actions',
      width: 140,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size={6}>
          <Button
            size="small"
            type="primary"
            ghost
            icon={<EditOutlined />}
            onClick={() => openEdit(record)}
            style={{ borderRadius: 4 }}
          >
            {t('edit')}
          </Button>
          <Button
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
            style={{ borderRadius: 4 }}
          >
            {t('delete')}
          </Button>
        </Space>
      ),
    },
  ];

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
    <div style={{ maxWidth: 1400, margin: '0 auto', paddingBottom: 40 }}>
      {/* ── Header Banner ── */}
      <div style={{
        background: 'linear-gradient(135deg, #003a8c 0%, #1677ff 100%)',
        borderRadius: 12,
        padding: '20px 24px',
        marginBottom: 24,
        color: '#fff',
        boxShadow: '0 8px 24px rgba(22, 119, 255, 0.2)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Tag color="#ffffff22" style={{ color: '#fff', borderColor: 'transparent', fontWeight: 600 }}>R222</Tag>
            <Text style={{ color: '#e6f4ff', fontSize: 13 }}>{t('cmemb_subtitle')}</Text>
          </div>
          <Title level={3} style={{ color: '#fff', margin: 0, fontWeight: 700 }}>
            <TeamOutlined style={{ marginRight: 10 }} />
            {t('cmemb_title')}
          </Title>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          onClick={openAdd}
          style={{
            background: '#52c41a',
            borderColor: '#52c41a',
            borderRadius: 8,
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(82, 196, 26, 0.4)'
          }}
        >
          {t('cmemb_addMember')}
        </Button>
      </div>

      {/* ── KPI Stats Summary Cards ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', background: '#f6ffed', border: '1px solid #b7eb8f' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>{t('cmemb_totalMembers')}</Text>
            <Title level={3} style={{ margin: '4px 0 0 0', color: '#389e0d' }}>{filtered.length}</Title>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', background: '#e6f4ff', border: '1px solid #91caff' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>{t('cmemb_undergradMembers')}</Text>
            <Title level={3} style={{ margin: '4px 0 0 0', color: '#0958d9' }}>
              {filtered.filter(m => m.department !== 'A').length}
            </Title>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', background: '#fff7e6', border: '1px solid #ffd591' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>{t('cmemb_clubLeaders')}</Text>
            <Title level={3} style={{ margin: '4px 0 0 0', color: '#d46b08' }}>
              {filtered.filter(m => m.position && !m.position.includes('Member')).length}
            </Title>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', background: '#f9f0ff', border: '1px solid #d3adf7' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>{t('cm_targetAcademicYear')}</Text>
            <Title level={3} style={{ margin: '4px 0 0 0', color: '#722ed1' }}>2026</Title>
          </Card>
        </Col>
      </Row>

      {/* ── Desktop Search Grid ── */}
      <Card
        title={
          <Space style={{ fontSize: 15, fontWeight: 600 }}>
            <FilterOutlined style={{ color: '#1677ff' }} />
            {t('cmemb_searchRoster')}
          </Space>
        }
        bordered={false}
        style={{ borderRadius: 12, marginBottom: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}
      >
        <Form form={searchForm} layout="vertical" onFinish={handleSearch}>
          <Row gutter={[16, 8]}>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item name="clubCode" label="Club Code (コード)">
                <Input placeholder="e.g. SP001" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={5}>
              <Form.Item name="clubName" label="Club Name (クラブ名)">
                <Input placeholder="Keyword" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item name="academicYear" label="Academic Year (年度)">
                <Input placeholder="2026" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={5}>
              <Form.Item name="studentId" label="Student ID (学籍番号)">
                <Input placeholder="Student ID" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={6}>
              <Form.Item name="studentName" label="Student Name (氏名)">
                <Input placeholder="Student Name" allowClear />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
            <Button icon={<ClearOutlined />} onClick={handleReset} style={{ borderRadius: 6 }}>
              {t('reset')}
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SearchOutlined />}
              style={{ borderRadius: 6, paddingInline: 24, fontWeight: 600 }}
            >
              {t('search')}
            </Button>
          </div>
        </Form>
      </Card>

      {/* ── Table Results Card ── */}
      <Card
        title={
          <Space>
            <TeamOutlined style={{ color: '#1677ff' }} />
            <span style={{ fontWeight: 600 }}>Roster Records ({filtered.length} entries)</span>
          </Space>
        }
        bordered={false}
        style={{ borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}
      >
        <Table
          columns={columns}
          dataSource={filtered}
          rowKey="id"
          size="middle"
          bordered
          scroll={{ x: 1300 }}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          locale={{ emptyText: t('noResults') }}
        />
      </Card>

      {/* ── Add / Edit Modal ── */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <UserAddOutlined style={{ color: '#1677ff', fontSize: 18 }} />
            <span>{editTarget ? 'Edit Member Record (更新)' : 'New Member Registration (新規登録)'}</span>
          </div>
        }
        open={modalOpen}
        onOk={handleModalNext}
        onCancel={() => setModalOpen(false)}
        okText="Next → Confirm (確認へ)"
        cancelText="Cancel (キャンセル)"
        width={700}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col xs={24} sm={10}>
              <Form.Item
                name="clubCode"
                label="Club Code (クラブコード)"
                rules={[{ required: true, message: t('clubCodeRequired') }]}
              >
                <Select
                  showSearch
                  placeholder="Select club"
                  onChange={handleClubSelect}
                  optionFilterProp="label"
                  options={clubOptions}
                  size="large"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={14}>
              <Form.Item
                name="clubName"
                label="Club Name (クラブ名)"
                rules={[{ required: true, message: t('clubNameRequired') }]}
              >
                <Input placeholder="Auto-filled from club code" size="large" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="academicYear"
                label="Academic Year (年度)"
                rules={[{ required: true, message: t('targetYearRequired') }]}
                initialValue="2026"
              >
                <Input placeholder="2026" />
              </Form.Item>
            </Col>
          </Row>

          <Divider style={{ margin: '12px 0 20px 0' }} />

          <Row gutter={16} align="bottom">
            <Col xs={24} sm={14}>
              <Form.Item
                name="studentId"
                label="Student ID (学籍番号)"
                rules={[{ required: true, message: t('studentIdRequired') }]}
              >
                <Input placeholder="e.g. 20261001" size="large" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item label=" " colon={false}>
                <Button type="primary" ghost onClick={handleStudentLookup} style={{ width: '100%' }} size="large">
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
            <Input placeholder="Auto-filled after lookup, or enter manually" size="large" />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={10}>
              <Form.Item name="department" label="Department (学科)">
                <Select placeholder="Select department" allowClear disabled={!!editTarget}>
                  {DEPARTMENTS.map(d => (
                    <Option key={d.value} value={d.value}>{d.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={12} sm={7}>
              <Form.Item name="grade" label="Grade (学年)">
                <Select placeholder="Select" allowClear disabled={!!editTarget}>
                  {[1, 2, 3, 4, 5].map(g => (
                    <Option key={g} value={g}>{g} Year</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={12} sm={7}>
              <Form.Item
                name="position"
                label="Position (役職)"
                initialValue="Member (一般)"
              >
                <Select>
                  {POSITIONS.map(p => (
                    <Option key={p} value={p}>{p}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="joinDate"
                label="Join Date (加入日)"
                rules={[{ required: true, message: t('joinDateRequired') }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="leaveDate" label="Leave Date (退部日)">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="remarks" label="Remarks (備考)">
            <Input.TextArea rows={2} placeholder="Optional notes" />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── Confirmation Modal ── */}
      <Modal
        title="Input Confirmation (入力内容確認)"
        open={confirmOpen}
        onOk={handleConfirmSave}
        onCancel={handleConfirmBack}
        okText="Save & Complete (保存確定)"
        cancelText="← Back (戻る)"
        width={560}
      >
        <Alert
          message="Please verify the member details before saving."
          type="info"
          showIcon
          style={{ marginBottom: 20 }}
        />
        <Card size="small" style={{ background: '#f8fafc', borderRadius: 8 }}>
          <Row gutter={[16, 12]}>
            {confirmRows.map((row) => (
              <React.Fragment key={row.label}>
                <Col span={10}><Text type="secondary">{row.label}:</Text></Col>
                <Col span={14}><Text strong>{row.value}</Text></Col>
              </React.Fragment>
            ))}
          </Row>
        </Card>
      </Modal>
    </div>
  );
}
