import React, { useState } from 'react';
import { Button, Select, Space, Table, Empty, Card, Typography, Row, Col, Tag } from 'antd';
import { BarChartOutlined, SearchOutlined, ClearOutlined, TeamOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';

const { Option } = Select;
const { Title, Text, Paragraph } = Typography;

export default function ClubsOrgHeadcount() {
  const { t } = useLanguage();
  const [academicYear, setAcademicYear] = useState('2026');
  const [groups, setGroups] = useState(null); // null = not yet run

  const handleRun = () => {
    setGroups(mockDb.getAffiliatedOrgHeadcountReport(academicYear));
  };

  const handleReset = () => {
    setAcademicYear('2026');
    setGroups(null);
  };

  const rows = groups
    ? Object.entries(groups).map(([org, stats]) => ({ org, ...stats }))
    : [];

  const columns = [
    {
      title: 'Affiliated Category (加盟団体)',
      dataIndex: 'org',
      key: 'org',
      width: 220,
      render: (val) => <Text strong style={{ fontSize: 14 }}>{val}</Text>
    },
    {
      title: 'Total Clubs (団体数)',
      dataIndex: 'clubCount',
      key: 'clubCount',
      width: 120,
      align: 'center',
      render: (v) => <Tag color="blue" style={{ fontSize: 13, padding: '2px 8px' }}>{v} Clubs</Tag>
    },
    {
      title: 'Total Headcount (総人数)',
      dataIndex: 'total',
      key: 'total',
      width: 160,
      align: 'right',
      render: (v) => <Text strong style={{ color: '#1677ff', fontSize: 15 }}>{v}</Text>
    },
    {
      title: 'Female Members (女性人数)',
      dataIndex: 'female',
      key: 'female',
      width: 160,
      align: 'right',
      render: (v) => <Text style={{ color: '#eb2f96', fontWeight: 600 }}>{v}</Text>
    },
    {
      title: 'New Students (新入生人数)',
      dataIndex: 'newStudents',
      key: 'newStudents',
      width: 160,
      align: 'right',
      render: (v) => <Text style={{ color: '#52c41a', fontWeight: 600 }}>{v}</Text>
    },
  ];

  const grandTotal = rows.reduce(
    (acc, r) => ({
      clubCount: acc.clubCount + r.clubCount,
      total: acc.total + r.total,
      female: acc.female + r.female,
      newStudents: acc.newStudents + r.newStudents,
    }),
    { clubCount: 0, total: 0, female: 0, newStudents: 0 }
  );

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', paddingBottom: 40 }}>
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #092b00 0%, #135200 50%, #52c41a 100%)',
        color: '#fff',
        padding: '20px 24px',
        borderRadius: 12,
        marginBottom: 24,
        boxShadow: '0 8px 24px rgba(82, 196, 26, 0.25)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Tag color="#ffffff22" style={{ color: '#fff', borderColor: 'transparent', fontWeight: 600 }}>R226</Tag>
            <Text style={{ color: '#f6ffed', fontSize: 13 }}>{t('coh_subtitle')}</Text>
          </div>
          <Title level={3} style={{ color: '#fff', margin: 0, fontWeight: 700 }}>
            <TeamOutlined style={{ marginRight: 10 }} />
            {t('coh_title')}
          </Title>
        </div>
      </div>

      {/* Filter Prompt Card */}
      <Card
        bordered={false}
        style={{ borderRadius: 12, marginBottom: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}
        title={<span style={{ fontWeight: 600 }}>{t('cm_targetSelection')}</span>}
      >
        <Row gutter={[16, 16]} align="bottom">
          <Col xs={24} sm={12} md={8}>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>{t('cm_targetAcademicYear')} *</Text>
            <Select value={academicYear} onChange={setAcademicYear} size="large" style={{ width: '100%' }}>
              {['2026', '2025', '2024'].map(y => <Option key={y} value={y}>{y}</Option>)}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={16} style={{ textAlign: 'right' }}>
            <Space>
              <Button icon={<ClearOutlined />} size="large" onClick={handleReset} style={{ borderRadius: 6 }}>
                {t('reset')}
              </Button>
              <Button
                type="primary"
                size="large"
                icon={<SearchOutlined />}
                onClick={handleRun}
                style={{ borderRadius: 6, paddingInline: 28, fontWeight: 600, background: '#270', borderColor: '#270' }}
              >
                {t('search')}
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {!groups ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0', background: '#fafafa' }}>
          <BarChartOutlined style={{ fontSize: 48, color: '#b7eb8f', marginBottom: 12 }} />
          <Title level={4} style={{ color: '#595959' }}>Generate Affiliated Organization Report</Title>
          <Paragraph type="secondary">
            Select an academic year and click <strong>Run Report</strong> to compute total headcount, female student ratio, and new student counts per organization category.
          </Paragraph>
        </Card>
      ) : rows.length === 0 ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0' }}>
          <Empty description={t('noResults')} />
        </Card>
      ) : (
        <div>
          {/* Summary KPI Cards */}
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={12} sm={6}>
              <Card bordered={false} style={{ borderRadius: 10, background: '#e6f4ff', border: '1px solid #91caff' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>Total Clubs</Text>
                <Title level={3} style={{ margin: '4px 0 0 0', color: '#0958d9' }}>{grandTotal.clubCount}</Title>
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card bordered={false} style={{ borderRadius: 10, background: '#f6ffed', border: '1px solid #b7eb8f' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>Total Headcount</Text>
                <Title level={3} style={{ margin: '4px 0 0 0', color: '#389e0d' }}>{grandTotal.total}</Title>
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card bordered={false} style={{ borderRadius: 10, background: '#fff0f6', border: '1px solid #ffadd2' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>Female Headcount</Text>
                <Title level={3} style={{ margin: '4px 0 0 0', color: '#c41d7f' }}>{grandTotal.female}</Title>
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card bordered={false} style={{ borderRadius: 10, background: '#f9f0ff', border: '1px solid #d3adf7' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>New Students</Text>
                <Title level={3} style={{ margin: '4px 0 0 0', color: '#722ed1' }}>{grandTotal.newStudents}</Title>
              </Card>
            </Col>
          </Row>

          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
            <Table
              columns={columns}
              dataSource={rows}
              rowKey="org"
              size="middle"
              bordered
              pagination={false}
              summary={() => (
                <Table.Summary.Row style={{ background: '#f6ffed', fontWeight: 'bold' }}>
                  <Table.Summary.Cell index={0}>Grand Total (合計)</Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="center">{grandTotal.clubCount} Clubs</Table.Summary.Cell>
                  <Table.Summary.Cell index={2} align="right"><Text strong style={{ color: '#1677ff', fontSize: 15 }}>{grandTotal.total}</Text></Table.Summary.Cell>
                  <Table.Summary.Cell index={3} align="right"><Text style={{ color: '#eb2f96' }}>{grandTotal.female}</Text></Table.Summary.Cell>
                  <Table.Summary.Cell index={4} align="right"><Text style={{ color: '#52c41a' }}>{grandTotal.newStudents}</Text></Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />
          </Card>
        </div>
      )}
    </div>
  );
}
