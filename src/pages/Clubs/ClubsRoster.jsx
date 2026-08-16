import React, { useState, useEffect, useCallback } from 'react';
import {
  Button, Form, Select, Space, Tag, Empty, Card, Typography, Row, Col, Divider, Tooltip
} from 'antd';
import {
  SearchOutlined, PrinterOutlined, ClearOutlined, PlusOutlined, ReadOutlined, TeamOutlined, UserOutlined, RightOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';

const { Option } = Select;
const { Title, Text, Paragraph } = Typography;

const DEPT_LABELS = { M: 'Mechanical (M)', E: 'Electrical (E)', I: 'Information (I)', A: 'Advanced (A)' };

export default function ClubsRoster() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [clubOptions, setClubOptions] = useState([]);
  const [grouped, setGrouped] = useState([]); // [{ club, members[] }]
  const [searched, setSearched] = useState(false);
  const [searchForm] = Form.useForm();

  const openMemberEdit = (member) => {
    navigate('/clubs/members', { state: { editMemberId: member.id } });
  };

  const openMemberAdd = () => {
    navigate('/clubs/members', { state: { openAdd: true } });
  };

  const loadOptions = useCallback(() => {
    const clubs = mockDb.getClubMasters();
    setClubOptions(clubs);
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const handleSearch = (values) => {
    const members = mockDb.getClubMembers();
    let filtered = [...members];

    if (values.clubCode) {
      filtered = filtered.filter(m => m.clubCode === values.clubCode);
    }
    if (values.academicYear) {
      filtered = filtered.filter(m => m.academicYear === values.academicYear);
    }
    if (values.clubType) {
      const clubs = mockDb.getClubMasters();
      const codesOfType = clubs.filter(c => c.clubType === values.clubType).map(c => c.clubCode);
      filtered = filtered.filter(m => codesOfType.includes(m.clubCode));
    }

    const clubMap = {};
    filtered.forEach(m => {
      if (!clubMap[m.clubCode]) {
        clubMap[m.clubCode] = { clubCode: m.clubCode, clubName: m.clubName, members: [] };
      }
      clubMap[m.clubCode].members.push(m);
    });

    const positionOrder = {
      'Captain (部長)': 0,
      'Vice-Captain (副部長)': 1,
      'Secretary (書記)': 2,
      'Treasurer (会計)': 3,
      'Member (一般)': 4,
    };
    Object.values(clubMap).forEach(g => {
      g.members.sort((a, b) => (positionOrder[a.position] ?? 9) - (positionOrder[b.position] ?? 9));
    });

    setGrouped(Object.values(clubMap));
    setSearched(true);
  };

  const handleReset = () => {
    searchForm.resetFields();
    setGrouped([]);
    setSearched(false);
  };

  const handleShowAll = () => {
    searchForm.resetFields();
    const members = mockDb.getClubMembers();
    const clubMap = {};
    members.forEach(m => {
      if (!clubMap[m.clubCode]) {
        clubMap[m.clubCode] = { clubCode: m.clubCode, clubName: m.clubName, members: [] };
      }
      clubMap[m.clubCode].members.push(m);
    });
    setGrouped(Object.values(clubMap));
    setSearched(true);
  };

  const handlePrint = () => {
    confirmPrint({ t, detail: t('printRosterDetail'), onOk: () => window.print() });
  };

  const clubTypeOptions = [...new Set(clubOptions.map(c => c.clubType))];

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', paddingBottom: 40 }}>
      {/* ── Print stylesheet ── */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-section { page-break-inside: avoid; }
          body { font-family: "MS PGothic", Meiryo, sans-serif; font-size: 12pt; }
        }
      `}</style>

      {/* ── Page Header ── */}
      <div
        className="no-print"
        style={{
          background: 'linear-gradient(135deg, #10239e 0%, #1677ff 100%)',
          color: '#fff',
          padding: '20px 24px',
          borderRadius: 12,
          marginBottom: 24,
          boxShadow: '0 8px 24px rgba(22, 119, 255, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Tag color="#ffffff22" style={{ color: '#fff', borderColor: 'transparent', fontWeight: 600 }}>R223</Tag>
            <Text style={{ color: '#e6f4ff', fontSize: 13 }}>{t('cr_subtitle')}</Text>
          </div>
          <Title level={3} style={{ color: '#fff', margin: 0, fontWeight: 700 }}>
            <ReadOutlined style={{ marginRight: 10 }} />
            {t('cr_title')}
          </Title>
        </div>
        <Space wrap>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={openMemberAdd}
            style={{ background: '#52c41a', borderColor: '#52c41a', borderRadius: 8, fontWeight: 600 }}
          >
            {t('cmemb_addMember')}
          </Button>
          <Button
            icon={<PrinterOutlined />}
            size="large"
            onClick={handlePrint}
            disabled={grouped.length === 0}
            style={{ borderRadius: 8, fontWeight: 600 }}
          >
            {t('cr_printRoster')}
          </Button>
        </Space>
      </div>

      {/* ── Search Panel Card ── */}
      <Card
        className="no-print"
        bordered={false}
        style={{ borderRadius: 12, marginBottom: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}
        title={<span style={{ fontWeight: 600 }}>{t('cmemb_searchRoster')}</span>}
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
              <Form.Item name="academicYear" label={t('cm_targetAcademicYear')}>
                <Select allowClear size="large" placeholder={t('search')}>
                  {['2026', '2025', '2024', '2023'].map(y => (
                    <Option key={y} value={y}>{y}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="clubType" label={t('sch_type')}>
                <Select allowClear size="large" placeholder={t('search')}>
                  {clubTypeOptions.map(t => (
                    <Option key={t} value={t}>{t}</Option>
                  ))}
                </Select>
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
              style={{ borderRadius: 6, paddingInline: 24, fontWeight: 600 }}
            >
              {t('search')}
            </Button>
          </div>
        </Form>
      </Card>

      {/* ── Roster Output ── */}
      {!searched ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0', background: '#fafafa' }}>
          <ReadOutlined style={{ fontSize: 48, color: '#91caff', marginBottom: 12 }} />
          <Title level={4} style={{ color: '#595959' }}>Search Roster Directory</Title>
          <Paragraph type="secondary">
            Select a club code or academic year and click Search, or click <strong>All Clubs</strong> to render all member rosters.
          </Paragraph>
        </Card>
      ) : grouped.length === 0 ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0' }}>
          <Empty description={t('noResults')} />
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {grouped.map((group) => {
            const clubInfo = clubOptions.find(c => c.clubCode === group.clubCode);
            return (
              <Card
                key={group.clubCode}
                className="print-section"
                bordered={false}
                style={{ borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', overflow: 'hidden' }}
                bodyStyle={{ padding: 0 }}
              >
                {/* Header bar */}
                <div style={{
                  background: 'linear-gradient(135deg, #e6f4ff 0%, #bae0ff 100%)',
                  padding: '16px 24px',
                  borderBottom: '1px solid #91caff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12
                }}>
                  <div>
                    <Text strong style={{ fontSize: 18, color: '#003a8c' }}>
                      {group.clubCode} — {group.clubName}
                    </Text>
                    {clubInfo && (
                      <div style={{ marginTop: 4, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                        <Text type="secondary" style={{ fontSize: 13 }}>Type: <strong style={{ color: '#1677ff' }}>{clubInfo.clubType}</strong></Text>
                        <Text type="secondary" style={{ fontSize: 13 }}>Location: <strong style={{ color: '#262626' }}>{clubInfo.activityLocation}</strong></Text>
                        <Text type="secondary" style={{ fontSize: 13 }}>Advisor: <strong style={{ color: '#262626' }}>{clubInfo.advisorName}</strong></Text>
                      </div>
                    )}
                  </div>
                  <Tag color="blue" style={{ fontSize: 14, padding: '4px 12px', borderRadius: 12, fontWeight: 700 }}>
                    {group.members.length} Registered Members
                  </Tag>
                </div>

                {/* Member table */}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#fafafa', borderBottom: '2px solid #f0f0f0' }}>
                        {[
                          '#',
                          'Student ID (学籍番号)',
                          'Student Name (氏名)',
                          'Dept (学科)',
                          'Grade (学年)',
                          'Position (役職)',
                          'Join Date (加入日)',
                          'Leave Date (退部日)',
                          'Remarks (備考)',
                        ].map((h) => (
                          <th
                            key={h}
                            style={{
                              padding: '10px 14px',
                              textAlign: 'left',
                              fontWeight: 600,
                              color: '#595959',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {group.members.map((m, idx) => (
                        <tr
                          key={m.id}
                          style={{
                            borderBottom: '1px solid #f0f0f0',
                            background: idx % 2 === 0 ? '#fff' : '#fafafa',
                            transition: 'background 0.2s'
                          }}
                        >
                          <td style={{ padding: '10px 14px' }}>{idx + 1}</td>
                          <td style={{ padding: '10px 14px' }}>
                            <Tooltip title="Click to edit member details">
                              <a
                                onClick={() => openMemberEdit(m)}
                                style={{
                                  fontWeight: 600,
                                  color: '#1677ff',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4
                                }}
                              >
                                {m.studentId} <RightOutlined style={{ fontSize: 10 }} />
                              </a>
                            </Tooltip>
                          </td>
                          <td style={{ padding: '10px 14px', fontWeight: 600 }}>{m.studentName}</td>
                          <td style={{ padding: '10px 14px' }}>
                            <Tag color={m.department === 'M' ? 'blue' : m.department === 'E' ? 'orange' : 'green'}>
                              {DEPT_LABELS[m.department] || m.department}
                            </Tag>
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600 }}>{m.grade} Year</td>
                          <td style={{ padding: '10px 14px' }}>
                            <Tag color={m.position?.includes('Captain') ? 'gold' : 'cyan'}>{m.position}</Tag>
                          </td>
                          <td style={{ padding: '10px 14px' }}>{m.joinDate || '—'}</td>
                          <td style={{ padding: '10px 14px' }}>{m.leaveDate || '—'}</td>
                          <td style={{ padding: '10px 14px', color: '#8c8c8c' }}>{m.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#f0f5ff', borderTop: '2px solid #adc6ff' }}>
                        <td
                          colSpan={9}
                          style={{
                            padding: '10px 16px',
                            fontWeight: 700,
                            textAlign: 'right',
                            color: '#1d39c4'
                          }}
                        >
                          Total Active Roster: {group.members.length} Members
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
