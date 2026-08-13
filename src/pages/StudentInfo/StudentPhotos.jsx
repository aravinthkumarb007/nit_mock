import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Form, Input, Select, Button, Space, Typography, Tag, Divider, message } from 'antd';
import { SearchOutlined, PrinterOutlined, UserOutlined, ClearOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

const { Title } = Typography;

export default function StudentPhotos() {
  const { t } = useLanguage();
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [form] = Form.useForm();

  useEffect(() => {
    setFilteredStudents(mockDb.getStudents());
  }, []);

  const handleSearch = (values) => {
    const list = mockDb.getStudents().filter(s => {
      const matchClass = !values.studentClass || values.studentClass === 'all' || s.studentClassCd === parseInt(values.studentClass);
      const matchDept = !values.department || values.department === 'all' || s.departmentCd === values.department;
      const matchGrade = !values.grade || values.grade === 'all' || s.grade === parseInt(values.grade);

      // ID range filters
      const matchIdFrom = !values.studentIdFrom || parseInt(s.id) >= parseInt(values.studentIdFrom);
      const matchIdTo = !values.studentIdTo || parseInt(s.id) <= parseInt(values.studentIdTo);

      // Name & Registry
      const matchLastNameKana = !values.lastNameKana || s.lastNameKana.includes(values.lastNameKana);
      const matchFirstNameKana = !values.firstNameKana || s.firstNameKana.includes(values.firstNameKana);
      const matchStatus = !values.enrollmentStatus || values.enrollmentStatus === 'all' || s.statusCd === values.enrollmentStatus;
      // R218: 学籍区分 (Registry/Academic Status) filter — mirrors the same
      // dropdown pattern used on the Student Search screen (StudentSearch.jsx).
      const matchRegistry = !values.registryCd || values.registryCd === 'all' || s.registryCd === values.registryCd;
      const matchPref = !values.prefecture || !s.address || s.address.prefecture === values.prefecture;
      const matchAdmission = !values.admissionDate || s.admissionDate === values.admissionDate;

      // R218: standalone multi-ID free-text search, distinct from the
      // From/To ID range above — accepts a comma/space-separated list of
      // exact student IDs.
      const idList = (values.idList || '')
        .split(/[,\s]+/)
        .map(v => v.trim())
        .filter(Boolean);
      const matchIdList = idList.length === 0 || idList.includes(s.id);

      return matchClass && matchDept && matchGrade && matchIdFrom && matchIdTo &&
             matchLastNameKana && matchFirstNameKana && matchStatus && matchRegistry &&
             matchPref && matchAdmission && matchIdList;
    });
    setFilteredStudents(list);
    message.success(t('sp_searchCompleted', { count: list.length }));
  };

  const prefectures = [
    'Hokkaido', 'Aomori', 'Iwate', 'Miyagi', 'Akita', 'Yamagata', 'Fukushima',
    'Ibaraki', 'Tochigi', 'Gunma', 'Saitama', 'Chiba', 'Tokyo', 'Kanagawa',
    'Niigata', 'Toyama', 'Ishikawa', 'Fukui', 'Yamanashi', 'Nagano', 'Gifu',
    'Shizuoka', 'Aichi', 'Mie', 'Shiga', 'Kyoto', 'Osaka', 'Hyogo', 'Nara',
    'Wakayama', 'Tottori', 'Shimane', 'Okayama', 'Hiroshima', 'Yamaguchi',
    'Tokushima', 'Kagawa', 'Ehime', 'Kochi', 'Fukuoka', 'Saga', 'Nagasaki',
    'Kumamoto', 'Oita', 'Miyazaki', 'Kagoshima', 'Okinawa'
  ];

  const departments = [
    { cd: 'M', name: t('sp_deptMechanical') },
    { cd: 'E', name: t('sp_deptElectrical') },
    { cd: 'I', name: t('sp_deptInformation') }
  ];

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title={t('sp_title')}
          subtitle={t('sp_subtitle')}
          action={
            <Button type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('sp_exportConfirm'), onOk: () => window.print() })}>
              {t('sp_exportDirectoryPdf')}
            </Button>
          }
        />

        {/* SEARCH FILTERS CARD (originally exactly 10 prompt fields; R218 added
            Registry Class and standalone multi-ID search per the report) */}
        <SectionCard title={t('sp_queryParamsTitle')}>
          <Form form={form} onFinish={handleSearch} layout="vertical">
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="studentClass" label={t('sp_studentClass')} initialValue="all">
                  <Select>
                    <Select.Option value="all">{t('sp_allClassifications')}</Select.Option>
                    <Select.Option value="1">{t('sp_undergraduate')}</Select.Option>
                    <Select.Option value="2">{t('sp_graduate')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="department" label={t('sp_department')} initialValue="all">
                  <Select>
                    <Select.Option value="all">{t('sp_allDepartments')}</Select.Option>
                    <Select.Option value="M">Mechanical Engineering</Select.Option>
                    <Select.Option value="E">Electrical Engineering</Select.Option>
                    <Select.Option value="I">Information Engineering</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="grade" label={t('sp_gradeLevel')} initialValue="all">
                  <Select>
                    <Select.Option value="all">{t('sp_allGrades')}</Select.Option>
                    <Select.Option value="1">{t('sp_grade1')}</Select.Option>
                    <Select.Option value="2">{t('sp_grade2')}</Select.Option>
                    <Select.Option value="3">{t('sp_grade3')}</Select.Option>
                    <Select.Option value="4">{t('sp_grade4')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="studentIdFrom" label={t('sp_studentIdFrom')}>
                  <Input placeholder="e.g. 20261001" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="studentIdTo" label={t('sp_studentIdTo')}>
                  <Input placeholder="e.g. 20261099" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="lastNameKana" label={t('sp_lastNameKana')}>
                  <Input placeholder="e.g. ｺｳｶﾞｸ" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="firstNameKana" label={t('sp_firstNameKana')}>
                  <Input placeholder="e.g. ｲﾁﾛｳ" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="admissionDate" label={t('sp_admissionDate')}>
                  <Input placeholder="YYYY-MM-DD" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="enrollmentStatus" label={t('sp_enrollmentStatus')} initialValue="all">
                  <Select>
                    <Select.Option value="all">{t('sp_all')}</Select.Option>
                    <Select.Option value="active">{t('sp_enrolled')}</Select.Option>
                    <Select.Option value="inactive">{t('sp_inactive')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              {/* R218: missing 学籍区分 (Registry/Academic Status) filter. */}
              <Col span={6}>
                <Form.Item name="registryCd" label={t('sp_registryClass')} initialValue="all">
                  <Select>
                    <Select.Option value="all">{t('sp_allClasses')}</Select.Option>
                    <Select.Option value="regular">{t('sp_regularStudent')}</Select.Option>
                    <Select.Option value="auditor">{t('sp_auditingStudent')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="prefecture" label={t('sp_prefecture')}>
                  <Select placeholder="Select" allowClear>
                    {prefectures.map(p => (
                      <Select.Option key={p} value={p}>{p}</Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              {/* R218: standalone multi-ID free-text search, distinct from
                  the From/To range fields above. */}
              <Col span={6}>
                <Form.Item name="idList" label={t('sp_studentIds')}>
                  <Input placeholder="e.g. 20261001, 20261004 20261007" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={24} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 24 }}>
                <Space>
                  <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>{t('search')}</Button>
                  <Button onClick={() => { form.resetFields(); setFilteredStudents(mockDb.getStudents()); }} icon={<ClearOutlined />}>{t('reset')}</Button>
                </Space>
              </Col>
            </Row>
          </Form>
        </SectionCard>
      </div>

      {/* DEPARTMENT-WISE GROUPED PHOTO SHEETS */}
      <div className="print-area">
        {filteredStudents.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(0,0,0,0.45)' }}>{t('noResults')}</div>
        )}
        {departments.map(dept => {
          const deptStudents = filteredStudents.filter(s => s.departmentCd === dept.cd);
          if (deptStudents.length === 0) return null;

          return (
            <div key={dept.cd} style={{ marginBottom: 32, pageBreakAfter: 'always' }}>
              <Divider orientation="left" style={{ borderColor: 'var(--color-primary)' }}>
                <Title level={4} style={{ margin: 0, color: 'var(--color-primary)' }}>{dept.name}</Title>
              </Divider>

              <Row gutter={[16, 16]}>
                {deptStudents.map(student => (
                  <Col xs={12} sm={8} md={6} key={student.id}>
                    <Card
                      cover={
                        student.avatarUrl ? (
                          <div style={{ height: 160, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <img src={student.avatarUrl} alt={`${student.firstName} ${student.lastName}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ) : (
                          <div style={{ height: 160, background: 'var(--color-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <UserOutlined style={{ fontSize: 64, color: 'var(--color-primary)' }} />
                          </div>
                        )
                      }
                      styles={{ body: { padding: 12 } }}
                    >
                      <Card.Meta
                        title={
                          <div style={{ fontSize: 14, fontWeight: 'bold' }}>
                            {student.firstName} {student.lastName}
                          </div>
                        }
                        description={
                          <div style={{ fontSize: 12 }}>
                            <div>{t('sp_idLabel', { id: student.id })}</div>
                            <div>{t('sp_gradeYear', { grade: student.grade })}</div>
                            <Tag color="green" style={{ marginTop: 4, fontSize: 10 }}>{t('sp_validated')}</Tag>
                          </div>
                        }
                      />
                    </Card>
                  </Col>
                ))}
              </Row>
            </div>
          );
        })}
      </div>
    </div>
  );
}
