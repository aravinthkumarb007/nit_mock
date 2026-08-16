import React, { useState, useEffect } from 'react';
import { Table, Form, Input, Select, Button, Space, Row, Col, Checkbox, message } from 'antd';
import { SearchOutlined, ClearOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

// R25 (学修支援対応票検索): search screen that drills into the Consultation
// Card (R24). Distinct from R26 (受付票一覧) — this searches the STUDENT
// roster (to find/open a Consultation Card), not the reception-slip log.
export default function ConsultationSearch() {
  const { t } = useLanguage();
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [searchForm] = Form.useForm();
  const navigate = useNavigate();

  useEffect(() => {
    // R25 B01: a blank search returns ALL records (not zero) — same rule
    // family as R207. Show the full roster on initial load.
    setResults(sortByIdAsc(mockDb.getStudents()));
  }, []);

  const sortByIdAsc = (list) => [...list].sort((a, b) => a.id.localeCompare(b.id));

  const handleSearch = (values) => {
    const students = mockDb.getStudents();
    const filtered = students.filter((s) => {
      const matchId = !values.studentId || s.id.includes(values.studentId.trim());
      const matchDept = !values.departmentCd || values.departmentCd === 'all' || s.departmentCd === values.departmentCd;
      const matchGrade = !values.grade || values.grade === 'all' || String(s.grade) === values.grade;
      const matchLastKana = !values.lastNameKana || (s.lastNameKana || '').includes(values.lastNameKana.trim());
      const matchFirstKana = !values.firstNameKana || (s.firstNameKana || '').includes(values.firstNameKana.trim());
      // R25 P06 (在籍者以外): unchecked (default) = enrolled only (在籍F='*');
      // checked = not-enrolled only (在籍F<>'*'). Not a 3-way selector like
      // R207 — R25 has only these 2 states.
      const matchEnrollment = !values.nonEnrolled
        ? s.statusCd === 'active'
        : s.statusCd !== 'active';
      // R25 P07 (対応歴有り): unchecked = no filter applied; checked =
      // only students with at least one counseling-history record.
      const matchHistory = !values.hasHistory
        ? true
        : mockDb.getCounselingHistoryByStudent(s.id).length > 0;

      return matchId && matchDept && matchGrade && matchLastKana && matchFirstKana && matchEnrollment && matchHistory;
    });

    setResults(sortByIdAsc(filtered));
    setSearched(true);
    if (filtered.length === 0) {
      message.warning(t('cs_noResults'));
    }
  };

  const handleClear = () => {
    searchForm.resetFields();
    setResults(sortByIdAsc(mockDb.getStudents()));
    setSearched(false);
  };

  const departments = { M: t('ss_mechanical'), E: t('ss_electrical'), I: t('ss_information') };

  const columns = [
    { title: t('cs_colId'), dataIndex: 'id', key: 'id', sorter: (a, b) => a.id.localeCompare(b.id), defaultSortOrder: 'ascend' },
    { title: t('cs_colGrade'), dataIndex: 'grade', key: 'grade' },
    { title: t('cs_colNameKana'), key: 'nameKana', render: (_, r) => `${r.lastNameKana || ''} ${r.firstNameKana || ''}` },
    {
      title: t('cs_colNameKanji'), key: 'nameKanji',
      render: (_, r) => (
        <a onClick={() => navigate(`/learning-support/card/${r.id}`)}>{r.lastName} {r.firstName}</a>
      ),
    },
    { title: t('cs_colDepartment'), dataIndex: 'departmentCd', key: 'departmentCd', render: (d) => departments[d] || d },
    { title: t('cs_colStatus'), dataIndex: 'statusCd', key: 'statusCd', render: (s) => (s === 'active' ? t('cs_enrolled') : t('cs_notEnrolled')) },
    {
      title: t('cs_colLastContact'), key: 'lastContact',
      render: (_, r) => {
        // R25 R07: latest (max) 対応日付 across all of the student's
        // counseling-history records — not a raw list.
        const hist = mockDb.getCounselingHistoryByStudent(r.id);
        return hist.length > 0 ? hist[0].receiptDate : '—';
      },
    },
  ];

  return (
    <div>
      <PageHeader title={t('cs_title')} subtitle={t('cs_subtitle')} />
      <SectionCard>
        <Form form={searchForm} onFinish={handleSearch} layout="vertical">
          <Row gutter={16}>
            <Col span={5}>
              <Form.Item name="studentId" label={t('cs_studentId')}>
                <Input placeholder="e.g. 20261001" />
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="departmentCd" label={t('cs_department')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('ss_allDepartments')}</Select.Option>
                  <Select.Option value="M">{t('ss_mechanical')}</Select.Option>
                  <Select.Option value="E">{t('ss_electrical')}</Select.Option>
                  <Select.Option value="I">{t('ss_information')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="grade" label={t('cs_grade')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('ss_allGrades')}</Select.Option>
                  <Select.Option value="1">{t('ss_grade1')}</Select.Option>
                  <Select.Option value="2">{t('ss_grade2')}</Select.Option>
                  <Select.Option value="3">{t('ss_grade3')}</Select.Option>
                  <Select.Option value="4">{t('ss_grade4')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="lastNameKana" label={t('cs_lastNameKana')}>
                <Input placeholder="ヤマダ" />
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="firstNameKana" label={t('cs_firstNameKana')}>
                <Input placeholder="タロウ" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16} align="middle">
            <Col span={5}>
              <Form.Item name="nonEnrolled" valuePropName="checked" style={{ marginBottom: 0 }}>
                <Checkbox>{t('cs_nonEnrolled')}</Checkbox>
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="hasHistory" valuePropName="checked" style={{ marginBottom: 0 }}>
                <Checkbox>{t('cs_hasHistory')}</Checkbox>
              </Form.Item>
            </Col>
            <Col span={14} style={{ textAlign: 'right' }}>
              <Space>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>{t('search')}</Button>
                <Button onClick={handleClear} icon={<ClearOutlined />}>{t('reset')}</Button>
              </Space>
            </Col>
          </Row>
        </Form>
      </SectionCard>

      <SectionCard title={searched ? t('cs_resultsTitle', { count: results.length }) : t('cs_allStudentsTitle', { count: results.length })}>
        <Table rowKey="id" columns={columns} dataSource={results} pagination={{ pageSize: 10 }} />
      </SectionCard>
    </div>
  );
}
