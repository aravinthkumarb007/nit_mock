import React, { useState, useEffect, useCallback } from 'react';
import {
  Button, Form, Select, Input, Space, Tag, Empty, Card, Typography, Row, Col, Divider, Tooltip, Alert
} from 'antd';
import {
  SearchOutlined, PrinterOutlined, ClearOutlined, FileTextOutlined, SafetyCertificateOutlined, TeamOutlined, UserOutlined
} from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';

const { Option } = Select;
const { Title, Text, Paragraph } = Typography;

export default function ClubsFormation() {
  const { t } = useLanguage();
  const [clubOptions, setClubOptions] = useState([]);
  const [selected, setSelected] = useState([]); // clubs to display
  const [searched, setSearched] = useState(false);
  const [searchForm] = Form.useForm();

  const loadOptions = useCallback(() => {
    setClubOptions(mockDb.getClubMasters());
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const buildNotice = (club) => {
    const members = mockDb.getClubMembers().filter(m => m.clubCode === club.clubCode);
    const representative = club.representativeId
      ? { studentId: club.representativeId, student: mockDb.getStudentById(club.representativeId) }
      : null;
    const officer1 = club.officer1Id
      ? { title: club.officer1Title, studentId: club.officer1Id, student: mockDb.getStudentById(club.officer1Id) }
      : null;
    const officer2 = club.officer2Id
      ? { title: club.officer2Title, studentId: club.officer2Id, student: mockDb.getStudentById(club.officer2Id) }
      : null;
    return { club, members, representative, officer1, officer2 };
  };

  const handleSearch = (values) => {
    let clubs = mockDb.getClubMasters();
    if (values.clubCode) {
      clubs = clubs.filter(c => c.clubCode === values.clubCode);
    }
    if (values.clubType) {
      clubs = clubs.filter(c => c.clubType === values.clubType);
    }
    if (values.clubName) {
      clubs = clubs.filter(c =>
        c.clubName.toLowerCase().includes(values.clubName.toLowerCase())
      );
    }
    setSelected(clubs.map(buildNotice));
    setSearched(true);
  };

  const handleShowAll = () => {
    searchForm.resetFields();
    setSelected(mockDb.getClubMasters().map(buildNotice));
    setSearched(true);
  };

  const handleReset = () => {
    searchForm.resetFields();
    setSelected([]);
    setSearched(false);
  };

  const clubTypeOptions = [...new Set(clubOptions.map(c => c.clubType))];

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', paddingBottom: 40 }}>
      {/* ── Print stylesheet ── */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .notice-card { page-break-after: always; box-shadow: none !important; border: 1px solid #000 !important; }
          .notice-card:last-child { page-break-after: auto; }
          body { font-family: "MS PGothic", Meiryo, sans-serif; font-size: 11pt; }
        }
      `}</style>

      {/* ── Page Header ── */}
      <div
        className="no-print"
        style={{
          background: 'linear-gradient(135deg, #092b00 0%, #270 50%, #389e0d 100%)',
          color: '#fff',
          padding: '20px 24px',
          borderRadius: 12,
          marginBottom: 24,
          boxShadow: '0 8px 24px rgba(56, 158, 13, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Tag color="#ffffff22" style={{ color: '#fff', borderColor: 'transparent', fontWeight: 600 }}>R224</Tag>
            <Text style={{ color: '#f6ffed', fontSize: 13 }}>{t('cf_subtitle')}</Text>
          </div>
          <Title level={3} style={{ color: '#fff', margin: 0, fontWeight: 700 }}>
            <SafetyCertificateOutlined style={{ marginRight: 10 }} />
            {t('cf_title')}
          </Title>
        </div>
        <Button
          icon={<PrinterOutlined />}
          size="large"
          onClick={() => confirmPrint({ t, detail: t('printFormationDetail'), onOk: () => window.print() })}
          disabled={selected.length === 0}
          style={{ borderRadius: 8, fontWeight: 600 }}
        >
          {t('print')} ({selected.length})
        </Button>
      </div>

      {/* ── Desktop Search Filter Card ── */}
      <Card
        className="no-print"
        bordered={false}
        style={{ borderRadius: 12, marginBottom: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}
        title={<span style={{ fontWeight: 600 }}>{t('cf_filterNotices')}</span>}
      >
        <Form form={searchForm} layout="vertical" onFinish={handleSearch}>
          <Row gutter={[16, 8]}>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="clubCode" label={t('sch_colScholarshipNo')}>
                <Select
                  allowClear
                  showSearch
                  placeholder={t('search')}
                  optionFilterProp="label"
                  size="large"
                >
                  {clubOptions.map(c => (
                    <Option key={c.clubCode} value={c.clubCode} label={`${c.clubCode} ${c.clubName}`}>
                      {c.clubCode} — {c.clubName}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="clubType" label={t('sch_type')}>
                <Select allowClear placeholder={t('search')} size="large">
                  {clubTypeOptions.map(t => (
                    <Option key={t} value={t}>{t}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="clubName" label={t('sch_scholarshipName')}>
                <Input placeholder={t('search')} size="large" allowClear />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
            <Button icon={<ClearOutlined />} onClick={handleReset} style={{ borderRadius: 6 }}>
              {t('reset')}
            </Button>
            <Button onClick={handleShowAll} style={{ borderRadius: 6 }}>
              {t('ss_all')}
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SearchOutlined />}
              style={{ borderRadius: 6, paddingInline: 24, fontWeight: 600, background: '#270', borderColor: '#270' }}
            >
              {t('search')}
            </Button>
          </div>
        </Form>
      </Card>

      {/* ── Notices Output ── */}
      {!searched ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0', background: '#fafafa' }}>
          <FileTextOutlined style={{ fontSize: 48, color: '#b7eb8f', marginBottom: 12 }} />
          <Title level={4} style={{ color: '#595959' }}>No Formation Notice Selected</Title>
          <Paragraph type="secondary">
            Select a club from the filter prompt above and click Display, or click <strong>All Clubs</strong> to render all formation certificates.
          </Paragraph>
        </Card>
      ) : selected.length === 0 ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0' }}>
          <Empty description={t('noResults')} />
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {selected.map(({ club, members, representative, officer1, officer2 }) => (
            <Card
              key={club.clubCode}
              className="notice-card"
              bordered={false}
              style={{
                borderRadius: 12,
                boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
                border: '2px solid #270',
                overflow: 'hidden'
              }}
              bodyStyle={{ padding: 0 }}
            >
              {/* Notice Title Banner */}
              <div style={{
                background: 'linear-gradient(135deg, #092b00 0%, #270 100%)',
                color: '#fff',
                padding: '16px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap'
              }}>
                <div>
                  <Title level={4} style={{ color: '#fff', margin: 0, letterSpacing: 1.5 }}>
                    団体結成届 — Club Formation Notice
                  </Title>
                  <Text style={{ color: '#d9f7be', fontSize: 12 }}>
                    Official NIT Academic Activity Registration Certificate
                  </Text>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <Tag color="gold" style={{ fontSize: 13, padding: '4px 12px', borderRadius: 12, fontWeight: 600 }}>
                    Code: {club.clubCode}
                  </Tag>
                </div>
              </div>

              {/* Notice Content Container */}
              <div style={{ padding: 24 }}>
                <Row gutter={24} style={{ marginBottom: 16 }}>
                  <Col span={12}>
                    <Text type="secondary" style={{ fontSize: 12 }}>Academic Year: </Text>
                    <Text strong>{club.academicYear || '2026'}</Text>
                  </Col>
                  <Col span={12} style={{ textAlign: 'right' }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>Established Date (設立日): </Text>
                    <Text strong>{club.establishedDate || '—'}</Text>
                    {club.abolishedDate && (
                      <Text type="danger" style={{ marginLeft: 16 }}>
                        (Abolished: {club.abolishedDate})
                      </Text>
                    )}
                  </Col>
                </Row>

                <Divider style={{ margin: '8px 0 20px 0' }} />

                {/* Club Details Grid */}
                <Row gutter={[24, 16]} style={{ marginBottom: 24 }}>
                  <Col xs={24} sm={12}>
                    <Card size="small" type="inner" title={<Text strong>Club Name & Type</Text>} style={{ background: '#f6ffed', borderRadius: 8, height: '100%' }}>
                      <Title level={4} style={{ marginTop: 4, marginBottom: 8, color: '#135200' }}>{club.clubName}</Title>
                      <Space>
                        <Tag color="blue">{club.clubType}</Tag>
                        {club.clubNameAbbr && <Tag color="default">Abbr: {club.clubNameAbbr}</Tag>}
                      </Space>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Card size="small" type="inner" title={<Text strong>Location & Advisor</Text>} style={{ background: '#f8fafc', borderRadius: 8, height: '100%' }}>
                      <div style={{ marginBottom: 8 }}>
                        <Text type="secondary">Activity Location: </Text>
                        <Text strong>{club.activityLocation || '—'}</Text>
                      </div>
                      <div>
                        <Text type="secondary">Faculty Advisor (顧問): </Text>
                        <Text strong>{club.advisorName || '—'} {club.advisorCode ? `(${club.advisorCode})` : ''}</Text>
                      </div>
                    </Card>
                  </Col>
                </Row>

                {/* Officers Card */}
                <Card size="small" type="inner" title={<Text strong><UserOutlined /> Executive Officers (役員情報)</Text>} style={{ marginBottom: 24, borderRadius: 8 }}>
                  <Row gutter={[16, 12]}>
                    <Col xs={24} sm={8}>
                      <div style={{ padding: 12, background: '#e6f4ff', borderRadius: 8, border: '1px solid #91caff' }}>
                        <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Representative Leader (代表責任者)</Text>
                        {representative ? (
                          <>
                            <Text strong style={{ fontSize: 15, color: '#0958d9' }}>
                              {representative.student ? `${representative.student.lastName} ${representative.student.firstName}` : 'Unknown Student'}
                            </Text>
                            <Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 4 }}>
                              ID: {representative.studentId}
                            </Text>
                          </>
                        ) : (
                          <Text type="secondary">Unassigned (未登録)</Text>
                        )}
                      </div>
                    </Col>

                    <Col xs={24} sm={8}>
                      <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                        <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                          Officer 1: {officer1?.title || '役員1'}
                        </Text>
                        {officer1 ? (
                          <>
                            <Text strong style={{ fontSize: 14 }}>
                              {officer1.student ? `${officer1.student.lastName} ${officer1.student.firstName}` : 'Unknown Student'}
                            </Text>
                            <Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 4 }}>
                              ID: {officer1.studentId}
                            </Text>
                          </>
                        ) : (
                          <Text type="secondary">Unassigned (未登録)</Text>
                        )}
                      </div>
                    </Col>

                    <Col xs={24} sm={8}>
                      <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                        <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                          Officer 2: {officer2?.title || '役員2'}
                        </Text>
                        {officer2 ? (
                          <>
                            <Text strong style={{ fontSize: 14 }}>
                              {officer2.student ? `${officer2.student.lastName} ${officer2.student.firstName}` : 'Unknown Student'}
                            </Text>
                            <Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 4 }}>
                              ID: {officer2.studentId}
                            </Text>
                          </>
                        ) : (
                          <Text type="secondary">Unassigned (未登録)</Text>
                        )}
                      </div>
                    </Col>
                  </Row>
                </Card>

                {/* Member Roster List */}
                {members.length > 0 && (
                  <Card size="small" type="inner" title={<Text strong><TeamOutlined /> Registered Roster ({members.length} Members)</Text>} style={{ marginBottom: 24, borderRadius: 8 }}>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                          <tr style={{ background: '#f6ffed', borderBottom: '2px solid #b7eb8f' }}>
                            <th style={{ padding: '8px 12px', textAlign: 'left' }}>#</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left' }}>Student ID</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left' }}>Student Name</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left' }}>Dept</th>
                            <th style={{ padding: '8px 12px', textAlign: 'center' }}>Grade</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left' }}>Position</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left' }}>Join Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {members.map((m, idx) => (
                            <tr key={m.id} style={{ borderBottom: '1px solid #f0f0f0', background: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                              <td style={{ padding: '8px 12px' }}>{idx + 1}</td>
                              <td style={{ padding: '8px 12px', fontWeight: 600, color: '#1677ff' }}>{m.studentId}</td>
                              <td style={{ padding: '8px 12px', fontWeight: 600 }}>{m.studentName}</td>
                              <td style={{ padding: '8px 12px' }}><Tag color="blue">{m.department}</Tag></td>
                              <td style={{ padding: '8px 12px', textAlign: 'center' }}>{m.grade}</td>
                              <td style={{ padding: '8px 12px' }}>{m.position}</td>
                              <td style={{ padding: '8px 12px' }}>{m.joinDate || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                )}

                {/* Formal Approval Seals */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 32,
                  paddingTop: 16,
                  borderTop: '1px solid #f0f0f0'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 110, height: 50, border: '2px dashed #b7eb8f', borderRadius: 8, margin: '0 auto 6px auto' }} />
                    <Text type="secondary" style={{ fontSize: 11 }}>Student Affairs Office</Text>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 110, height: 50, border: '2px dashed #b7eb8f', borderRadius: 8, margin: '0 auto 6px auto' }} />
                    <Text type="secondary" style={{ fontSize: 11 }}>Faculty Advisor</Text>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 110, height: 50, border: '2px dashed #b7eb8f', borderRadius: 8, margin: '0 auto 6px auto' }} />
                    <Text type="secondary" style={{ fontSize: 11 }}>Representative Leader</Text>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
