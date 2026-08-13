import React, { useState } from 'react';
import { Form, Input, Button, Space, Typography, message } from 'antd';
import { DownloadOutlined, ClearOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import * as XLSX from 'xlsx';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import ExportProgressModal from './components/ExportProgressModal';
import { contentMaxWidth } from './components/tokens';

const { Title, Paragraph, Text } = Typography;

export default function StudentPrefecture() {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [percent, setPercent] = useState(0);
  const [form] = Form.useForm();

  const handleExport = (values) => {
    confirmPrint({
      t,
      detail: t('spref_exportConfirm', { year: values.fiscalYear }),
      onOk: () => doExport(values),
    });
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
            const targetYear = parseInt(values.fiscalYear) || 2026;

            // R220 (critical): the prefecture bucket must be derived from the
            // GUARANTOR's registered prefecture — NOT the student's own
            // current address and NOT the student's high-school-origin
            // prefecture. Previously this read student.highSchool?.prefecture;
            // switched to student.guarantor?.prefecture per the design doc.
            const getJapanesePref = (student) => {
              if (student.nationality && !['JP', 'Japan', 'JAPAN', '日本', 'jp', 'ja'].includes(student.nationality)) {
                return '外国';
              }
              const pref = student.guarantor?.prefecture;
              if (!pref) return 'その他';
              const p = pref.trim().toLowerCase();
              if (p.includes('hokkaido')) return '北海道';
              if (p.includes('aomori')) return '青森県';
              if (p.includes('iwate')) return '岩手県';
              if (p.includes('miyagi')) return '宮城県';
              if (p.includes('akita')) return '秋田県';
              if (p.includes('yamagata')) return '山形県';
              if (p.includes('fukushima')) return '福島県';
              if (p.includes('ibaraki')) return '茨城県';
              if (p.includes('tochigi')) return '栃木県';
              if (p.includes('gunma')) return '群馬県';
              if (p.includes('saitama')) return '埼玉県';
              if (p.includes('chiba')) return '千葉県';
              if (p.includes('tokyo')) return '東京都';
              if (p.includes('kanagawa')) return '神奈川県';
              if (p.includes('niigata')) return '新潟県';
              if (p.includes('toyama')) return '富山県';
              if (p.includes('ishikawa')) return '石川県';
              if (p.includes('fukui')) return '福井県';
              if (p.includes('yamanashi')) return '山梨県';
              if (p.includes('nagano')) return '長野県';
              if (p.includes('gifu')) return '岐阜県';
              if (p.includes('shizuoka')) return '静岡県';
              if (p.includes('aichi')) return '愛知県';
              if (p.includes('mie')) return '三重県';
              if (p.includes('shiga')) return '滋賀県';
              if (p.includes('kyoto')) return '京都府';
              if (p.includes('osaka')) return '大阪府';
              if (p.includes('hyogo')) return '兵庫県';
              if (p.includes('nara')) return '奈良県';
              if (p.includes('wakayama')) return '和歌山県';
              if (p.includes('tottori')) return '鳥取県';
              if (p.includes('shimane')) return '島根県';
              if (p.includes('okayama')) return '岡山県';
              if (p.includes('hiroshima')) return '広島県';
              if (p.includes('yamaguchi')) return '山口県';
              if (p.includes('tokushima')) return '徳島県';
              if (p.includes('kagawa')) return '香川県';
              if (p.includes('ehime')) return '愛媛県';
              if (p.includes('kochi')) return '高知県';
              if (p.includes('fukuoka')) return '福岡県';
              if (p.includes('saga')) return '佐賀県';
              if (p.includes('nagasaki')) return '長崎県';
              if (p.includes('kumamoto')) return '熊本県';
              if (p.includes('oita')) return '大分県';
              if (p.includes('miyazaki')) return '宮崎県';
              if (p.includes('kagoshima')) return '鹿児島県';
              if (p.includes('okinawa')) return '沖縄県';
              return 'その他';
            };

            const prefectures = [
              '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
              '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
              '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県',
              '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県',
              '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県',
              '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県',
              '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県', '外国', 'その他'
            ];

            const columns = [
              { grade: 1, dept: 'M' },
              { grade: 1, dept: 'E' },
              { grade: 1, dept: 'C' },
              { grade: 1, dept: 'R' },
              { grade: 1, dept: 'I' },
              { grade: 1, dept: 'A' },
              { isSubtotal: true, grade: 1 },
              { grade: 2, dept: '52' },
              { grade: 2, dept: 'M' },
              { grade: 2, dept: 'E' },
              { grade: 2, dept: 'C' },
              { grade: 2, dept: 'R' },
              { grade: 2, dept: 'I' },
              { grade: 2, dept: 'A' },
              { isSubtotal: true, grade: 2 },
              { grade: 3, dept: '23' },
              { grade: 3, dept: '33' },
              { grade: 3, dept: '73' },
              { grade: 3, dept: 'A' },
              { grade: 3, dept: 'M' },
              { grade: 3, dept: 'E' },
              { grade: 3, dept: 'C' },
              { grade: 3, dept: 'R' },
              { grade: 3, dept: 'I' },
              { isSubtotal: true, grade: 3 },
              { grade: 4, dept: '14' },
              { grade: 4, dept: '64' },
              { grade: 4, dept: '44' },
              { grade: 4, dept: '24' },
              { grade: 4, dept: '54' },
              { grade: 4, dept: '34' },
              { grade: 4, dept: '74' },
              { grade: 4, dept: 'A' },
              { grade: 4, dept: 'M' },
              { grade: 4, dept: 'E' },
              { grade: 4, dept: 'C' },
              { grade: 4, dept: 'R' },
              { grade: 4, dept: 'I' },
              { isSubtotal: true, grade: 4 },
              { isGrandTotal: true }
            ];

            const wb = XLSX.utils.book_new();
            const creationDate = new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' });

            const rows = [
              ['出身県・学科学年別在籍数'],
              [`作成日：${creationDate}`],
              ['都道府県', '区分', '1', '', '', '', '', '', '', '2', '', '', '', '', '', '', '', '3', '', '', '', '', '', '', '', '', '', '4', '', '', '', '', '', '', '', '', '', '', '', '', '', '合計'],
              ['', '', '基幹', '', '', '先進', '', '建築', '小計', '工学部', '基幹', '', '', '先進', '', '建築', '小計', '工学部', '建築', '', '', '基幹', '', '', '先進', '', '小計', '工学部', '', '', '', '', '建築', '', '', '基幹', '', '', '先進', '', '小計', ''],
              ['', '', 'M1', 'E1', 'C1', 'R1', 'I1', 'A1', '', '52', 'M2', 'E2', 'C2', 'R2', 'I2', 'A2', '', '23', '33', '73', 'A3', 'M3', 'E3', 'C3', 'R3', 'I3', '', '14', '64', '44', '24', '54', '34', '74', 'A4', 'M4', 'E4', 'C4', 'R4', 'I4', '', '']
            ];

            const startRow = 5;
            const merges = [
              // Title and Creation date
              { s: { r: 0, c: 0 }, e: { r: 0, c: 41 } },
              { s: { r: 1, c: 0 }, e: { r: 1, c: 41 } },
              // Row 3 to 5 merge for A3:B5 (Prefecture and Type)
              { s: { r: 2, c: 0 }, e: { r: 4, c: 1 } },
              // Grade headers merges
              { s: { r: 2, c: 2 }, e: { r: 2, c: 8 } },
              { s: { r: 2, c: 9 }, e: { r: 2, c: 16 } },
              { s: { r: 2, c: 17 }, e: { r: 2, c: 26 } },
              { s: { r: 2, c: 27 }, e: { r: 2, c: 40 } },
              { s: { r: 2, c: 41 }, e: { r: 4, c: 41 } },
              
              // Row 4 merges
              { s: { r: 3, c: 2 }, e: { r: 3, c: 4 } },
              { s: { r: 3, c: 5 }, e: { r: 3, c: 6 } },
              { s: { r: 3, c: 8 }, e: { r: 4, c: 8 } },
              
              { s: { r: 3, c: 10 }, e: { r: 3, c: 12 } },
              { s: { r: 3, c: 13 }, e: { r: 3, c: 14 } },
              { s: { r: 3, c: 16 }, e: { r: 4, c: 16 } },
              
              { s: { r: 3, c: 18 }, e: { r: 3, c: 20 } },
              { s: { r: 3, c: 21 }, e: { r: 3, c: 23 } },
              { s: { r: 3, c: 24 }, e: { r: 3, c: 25 } },
              { s: { r: 3, c: 26 }, e: { r: 4, c: 26 } },
              
              { s: { r: 3, c: 27 }, e: { r: 3, c: 31 } },
              { s: { r: 3, c: 32 }, e: { r: 3, c: 34 } },
              { s: { r: 3, c: 35 }, e: { r: 3, c: 37 } },
              { s: { r: 3, c: 38 }, e: { r: 3, c: 39 } },
              { s: { r: 3, c: 40 }, e: { r: 4, c: 40 } }
            ];

            let currentWriteRow = startRow;

            // R220: hardcoded undergraduate-only filter is CORRECT per the
            // design doc — this report never covers graduate students, so it
            // intentionally stays hardcoded rather than becoming a prompt.
            const allUndergradStudents = allStudents.filter(s => s.studentClassCd === 1);

            prefectures.forEach(pref => {
              const prefStudents = allUndergradStudents.filter(s => s.statusCd === 'active' && getJapanesePref(s) === pref);

              const getCounts = (gender) => {
                const list = prefStudents.filter(s => s.genderCd === gender);
                const result = [];
                let grandSum = 0;
                const gradeSums = { 1: 0, 2: 0, 3: 0, 4: 0 };

                columns.forEach(col => {
                  if (col.isGrandTotal) {
                    result.push(grandSum);
                  } else if (col.isSubtotal) {
                    result.push(gradeSums[col.grade]);
                    grandSum += gradeSums[col.grade];
                  } else {
                    const count = list.filter(s => s.grade === col.grade && s.departmentCd === col.dept).length;
                    result.push(count);
                    gradeSums[col.grade] += count;
                  }
                });
                return result;
              };

              const femaleRow = [pref, '女性在籍者', ...getCounts('2')];
              const maleRow = [pref, '男性在籍者', ...getCounts('1')];

              rows.push(femaleRow);
              rows.push(maleRow);

              merges.push({ s: { r: currentWriteRow, c: 0 }, e: { r: currentWriteRow + 1, c: 0 } });
              currentWriteRow += 2;
            });

            const getColTotals = (gender) => {
              const list = allUndergradStudents.filter(s => s.statusCd === 'active' && s.genderCd === gender);
              const result = [];
              let grandSum = 0;
              const gradeSums = { 1: 0, 2: 0, 3: 0, 4: 0 };

              columns.forEach(col => {
                if (col.isGrandTotal) {
                  result.push(grandSum);
                } else if (col.isSubtotal) {
                  result.push(gradeSums[col.grade]);
                  grandSum += gradeSums[col.grade];
                } else {
                  const count = list.filter(s => s.grade === col.grade && s.departmentCd === col.dept).length;
                  result.push(count);
                  gradeSums[col.grade] += count;
                }
              });
              return result;
            };

            rows.push(['全国合計', '女性在籍者', ...getColTotals('2')]);
            rows.push(['全国合計', '男性在籍者', ...getColTotals('1')]);
            merges.push({ s: { r: currentWriteRow, c: 0 }, e: { r: currentWriteRow + 1, c: 0 } });

            const ws = XLSX.utils.aoa_to_sheet(rows);
            ws['!merges'] = merges;

            XLSX.utils.book_append_sheet(wb, ws, '都道府県別集計');
            XLSX.writeFile(wb, 'Prefecture_Geographical_Tally_Report_R220.xlsx');
            
            message.success(t('spref_exportSuccess'));
          } catch (err) {
            console.error(err);
            message.error(t('spref_exportError', { message: err.message }));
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
            <Title level={3} style={{ margin: 0 }}>{t('spref_title')}</Title>
            <Text type="secondary" style={{ fontSize: 13 }}>{t('spref_subtitleJp')}</Text>
          </div>
        }
        noMargin
      >
        <Paragraph>
          {t('spref_hint')}
        </Paragraph>

        {/* R220: the source Cognos design has NO prompt screen at all for
            this report — it is fully parameter-less with hardcoded filters
            only (undergrad-only, active-only). This Fiscal Year field is a
            mock-only addition not present in the source design. Left in
            place since removing it could break the export handler / other
            wiring above; documenting the discrepancy here instead. */}
        <Form form={form} onFinish={handleExport} layout="vertical" initialValues={{ fiscalYear: '2026' }}>
          <Form.Item name="fiscalYear" label={t('spref_fiscalYear')} rules={[{ required: true, message: 'Fiscal year is required.' }, { pattern: /^[0-9]{4}$/, message: 'Fiscal year must be a 4-digit year (e.g. 2026).' }]}>
            <Input placeholder="YYYY" />
          </Form.Item>

          <Form.Item style={{ marginTop: 32, marginBottom: 0 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => form.resetFields()} icon={<ClearOutlined />}>{t('reset')}</Button>
              <Button type="primary" htmlType="submit" icon={<DownloadOutlined />}>
                {t('spref_exportButton')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </SectionCard>

      <ExportProgressModal open={loading} percent={percent} subtitle={t('spref_modalSubtitle')} />
    </div>
  );
}
