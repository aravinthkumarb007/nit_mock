import React, { useState } from 'react';
import { Checkbox, Button, Form, Input, Select, Row, Col, Progress, message, Divider, Space, Typography } from 'antd';
import { DownloadOutlined, ClearOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import * as XLSX from 'xlsx';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

const { Paragraph, Text } = Typography;

export default function StudentDownload() {
  const { t } = useLanguage();
  const [downloading, setDownloading] = useState(false);
  const [percent, setPercent] = useState(0);
  const [form] = Form.useForm();

  const handleExport = (values) => {
    confirmPrint({
      t,
      detail: t('sdl_exportConfirm'),
      onOk: () => doExport(values),
    });
  };

  const doExport = (values) => {
    setDownloading(true);
    setPercent(0);

    const allStudents = mockDb.getStudents();
    const filtered = allStudents.filter(s => {
      // 1. Student Class
      if (values.studentClass && values.studentClass !== 'all') {
        const classCd = values.studentClass === 'undergrad' ? 1 : 2;
        if (s.studentClassCd !== classCd) return false;
      }
      // 2. Department
      if (values.department && values.department !== 'all') {
        if (s.departmentCd !== values.department) return false;
      }
      // 3. Grade Level
      if (values.grade && values.grade !== 'all') {
        if (s.grade !== parseInt(values.grade)) return false;
      }
      // 4. Enrollment Status
      if (values.enrollmentStatus && values.enrollmentStatus !== 'all') {
        if (s.statusCd !== values.enrollmentStatus) return false;
      }
      // 5. Origin Prefecture (HS Prefecture)
      if (values.originPrefecture) {
        if (s.highSchool?.prefecture !== values.originPrefecture) return false;
      }
      // 6. Student ID
      if (values.studentId) {
        if (s.id !== values.studentId) return false;
      }
      // 7. Kanas
      if (values.lastNameKana) {
        if (!s.lastNameKana.includes(values.lastNameKana)) return false;
      }
      if (values.firstNameKana) {
        if (!s.firstNameKana.includes(values.firstNameKana)) return false;
      }
      // 8. Birthdate
      if (values.birthdate) {
        if (s.birthDate !== values.birthdate) return false;
      }
      // 9. Gender
      if (values.gender && values.gender !== 'all') {
        if (s.genderCd !== values.gender) return false;
      }
      // 10. Nationality
      if (values.nationality) {
        if (s.nationality !== values.nationality) return false;
      }
      // 11. Student Address
      if (values.studentPostal && s.address?.postalCode !== values.studentPostal) return false;
      if (values.studentPref && s.address?.prefecture !== values.studentPref) return false;
      if (values.studentCity && !s.address?.city.includes(values.studentCity)) return false;

      // 12. Guarantor Address
      if (values.guarantorPostal && s.guarantor?.postalCode !== values.guarantorPostal) return false;
      if (values.guarantorPref && s.guarantor?.prefecture !== values.guarantorPref) return false;
      if (values.guarantorCity && !s.guarantor?.city.includes(values.guarantorCity)) return false;

      return true;
    });

    if (filtered.length === 0) {
      setDownloading(false);
      message.warning(t('sdl_noMatchWarning'));
      return;
    }

    const interval = setInterval(() => {
      setPercent(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setDownloading(false);
          
          try {
            const wb = XLSX.utils.book_new();
            const creationDate = new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' });
            const resultCount = filtered.length;

            const getBaseColumns = (student) => [
              creationDate,
              resultCount,
              student.studentClassCd === 1 ? '1. 学部生' : '2. 大学院生',
              student.departmentCd + '. 学科',
              student.grade,
              student.statusCd === 'active' ? '在籍' : '休学',
              '本科学籍',
              student.id,
              student.lastNameKana,
              student.firstNameKana,
              student.birthDate,
              student.genderCd === '1' ? '男' : '女',
              student.highSchool?.prefecture || '埼玉県',
              student.nationality || 'Japan',
              student.guarantor?.postalCode || '',
              student.guarantor?.prefecture || '',
              student.guarantor?.city || '',
              student.address?.postalCode || '',
              student.address?.prefecture || '',
              student.address?.city || '',
              student.id,
              `${student.lastName} ${student.firstName}`
            ];

            const selectedColumns = values.exportColumns || [];

            if (selectedColumns.includes('student_address')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '〒_学生', '都道府県CD_学生', '都道府県_学生', '区郡市_学生', '町村字_学生', '丁･地番･番地_学生', 'ｱﾊﾟｰﾄ･ﾏﾝｼｮﾝ等_学生', 'TEL', 'TEL2', '電話呼出･直通区分', '住居区分', '更新日_学生', '更新者_学生',
                '学生分類名', '学科名', '学年名', '学籍区分名', '性別名', '生年月日名', '入学年月日', '入学区分', '受験番号', '学生証有効期限', 'ICCardID', '学生証発行日', '卒研着手日', '趣味特技', '国籍名', '続柄', '血液型', '命に係わる特記事項', '研究室名'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const specific = [
                  `${s.lastName} ${s.firstName}`,
                  `${s.lastNameKana} ${s.firstNameKana}`,
                  s.address?.postalCode || '',
                  s.address?.prefecture || '',
                  s.address?.prefecture || '',
                  s.address?.city || '',
                  s.address?.street || '',
                  s.address?.street || '',
                  '',
                  s.address?.phone || '',
                  '',
                  '直通',
                  '自宅',
                  creationDate,
                  'sys_admin',
                  s.studentClassCd === 1 ? '学部生' : '大学院生',
                  s.departmentCd === 'M' ? '機械工学科' : s.departmentCd === 'E' ? '電気電子工学科' : '情報メディア学科',
                  `${s.grade}年`,
                  '正規学生',
                  s.genderCd === '1' ? '男' : '女',
                  s.birthDate,
                  s.admissionDate || '2026/04/01',
                  '一般推薦',
                  s.id,
                  '2030/03/31',
                  `IC-${s.id}`,
                  '2026/04/01',
                  s.lockerNo || '',
                  '読書',
                  s.nationality || '日本',
                  s.guarantor?.relation || '父',
                  'A',
                  'なし',
                  s.highSchool?.teacher || '佐藤'
                ];
                rows.push([...base, ...specific]);
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, 'マスタ');
            }

            if (selectedColumns.includes('qualifications')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '取得年', '資格内容', '更新日', '更新者'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const quals = s.qualifications || [];
                if (quals.length === 0) {
                  const specific = [`${s.lastName} ${s.firstName}`, `${s.lastNameKana} ${s.firstNameKana}`, '', '', '', ''];
                  rows.push([...base, ...specific]);
                } else {
                  quals.forEach(q => {
                    const specific = [
                      `${s.lastName} ${s.firstName}`,
                      `${s.lastNameKana} ${s.firstNameKana}`,
                      q.date ? q.date.substring(0, 4) : '2026',
                      q.title,
                      q.date || creationDate,
                      'sys_admin'
                    ];
                    rows.push([...base, ...specific]);
                  });
                }
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '資格免許');
            }

            if (selectedColumns.includes('scholarships')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '留学生F', '学籍No', '奨学金名', '保証', '種別', '奨学金№', '採用種別', '貸与区分', '金利', '貸与額変更F', '貸与額', '増額', '期間開始年月', '期間終了年月', '異動FLG', '併用FLG', '備考', '最終交付日', '旧学籍番号', '旧学籍No', '所得連動対象者', '震災復興枠対象者', '給付支援区分'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const schs = mockDb.getScholarshipsByStudent(s.id);
                if (schs.length === 0) {
                  const specific = Array(25).fill('');
                  specific[0] = `${s.lastName} ${s.firstName}`;
                  specific[1] = `${s.lastNameKana} ${s.firstNameKana}`;
                  rows.push([...base, ...specific]);
                } else {
                  schs.forEach(sc => {
                    const specific = [
                      `${s.lastName} ${s.firstName}`,
                      `${s.lastNameKana} ${s.firstNameKana}`,
                      s.nationality !== 'JP' ? '1' : '0',
                      s.id,
                      sc.name,
                      '保証あり',
                      sc.type,
                      `SCH-${s.id}`,
                      '1',
                      '貸与',
                      '0.0%',
                      '0',
                      sc.amount,
                      '0',
                      '2026/04',
                      '2030/03',
                      '0',
                      '0',
                      '',
                      sc.date || creationDate,
                      '',
                      '',
                      'なし',
                      'なし',
                      '支援第I区分'
                    ];
                    rows.push([...base, ...specific]);
                  });
                }
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '奨学金');
            }

            if (selectedColumns.includes('clubs')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '年度クラブコード', '学籍番号入力', '異動年月日', '在籍フラグ', '在籍区分', '役職', '学年', '性別', '学籍区分', '更新日', '更新者'
              ];
              const rows = [headers];
              const allClubMembers = mockDb.getClubMembers();
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const myClubs = allClubMembers.filter(m => m.studentId === s.id);
                if (myClubs.length === 0) {
                  const specific = Array(13).fill('');
                  specific[0] = `${s.lastName} ${s.firstName}`;
                  specific[1] = `${s.lastNameKana} ${s.firstNameKana}`;
                  rows.push([...base, ...specific]);
                } else {
                  myClubs.forEach(c => {
                    const specific = [
                      `${s.lastName} ${s.firstName}`,
                      `${s.lastNameKana} ${s.firstNameKana}`,
                      c.clubCode,
                      s.id,
                      c.joinDate || '2026/04/01',
                      '1',
                      '在籍中',
                      c.position || '一般会員',
                      String(s.grade),
                      s.genderCd === '1' ? '男' : '女',
                      '正規',
                      creationDate,
                      'sys_admin'
                    ];
                    rows.push([...base, ...specific]);
                  });
                }
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, 'クラブ活動');
            }

            if (selectedColumns.includes('transfers')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '年月日', '学籍区分CD', '学籍区分', '学年', '理由', '更新日', '更新者', '在籍F'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const specific = [
                  `${s.lastName} ${s.firstName}`,
                  `${s.lastNameKana} ${s.firstNameKana}`,
                  s.admissionDate || '2026/04/01',
                  '10',
                  '入学',
                  String(s.grade),
                  '新入生入学',
                  creationDate,
                  'sys_admin',
                  '1'
                ];
                rows.push([...base, ...specific]);
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '学籍異動');
            }

            // R216: "Guarantor Information" checkbox was previously a dead
            // checkbox (checked by old default but with no export effect).
            // Wired up here with a real sheet since s.guarantor is already
            // present on every student record — simple string/array build,
            // no new mock data modeling required.
            if (selectedColumns.includes('guarantors')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '保証人氏名', '続柄', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '保証人丁目番地'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const specific = [
                  `${s.lastName} ${s.firstName}`,
                  `${s.lastNameKana} ${s.firstNameKana}`,
                  s.guarantor ? `${s.guarantor.lastName} ${s.guarantor.firstName}` : '',
                  s.guarantor?.relation || '',
                  s.guarantor?.postalCode || '',
                  s.guarantor?.prefecture || '',
                  s.guarantor?.city || '',
                  s.guarantor?.street || ''
                ];
                rows.push([...base, ...specific]);
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '保証人');
            }

            if (selectedColumns.includes('pre_admission')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '出身校名', '出身校都道府県', '卒業年', '学科・コース'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const specific = [
                  `${s.lastName} ${s.firstName}`,
                  `${s.lastNameKana} ${s.firstNameKana}`,
                  s.highSchool?.name || '',
                  s.highSchool?.prefecture || '',
                  '2025',
                  '普通科'
                ];
                rows.push([...base, ...specific]);
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '入学以前の情報');
            }

            if (selectedColumns.includes('friends')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '友人学籍番号', '関係', '備考'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const specific = [
                  `${s.lastName} ${s.firstName}`,
                  `${s.lastNameKana} ${s.firstNameKana}`,
                  '20261002',
                  '部活仲間',
                  ''
                ];
                rows.push([...base, ...specific]);
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '学内友人');
            }

            if (selectedColumns.includes('family')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', '家族氏名', '続柄', '職業・学校名', '年齢', '備考'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                if (!s.family || s.family.length === 0) {
                  const specific = [`${s.lastName} ${s.firstName}`, `${s.lastNameKana} ${s.firstNameKana}`, '', '', '', '', ''];
                  rows.push([...base, ...specific]);
                } else {
                  s.family.forEach(f => {
                    const specific = [
                      `${s.lastName} ${s.firstName}`,
                      `${s.lastNameKana} ${s.firstNameKana}`,
                      f.name,
                      f.relation,
                      f.occupationSchool || '',
                      String(f.age || ''),
                      f.remarks || ''
                    ];
                    rows.push([...base, ...specific]);
                  });
                }
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '家族構成');
            }

            if (selectedColumns.includes('seminars')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名（ｶﾅ）', 'ゼミ名', '担当教員', '役職'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                const base = getBaseColumns(s);
                const specific = [
                  `${s.lastName} ${s.firstName}`,
                  `${s.lastNameKana} ${s.firstNameKana}`,
                  '情報メディア特別演習',
                  '渡辺先生',
                  'ゼミ長'
                ];
                rows.push([...base, ...specific]);
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, 'ゼミ');
            }

            if (selectedColumns.includes('international')) {
              const headers = [
                '作成日', '検索結果件数', '学生分類', '学科', '学年', '在籍区分', '学籍区分', '学籍番号', '姓(半角ｶﾅ)', '名(半角ｶﾅ)', '生年月日', '性別', '出身校都道府県', '国籍', '保証人郵便番号', '保証人都道府県', '保証人市区町村', '学生郵便番号', '学生都道府県', '学生市区町村', '表示学籍番号', '氏名',
                '公開氏名', '氏名(ｶﾅ)', '氏名（アルファベット）', '更新日時', '在留期間', '在留期間（開始）', '在留期間（終了）', '在留資格', '在留カード番号', '住宅総合補償', '住宅総合補償（満了日）', '資格外活動', '特記事項', '更新者'
              ];
              const rows = [headers];
              filtered.forEach(s => {
                if (s.nationality && s.nationality !== 'JP') {
                  const base = getBaseColumns(s);
                  const specific = [
                    `${s.lastName} ${s.firstName}`,
                    `${s.lastNameKana} ${s.firstNameKana}`,
                    `${s.firstName.toUpperCase()} ${s.lastName.toUpperCase()}`,
                    creationDate + ' 12:00:00',
                    '2 Years',
                    '2026/04/01',
                    s.visaExpiry || '2028-03-31',
                    s.visaType || 'Student (留学)',
                    `EF${s.id}992`,
                    '加入済',
                    s.visaExpiry || '2028-03-31',
                    '許可済 (週28時間以内)',
                    '特記なし',
                    'sys_admin'
                  ];
                  rows.push([...base, ...specific]);
                }
              });
              const ws = XLSX.utils.aoa_to_sheet(rows);
              XLSX.utils.book_append_sheet(wb, ws, '留学生');
            }

            // R216: checking nothing is NOT the same as "output everything".
            // No synthetic fallback sheet — if no category checkboxes were
            // selected, the export must produce an EMPTY output (no file),
            // not a substitute "master" sheet built from unrelated columns.
            if (wb.SheetNames.length === 0) {
              message.warning(t('sdl_noCategoryWarning'));
              return 100;
            }

            XLSX.writeFile(wb, 'Student_Database_Registry_Export_R216.xlsx');
            message.success(t('sdl_exportSuccess'));
          } catch (err) {
            console.error(err);
            message.error(t('sdl_exportError', { message: err.message }));
          }

          return 100;
        }
        return prev + 25;
      });
    }, 250);
  };

  const categories = [
    { label: t('sdl_catStudentAddress'), value: 'student_address' },
    { label: t('sdl_catQualifications'), value: 'qualifications' },
    { label: t('sdl_catScholarships'), value: 'scholarships' },
    { label: t('sdl_catClubs'), value: 'clubs' },
    { label: t('sdl_catGuarantors'), value: 'guarantors' },
    { label: t('sdl_catTransfers'), value: 'transfers' },
    { label: t('sdl_catPreAdmission'), value: 'pre_admission' },
    { label: t('sdl_catFriends'), value: 'friends' },
    { label: t('sdl_catFamily'), value: 'family' },
    { label: t('sdl_catSeminars'), value: 'seminars' },
    { label: t('sdl_catInternational'), value: 'international' }
  ];

  const prefectures = [
    'Hokkaido', 'Aomori', 'Iwate', 'Miyagi', 'Akita', 'Yamagata', 'Fukushima',
    'Ibaraki', 'Tochigi', 'Gunma', 'Saitama', 'Chiba', 'Tokyo', 'Kanagawa',
    'Niigata', 'Toyama', 'Ishikawa', 'Fukui', 'Yamanashi', 'Nagano', 'Gifu',
    'Shizuoka', 'Aichi', 'Mie', 'Shiga', 'Kyoto', 'Osaka', 'Hyogo', 'Nara',
    'Wakayama', 'Tottori', 'Shimane', 'Okayama', 'Hiroshima', 'Yamaguchi',
    'Tokushima', 'Kagawa', 'Ehime', 'Kochi', 'Fukuoka', 'Saga', 'Nagasaki',
    'Kumamoto', 'Oita', 'Miyazaki', 'Kagoshima', 'Okinawa'
  ];

  return (
    <div>
      <PageHeader
        title={t('sdl_title')}
        subtitle={t('sdl_subtitle')}
      />

      <Form form={form} onFinish={handleExport} layout="vertical">
        <Row gutter={24}>
          {/* LEFT COLUMN: FILTERS & CRITERIA */}
          <Col xs={24} lg={14}>
            <SectionCard title={t('sdl_sectionFilters')}>
              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item name="studentClass" label={t('sdl_studentClass')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('sdl_allClassifications')}</Select.Option>
                      <Select.Option value="undergrad">{t('sdl_undergraduate')}</Select.Option>
                      <Select.Option value="grad">{t('sdl_graduate')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="department" label={t('sdl_department')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('sdl_allDepartments')}</Select.Option>
                      <Select.Option value="M">{t('sdl_mechanical')}</Select.Option>
                      <Select.Option value="E">{t('sdl_electrical')}</Select.Option>
                      <Select.Option value="I">{t('sdl_information')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="grade" label={t('sdl_gradeLevel')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('sdl_allGrades')}</Select.Option>
                      <Select.Option value="1">{t('sdl_grade1')}</Select.Option>
                      <Select.Option value="2">{t('sdl_grade2')}</Select.Option>
                      <Select.Option value="3">{t('sdl_grade3')}</Select.Option>
                      <Select.Option value="4">{t('sdl_grade4')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item name="enrollmentStatus" label={t('sdl_enrollment')} initialValue="active">
                    <Select>
                      <Select.Option value="active">{t('sdl_enrolledStatus')}</Select.Option>
                      <Select.Option value="leave">{t('sdl_leaveOfAbsence')}</Select.Option>
                      <Select.Option value="withdrawn">{t('sdl_withdrawn')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="studentRegistry" label={t('sdl_registryClass')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('sdl_allClasses')}</Select.Option>
                      <Select.Option value="regular">{t('sdl_regularStudent')}</Select.Option>
                      <Select.Option value="auditor">{t('sdl_auditingStudent')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="originPrefecture" label={t('sdl_hsPrefecture')}>
                    <Select placeholder={t('sdl_selectPrefecture')} allowClear>
                      {prefectures.map(pref => (
                        <Select.Option key={pref} value={pref}>{pref}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: '12px 0' }}><Text type="secondary" style={{ fontSize: 12 }}>{t('sdl_personalIdentifiers')}</Text></Divider>

              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item name="studentId" label={t('sdl_studentId')}>
                    <Input placeholder="e.g. 20261001" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="lastNameKana" label={t('sdl_lastNameKana')}>
                    <Input placeholder="e.g. ｺｳｶﾞｸ" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="firstNameKana" label={t('sdl_firstNameKana')}>
                    <Input placeholder="e.g. ｲﾁﾛｳ" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item name="birthdate" label={t('sdl_birthdate')}>
                    <Input placeholder="YYYY-MM-DD" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="gender" label={t('sdl_gender')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('sdl_allGenderOption')}</Select.Option>
                      <Select.Option value="1">{t('sdl_male')}</Select.Option>
                      <Select.Option value="2">{t('sdl_female')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="nationality" label={t('sdl_nationality')}>
                    <Select placeholder={t('sdl_selectPlaceholder')} allowClear>
                      <Select.Option value="JP">Japan</Select.Option>
                      <Select.Option value="CN">China</Select.Option>
                      <Select.Option value="KR">Korea</Select.Option>
                      <Select.Option value="US">USA</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: '12px 0' }}><Text type="secondary" style={{ fontSize: 12 }}>{t('sdl_addressFields')}</Text></Divider>

              <Row gutter={16}>
                <Col span={6}>
                  <Form.Item name="studentPostal" label={t('sdl_studentPostal')}>
                    <Input placeholder="1234567" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="studentPref" label={t('sdl_studentPref')}>
                    <Select placeholder={t('sdl_selectPlaceholder')} allowClear>
                      {prefectures.map(pref => (
                        <Select.Option key={pref} value={pref}>{pref}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={10}>
                  <Form.Item name="studentCity" label={t('sdl_studentCity')}>
                    <Input placeholder="e.g. Miyashiro-machi" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={6}>
                  <Form.Item name="guarantorPostal" label={t('sdl_guarantorPostal')}>
                    <Input placeholder="1234567" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="guarantorPref" label={t('sdl_guarantorPref')}>
                    <Select placeholder={t('sdl_selectPlaceholder')} allowClear>
                      {prefectures.map(pref => (
                        <Select.Option key={pref} value={pref}>{pref}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={10}>
                  <Form.Item name="guarantorCity" label={t('sdl_guarantorCity')}>
                    <Input placeholder="e.g. Omiya-ku" />
                  </Form.Item>
                </Col>
              </Row>
            </SectionCard>
          </Col>

          {/* RIGHT COLUMN: SELECT FIELDS & ACTION */}
          <Col xs={24} lg={10}>
            <SectionCard title={t('sdl_sectionColumns')}>
              <Paragraph type="secondary">
                {t('sdl_columnsHint')}
              </Paragraph>

              <Form.Item name="exportColumns" valuePropName="value">
                {/* R216: only ONE category (student address info) is checked
                    by default per the design doc — previously 3 boxes were
                    pre-checked here. */}
                <Checkbox.Group style={{ width: '100%' }} defaultValue={['student_address']}>
                  <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    {categories.map(cat => (
                      <Checkbox key={cat.value} value={cat.value} style={{ fontSize: 13 }}>
                        {cat.label}
                      </Checkbox>
                    ))}
                  </Space>
                </Checkbox.Group>
              </Form.Item>

              <Divider />

              <Space direction="vertical" style={{ width: '100%' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<DownloadOutlined />}
                  block
                  loading={downloading}
                >
                  {t('sdl_exportButton')}
                </Button>
                <Button
                  onClick={() => form.resetFields()}
                  icon={<ClearOutlined />}
                  block
                >
                  {t('reset')}
                </Button>
              </Space>

              {downloading && (
                <div style={{ marginTop: 20 }}>
                  <Text type="secondary">{t('sdl_queryingStatus')}</Text>
                  <Progress percent={percent} status="active" strokeColor="var(--color-primary)" />
                </div>
              )}
            </SectionCard>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
