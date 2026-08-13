import React, { useState } from 'react';
import { Form, Input, Select, Button, Space, Typography, message } from 'antd';
import { DownloadOutlined, ClearOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import * as XLSX from 'xlsx';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import ExportProgressModal from './components/ExportProgressModal';
import { contentMaxWidth } from './components/tokens';

const { Title, Paragraph, Text } = Typography;

export default function StudentSummary() {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [percent, setPercent] = useState(0);
  const [form] = Form.useForm();

  const handleExport = (values) => {
    confirmPrint({
      t,
      detail: t('ssum_exportConfirm', { year: values.fiscalYear }),
      onOk: () => doExport(values),
    });
  };

  // R219: Japanese academic-year rule for bucketing a transfer/status-change
  // date into a fiscal year — Jan-Mar counts toward the PREVIOUS fiscal
  // year (fiscalYear = month > 3 ? year : year - 1).
  const toFiscalYear = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return null;
    const month = d.getMonth() + 1;
    const year = d.getFullYear();
    return month > 3 ? year : year - 1;
  };

  const doExport = (values) => {
    setLoading(true);
    setPercent(0);

    const interval = setInterval(() => {
      setPercent(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setLoading(false);

          try {
            const allStudents = mockDb.getStudents();
            const classCd = parseInt(values.studentClass);
            const targetYear = parseInt(values.fiscalYear) || 2026;

            const classStudents = allStudents.filter(s => s.studentClassCd === classCd);

            const depts = [
              { cd: 'M', name: '機械工学科', group: '基幹' },
              { cd: 'E', name: '電気電子工学科', group: '基幹' },
              { cd: 'I', name: '情報メディア学科', group: '先進' }
            ];

            const wb = XLSX.utils.book_new();
            const creationDate = new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' });

            const rows = [
              ['在籍者集計'],
              [],
              [`作成日：${creationDate}`],
              [`学生分類：${classCd === 1 ? '1. 学部生' : '2. 大学院生'}`, '', `集計年度：${targetYear}`],
              [],
              ['学生分類', '学部', '学科名', '学年', '在籍者', '休学', '退学', '退学処分', '除籍']
            ];

            const startRow = 6;
            const merges = [];

            let activeGrand = 0, suspendedGrand = 0, withdrawnGrand = 0, expelledGrand = 0, deregGrand = 0;

            const groupSubtotals = {
              '基幹': { active: 0, suspended: 0, withdrawn: 0, expelled: 0, dereg: 0 },
              '先進': { active: 0, suspended: 0, withdrawn: 0, expelled: 0, dereg: 0 }
            };

            const groups = ['基幹', '先進'];
            let currentWriteRow = startRow;

            groups.forEach(g => {
              const groupDepts = depts.filter(d => d.group === g);
              let groupStartRow = currentWriteRow;

              groupDepts.forEach(d => {
                let deptStartRow = currentWriteRow;
                let activeSub = 0, suspendedSub = 0, withdrawnSub = 0, expelledSub = 0, deregSub = 0;

                for (let grade = 1; grade <= 4; grade++) {
                  const sList = classStudents.filter(s => s.departmentCd === d.cd && s.grade === grade);

                  // R219 (critical): Enrolled and On-Leave are CURRENT-STATE
                  // counts and must NOT be filtered by the entered fiscal
                  // year at all — every currently-active / currently-on-leave
                  // student counts here regardless of targetYear.
                  const active = sList.filter(s => s.statusCd === 'active').length;
                  const suspended = sList.filter(s => s.statusCd === 'suspended' || s.statusCd === 'leave').length;

                  // R219 (critical): Withdrawal / Expulsion / Deregistration
                  // ARE scoped to the entered fiscal year, bucketed by the
                  // Japanese academic-year rule (toFiscalYear above) applied
                  // to each student's transfer/status-change date. NOTE:
                  // mockData.js does not yet model a transfer/status-change
                  // date field on student records (s.statusDate), so the
                  // fiscal-year filter below is a no-op pass-through for
                  // records lacking that date rather than silently excluding
                  // them — wire up a real statusDate field to get an exact
                  // fiscal-year match once that data exists.
                  const inTargetYear = (s) => {
                    const fy = toFiscalYear(s.statusDate);
                    return fy === null || fy === targetYear;
                  };
                  const withdrawn = sList.filter(s => s.statusCd === 'withdrawn' && inTargetYear(s)).length;
                  const expelled = sList.filter(s => s.statusCd === 'expelled' && inTargetYear(s)).length;
                  const dereg = sList.filter(s => s.statusCd === 'deregistered' && inTargetYear(s)).length;

                  rows.push([
                    classCd === 1 ? '1. 学部生' : '2. 大学院生',
                    g,
                    d.name,
                    `${grade}年`,
                    active,
                    suspended,
                    withdrawn,
                    expelled,
                    dereg
                  ]);

                  activeSub += active;
                  suspendedSub += suspended;
                  withdrawnSub += withdrawn;
                  expelledSub += expelled;
                  deregSub += dereg;

                  currentWriteRow++;
                }

                rows.push([
                  classCd === 1 ? '1. 学部生' : '2. 大学院生',
                  g,
                  d.name,
                  '学科 - 小計',
                  activeSub,
                  suspendedSub,
                  withdrawnSub,
                  expelledSub,
                  deregSub
                ]);

                merges.push({ s: { r: deptStartRow, c: 2 }, e: { r: currentWriteRow, c: 2 } });
                currentWriteRow++;

                groupSubtotals[g].active += activeSub;
                groupSubtotals[g].suspended += suspendedSub;
                groupSubtotals[g].withdrawn += withdrawnSub;
                groupSubtotals[g].expelled += expelledSub;
                groupSubtotals[g].dereg += deregSub;
              });

              rows.push([
                classCd === 1 ? '1. 学部生' : '2. 大学院生',
                g,
                '学部 - 小計',
                '',
                groupSubtotals[g].active,
                groupSubtotals[g].suspended,
                groupSubtotals[g].withdrawn,
                groupSubtotals[g].expelled,
                groupSubtotals[g].dereg
              ]);

              merges.push({ s: { r: groupStartRow, c: 1 }, e: { r: currentWriteRow, c: 1 } });
              merges.push({ s: { r: currentWriteRow, c: 2 }, e: { r: currentWriteRow, c: 3 } });

              activeGrand += groupSubtotals[g].active;
              suspendedGrand += groupSubtotals[g].suspended;
              withdrawnGrand += groupSubtotals[g].withdrawn;
              expelledGrand += groupSubtotals[g].expelled;
              deregGrand += groupSubtotals[g].dereg;

              currentWriteRow++;
            });

            rows.push([
              classCd === 1 ? '1. 学部生' : '2. 大学院生',
              '合計',
              '',
              '',
              activeGrand,
              suspendedGrand,
              withdrawnGrand,
              expelledGrand,
              deregGrand
            ]);

            merges.push({ s: { r: currentWriteRow, c: 1 }, e: { r: currentWriteRow, c: 3 } });
            merges.push({ s: { r: startRow, c: 0 }, e: { r: currentWriteRow, c: 0 } });

            const ws = XLSX.utils.aoa_to_sheet(rows);
            ws['!merges'] = merges;

            XLSX.utils.book_append_sheet(wb, ws, '在籍者集計');
            XLSX.writeFile(wb, 'Enrollment_Summary_Report_R219.xlsx');
            
            message.success(t('ssum_exportSuccess'));
          } catch (err) {
            console.error(err);
            message.error(t('ssum_exportError', { message: err.message }));
          }

          return 100;
        }
        return prev + 25;
      });
    }, 300);
  };

  return (
    <div style={{ maxWidth: contentMaxWidth, margin: '40px auto' }}>
      <SectionCard
        title={
          <div>
            <Title level={3} style={{ margin: 0 }}>{t('ssum_title')}</Title>
            <Text type="secondary" style={{ fontSize: 13 }}>{t('ssum_subtitleJp')}</Text>
          </div>
        }
        noMargin
      >
        <Paragraph>
          {t('ssum_hint')}
        </Paragraph>

        <Form form={form} onFinish={handleExport} layout="vertical" initialValues={{ studentClass: '1', fiscalYear: '2026' }}>
          <Form.Item name="studentClass" label={t('ssum_studentClass')} rules={[{ required: true, message: 'Please select a student classification.' }]}>
            <Select>
              <Select.Option value="1">{t('ssum_undergraduate')}</Select.Option>
              <Select.Option value="2">{t('ssum_graduate')}</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="fiscalYear" label={t('ssum_fiscalYear')} rules={[{ required: true, message: 'Fiscal year is required.' }, { pattern: /^[0-9]{4}$/, message: 'Fiscal year must be a 4-digit year (e.g. 2026).' }]}>
            <Input placeholder="YYYY" />
          </Form.Item>

          <Form.Item style={{ marginTop: 32, marginBottom: 0 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => form.resetFields()} icon={<ClearOutlined />}>{t('reset')}</Button>
              <Button type="primary" htmlType="submit" icon={<DownloadOutlined />}>
                {t('ssum_exportButton')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </SectionCard>

      <ExportProgressModal open={loading} percent={percent} subtitle={t('ssum_modalSubtitle')} />
    </div>
  );
}
