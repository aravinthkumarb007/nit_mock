import React, { useState } from 'react';
import { Button, Select, Input, Space, Table, Empty, Card, Typography, Row, Col, Tag, Divider } from 'antd';
import { PrinterOutlined, ClearOutlined, FileExcelOutlined, BarChartOutlined, SearchOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';

const { Option } = Select;
const { Title, Text, Paragraph } = Typography;

export default function ClubsMemberCount() {
  const { t } = useLanguage();
  const [academicYear, setAcademicYear] = useState('2026');
  const [exclusionDate, setExclusionDate] = useState('');
  const [groups, setGroups] = useState(null); // null = not yet run

  const handleRun = () => {
    setGroups(mockDb.getClubMemberCountReport(academicYear, exclusionDate || null));
  };

  const handleReset = () => {
    setAcademicYear('2026');
    setExclusionDate('');
    setGroups(null);
  };

  const handlePrint = () => {
    confirmPrint({ t, detail: '構成会員数を印刷します。', onOk: () => window.print() });
  };

  const handleExcelExport = () => {
    if (!groups) return;
    const rows = [];
    rows.push(['構成会員数']);
    rows.push([`作成日：${new Date().toISOString().slice(0, 10)}`]);
    rows.push([`対象年度（西暦）：${academicYear}`]);
    rows.push(['構成人数は4年生除外月日によって総人数と異なる場合があります。']);
    rows.push(['加盟団体', 'No.', 'クラブ名', '構成人数', '1年人数', '2年人数', '3年人数']);
    let grandTotal = { total: 0, g1: 0, g2: 0, g3: 0 };
    Object.entries(groups).forEach(([org, clubs]) => {
      clubs.forEach((c, i) => {
        rows.push([i === 0 ? org : '', i + 1, c.clubName, c.total, c.grade1, c.grade2, c.grade3]);
      });
      const sub = clubs.reduce((acc, c) => ({
        total: acc.total + c.total, g1: acc.g1 + c.grade1, g2: acc.g2 + c.grade2, g3: acc.g3 + c.grade3,
      }), { total: 0, g1: 0, g2: 0, g3: 0 });
      rows.push(['小計', '', '', sub.total, sub.g1, sub.g2, sub.g3]);
      grandTotal.total += sub.total; grandTotal.g1 += sub.g1; grandTotal.g2 += sub.g2; grandTotal.g3 += sub.g3;
    });
    rows.push(['合計', '', '', grandTotal.total, grandTotal.g1, grandTotal.g2, grandTotal.g3]);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '構成会員数');
    XLSX.writeFile(wb, `構成会員数_${academicYear}.xlsx`);
  };

  const columns = [
    { title: 'No.', key: 'no', width: 60, align: 'center', render: (_, __, i) => i + 1 },
    { title: 'Club Name (クラブ名)', dataIndex: 'clubName', key: 'clubName', render: (val) => <Text strong>{val}</Text> },
    { title: 'Total Members (構成人数)', dataIndex: 'total', key: 'total', width: 150, align: 'right', render: (v) => <Text strong style={{ color: '#1677ff' }}>{v}</Text> },
    { title: '1st Year (1年人数)', dataIndex: 'grade1', key: 'grade1', width: 120, align: 'right' },
    { title: '2nd Year (2年人数)', dataIndex: 'grade2', key: 'grade2', width: 120, align: 'right' },
    { title: '3rd Year (3年人数)', dataIndex: 'grade3', key: 'grade3', width: 120, align: 'right' },
  ];

  const grandTotal = groups
    ? Object.values(groups).flat().reduce((acc, c) => ({
        total: acc.total + c.total, grade1: acc.grade1 + c.grade1, grade2: acc.grade2 + c.grade2, grade3: acc.grade3 + c.grade3,
      }), { total: 0, grade1: 0, grade2: 0, grade3: 0 })
    : null;

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', paddingBottom: 40 }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-section { page-break-inside: avoid; }
          body { font-family: "MS PGothic", Meiryo, sans-serif; font-size: 12pt; }
        }
      `}</style>

      {/* ── Page Header Banner ── */}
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
            <Tag color="#ffffff22" style={{ color: '#fff', borderColor: 'transparent', fontWeight: 600 }}>R225</Tag>
            <Text style={{ color: '#e6f4ff', fontSize: 13 }}>{t('cmc_subtitle')}</Text>
          </div>
          <Title level={3} style={{ color: '#fff', margin: 0, fontWeight: 700 }}>
            <BarChartOutlined style={{ marginRight: 10 }} />
            {t('cmc_title')}
          </Title>
        </div>
        <Space wrap>
          <Button
            icon={<FileExcelOutlined />}
            size="large"
            type="primary"
            onClick={handleExcelExport}
            disabled={!groups}
            style={{ background: '#217645', borderColor: '#217645', borderRadius: 8, fontWeight: 600 }}
          >
            {t('export')}
          </Button>
          <Button
            icon={<PrinterOutlined />}
            size="large"
            onClick={handlePrint}
            disabled={!groups}
            style={{ borderRadius: 8, fontWeight: 600 }}
          >
            {t('print')}
          </Button>
        </Space>
      </div>

      {/* ── Filter Card ── */}
      <Card
        className="no-print"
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
          <Col xs={24} sm={12} md={8}>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>4th-Year Exclusion Date</Text>
            <Input
              type="date"
              value={exclusionDate}
              onChange={(e) => setExclusionDate(e.target.value)}
              size="large"
              style={{ width: '100%' }}
              placeholder="Optional"
            />
          </Col>
          <Col xs={24} sm={24} md={8} style={{ textAlign: 'right' }}>
            <Space>
              <Button icon={<ClearOutlined />} size="large" onClick={handleReset} style={{ borderRadius: 6 }}>
                {t('reset')}
              </Button>
              <Button
                type="primary"
                size="large"
                icon={<SearchOutlined />}
                onClick={handleRun}
                style={{ borderRadius: 6, paddingInline: 28, fontWeight: 600 }}
              >
                {t('search')}
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {!groups ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0', background: '#fafafa' }}>
          <BarChartOutlined style={{ fontSize: 48, color: '#91caff', marginBottom: 12 }} />
          <Title level={4} style={{ color: '#595959' }}>Generate Member Count Report</Title>
          <Paragraph type="secondary">
            Select a target year and click <strong>Run Report</strong> to aggregate club member statistics by grade level.
          </Paragraph>
        </Card>
      ) : Object.keys(groups).length === 0 ? (
        <Card bordered={false} style={{ borderRadius: 12, textAlign: 'center', padding: '48px 0' }}>
          <Empty description={t('noResults')} />
        </Card>
      ) : (
        <div className="print-section">
          {/* Executive Summary Card */}
          {grandTotal && (
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col xs={24} sm={6}>
                <Card bordered={false} style={{ borderRadius: 10, background: '#e6f4ff', border: '1px solid #91caff' }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>Grand Total Members</Text>
                  <Title level={3} style={{ margin: '4px 0 0 0', color: '#0958d9' }}>{grandTotal.total}</Title>
                </Card>
              </Col>
              <Col xs={24} sm={6}>
                <Card bordered={false} style={{ borderRadius: 10, background: '#f6ffed', border: '1px solid #b7eb8f' }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>1st Year Count</Text>
                  <Title level={3} style={{ margin: '4px 0 0 0', color: '#389e0d' }}>{grandTotal.grade1}</Title>
                </Card>
              </Col>
              <Col xs={24} sm={6}>
                <Card bordered={false} style={{ borderRadius: 10, background: '#fff7e6', border: '1px solid #ffd591' }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>2nd Year Count</Text>
                  <Title level={3} style={{ margin: '4px 0 0 0', color: '#d46b08' }}>{grandTotal.grade2}</Title>
                </Card>
              </Col>
              <Col xs={24} sm={6}>
                <Card bordered={false} style={{ borderRadius: 10, background: '#f9f0ff', border: '1px solid #d3adf7' }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>3rd Year Count</Text>
                  <Title level={3} style={{ margin: '4px 0 0 0', color: '#722ed1' }}>{grandTotal.grade3}</Title>
                </Card>
              </Col>
            </Row>
          )}

          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 16 }}>
            Report Generated: {new Date().toISOString().slice(0, 10)} ｜ Target Year: {academicYear}
            {exclusionDate && ` ｜ Excluded 4th-Years after: ${exclusionDate}`}
          </Text>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {Object.entries(groups).map(([org, clubs]) => {
              const sub = clubs.reduce((acc, c) => ({
                total: acc.total + c.total, grade1: acc.grade1 + c.grade1, grade2: acc.grade2 + c.grade2, grade3: acc.grade3 + c.grade3,
              }), { total: 0, grade1: 0, grade2: 0, grade3: 0 });

              return (
                <Card
                  key={org}
                  bordered={false}
                  style={{ borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.04)', overflow: 'hidden' }}
                  bodyStyle={{ padding: 0 }}
                >
                  <div style={{
                    background: '#f0f5ff',
                    padding: '12px 20px',
                    borderBottom: '1px solid #adc6ff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <Text strong style={{ fontSize: 16, color: '#1d39c4' }}>{org}</Text>
                    <Tag color="blue">{clubs.length} Clubs</Tag>
                  </div>
                  <Table
                    columns={columns}
                    dataSource={clubs}
                    rowKey="clubCode"
                    size="middle"
                    bordered={false}
                    pagination={false}
                    summary={() => (
                      <Table.Summary.Row style={{ background: '#fafafa', fontWeight: 'bold' }}>
                        <Table.Summary.Cell index={0} colSpan={2}>Subtotal (小計)</Table.Summary.Cell>
                        <Table.Summary.Cell index={1} align="right"><Text strong style={{ color: '#1677ff' }}>{sub.total}</Text></Table.Summary.Cell>
                        <Table.Summary.Cell index={2} align="right">{sub.grade1}</Table.Summary.Cell>
                        <Table.Summary.Cell index={3} align="right">{sub.grade2}</Table.Summary.Cell>
                        <Table.Summary.Cell index={4} align="right">{sub.grade3}</Table.Summary.Cell>
                      </Table.Summary.Row>
                    )}
                  />
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
