import React, { useState, useEffect } from 'react';
import { Table, Form, Input, Select, Button, Space, Typography, Tag, Checkbox, DatePicker, message } from 'antd';
import { SearchOutlined, ClearOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import SectionCard from './components/SectionCard';

const PREFECTURES_JA = [
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
  '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
  '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県',
  '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県',
  '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県',
  '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県',
  '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'
];

const PREFECTURES_EN = [
  'Hokkaido', 'Aomori', 'Iwate', 'Miyagi', 'Akita', 'Yamagata', 'Fukushima',
  'Ibaraki', 'Tochigi', 'Gunma', 'Saitama', 'Chiba', 'Tokyo', 'Kanagawa',
  'Niigata', 'Toyama', 'Ishikawa', 'Fukui', 'Yamanashi', 'Nagano', 'Gifu',
  'Shizuoka', 'Aichi', 'Mie', 'Shiga', 'Kyoto', 'Osaka', 'Hyogo', 'Nara',
  'Wakayama', 'Tottori', 'Shimane', 'Okayama', 'Hiroshima', 'Yamaguchi',
  'Tokushima', 'Kagawa', 'Ehime', 'Kochi', 'Fukuoka', 'Saga', 'Nagasaki',
  'Kumamoto', 'Oita', 'Miyazaki', 'Kagoshima', 'Okinawa'
];

const IMAGE_MOCK_STUDENTS = [
  { id: '526A101', studentClassCd: 1, lastName: '矢野', firstName: '朝日', lastNameKana: 'ﾔﾉ', firstNameKana: 'ｱｻﾋ', grade: 1, departmentCd: 'A', statusCd: 'active', birthDate: '2007-04-15' },
  { id: '526A102', studentClassCd: 1, lastName: '高木', firstName: '翼', lastNameKana: 'ﾀｶｷﾞ', firstNameKana: 'ﾂﾊﾞｻ', grade: 1, departmentCd: 'A', statusCd: 'active', birthDate: '2007-08-20' },
  { id: '526D101', studentClassCd: 1, lastName: '服部', firstName: '駿希', lastNameKana: 'ﾊｯﾄﾘ', firstNameKana: 'ﾄｼｷ', grade: 1, departmentCd: 'D', statusCd: 'active', birthDate: '2007-02-11' },
  { id: '526E101', studentClassCd: 1, lastName: '早坂', firstName: '隼', lastNameKana: 'ﾊﾔｻｶ', firstNameKana: 'ﾊﾔﾄ', grade: 1, departmentCd: 'E', statusCd: 'active', birthDate: '2007-03-30' },
  { id: '526E102', studentClassCd: 1, lastName: '山崎', firstName: '悠', lastNameKana: 'ﾔﾏｻﾞｷ', firstNameKana: 'ﾊﾙ', grade: 1, departmentCd: 'E', statusCd: 'active', birthDate: '2007-09-05' },
  { id: '526E103', studentClassCd: 1, lastName: '根本', firstName: '結菜', lastNameKana: 'ﾈﾓﾄ', firstNameKana: 'ﾕﾅ', grade: 1, departmentCd: 'E', statusCd: 'active', birthDate: '2007-06-12' },
  { id: '526I101', studentClassCd: 1, lastName: '稲葉', firstName: '陽希', lastNameKana: 'ｲﾅﾊﾞ', firstNameKana: 'ﾊﾙｷ', grade: 1, departmentCd: 'I', statusCd: 'active', birthDate: '2007-11-22' },
  { id: '526I102', studentClassCd: 1, lastName: '今田', firstName: '聖矢', lastNameKana: 'ｺﾝﾀﾞ', firstNameKana: 'ｾｲﾔ', grade: 1, departmentCd: 'I', statusCd: 'active', birthDate: '2007-12-01' },
  { id: '526R101', studentClassCd: 1, lastName: '佐藤', firstName: '陽月', lastNameKana: 'ｻﾄｳ', firstNameKana: 'ﾋﾂﾞｷ', grade: 1, departmentCd: 'R', statusCd: 'active', birthDate: '2007-10-18' },
  { id: '526R102', studentClassCd: 1, lastName: '長谷川', firstName: '慈温', lastNameKana: 'ﾊｾｶﾞﾜ', firstNameKana: 'ｼﾞｵﾝ', grade: 1, departmentCd: 'R', statusCd: 'active', birthDate: '2007-05-14' }
];

export default function SearchList() {
  const { t, locale } = useLanguage();
  const isJa = locale === 'ja';
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [students, setStudents] = useState([]);
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    const existing = mockDb.getStudents();
    IMAGE_MOCK_STUDENTS.forEach(student => {
      const found = existing.find(s => s.id === student.id);
      if (!found) {
        const fullStudent = {
          ...student,
          lastNameKana: student.lastNameKana,
          firstNameKana: student.firstNameKana,
          genderCd: '1',
          lockerNo: '—',
          avatarUrl: '/avatars/student_m1.jpg',
          hobbies: '読書 卓球',
          bloodType: 'A',
          rhType: '+',
          relationToGuardian: '子',
          publishedLastName: student.lastName,
          publishedFirstName: student.firstName,
          nameChangeDate: '',
          address: { postalCode: '343-0027', prefecture: '埼玉県', city: '越谷市 大房 1006-3', street: 'ｼｬﾙﾑ北越谷B棟211号室', phone: '080-2158-6962', housingType: '保証人と同居' },
          guarantor: {
            lastName: '柴崎', firstName: '孝子', lastNameKana: 'ｼﾊﾞｻﾞｷ', firstNameKana: 'ﾀｶｺ',
            birthDate: '1968-10-16', genderCd: '2',
            postalCode: '343-0027', prefecture: '埼玉県', city: '越谷市 大房 1006-3', street: 'ｼｬﾙﾑ北越谷B棟211号室',
            relation: 'Mother', phone: '048-975-4272', mobilePhone: '090-5996-1837',
            occupation: '勤務', employer: 'かっぱ寿司大里店'
          },
          emergencyContact: {
            lastName: '柴崎', firstName: '紗喜子', lastNameKana: 'ｼﾊﾞｻﾞｷ', firstNameKana: 'ｻｷｺ',
            relationToGuarantor: '配偶者', relationToStudent: '祖母',
            phone: '048-592-4631', mobilePhone: '090-8015-3881'
          },
          qualifications: [],
          family: [],
          highSchool: { name: '埼玉県 公立 越谷', prefecture: 'Saitama', teacher: '吉木', activities: '' }
        };
        mockDb.saveStudent(fullStudent);
      }
    });
    setStudents([...mockDb.getStudents()].sort((a, b) => a.id.localeCompare(b.id)));
  }, []);

  const handleSearch = (values) => {
    const list = mockDb.getStudents().filter(s => {
      // 1. Student Category (学生分類)
      if (values.studentClassCd && values.studentClassCd !== 'all') {
        if (s.studentClassCd !== parseInt(values.studentClassCd)) return false;
      }
      // 2. Department (学科)
      if (values.departmentCd && values.departmentCd !== 'all') {
        if (s.departmentCd !== values.departmentCd) return false;
      }
      // 3. Grade (学年)
      if (values.grade && values.grade !== 'all') {
        if (s.grade !== parseInt(values.grade)) return false;
      }
      // 4. Status (在籍区分)
      if (values.statusCd && values.statusCd !== 'all') {
        const isActive = s.statusCd === 'active';
        if (values.statusCd === 'active' && !isActive) return false;
        if (values.statusCd === 'inactive' && isActive) return false;
      }
      // 5. Enrollment Category (学籍区分)
      if (values.registryCd && values.registryCd !== 'all') {
        if (s.statusCd !== values.registryCd) return false;
      }
      // 6. High school prefecture
      if (values.originPref && values.originPref !== 'all') {
        if (!s.highSchool || s.highSchool.prefecture !== values.originPref) return false;
      }
      // 7. Guarantor Postal
      if (values.guarantorPostal && s.guarantor?.postalCode) {
        if (!s.guarantor.postalCode.includes(values.guarantorPostal)) return false;
      }
      // 8. Guarantor Pref
      if (values.guarantorPref && values.guarantorPref !== 'all') {
        if (!s.guarantor || s.guarantor.prefecture !== values.guarantorPref) return false;
      }
      // 9. Guarantor City
      if (values.guarantorCity && s.guarantor?.city) {
        if (!s.guarantor.city.includes(values.guarantorCity)) return false;
      }
      // 10. Origin School name
      if (values.originSchool && s.highSchool?.name) {
        if (!s.highSchool.name.includes(values.originSchool)) return false;
      }

      // --- Right Column ---
      // 11. Student ID
      if (values.id) {
        const matchType = values.matchType || 'contains';
        if (matchType === 'starts' && !s.id.startsWith(values.id)) return false;
        if (matchType === 'ends' && !s.id.endsWith(values.id)) return false;
        if (matchType === 'contains' && !s.id.includes(values.id)) return false;
      }
      // 12. Student Name Kanji
      if (values.lastNameKanji && !s.lastName.includes(values.lastNameKanji)) return false;
      if (values.firstNameKanji && !s.firstName.includes(values.firstNameKanji)) return false;
      // 13. Student Name Kana
      if (values.lastNameKana && !s.lastNameKana.includes(values.lastNameKana)) return false;
      if (values.firstNameKana && !s.firstNameKana.includes(values.firstNameKana)) return false;
      // 14. Birthdate
      if (values.birthDate) {
        const formattedBirth = values.birthDate.format('YYYY-MM-DD');
        if (s.birthDate !== formattedBirth && s.birthdate !== formattedBirth) return false;
      }
      // 15. Gender
      if (values.gender && values.gender !== 'all') {
        if (s.genderCd !== values.gender) return false;
      }
      // 16. Nationality
      if (values.foreignNationalOnly) {
        if (!s.nationality || s.nationality === 'JP' || s.nationality === '日本') return false;
      }
      // 17. Student Postal
      if (values.studentPostal && s.address?.postalCode) {
        if (!s.address.postalCode.includes(values.studentPostal)) return false;
      }
      // 18. Student Prefecture
      if (values.studentPref && values.studentPref !== 'all') {
        if (!s.address || s.address.prefecture !== values.studentPref) return false;
      }
      // 19. Student City
      if (values.studentCity && s.address?.city) {
        if (!s.address.city.includes(values.studentCity)) return false;
      }

      return true;
    });

    setStudents([...list].sort((a, b) => a.id.localeCompare(b.id)));
    message.success(isJa ? `検索結果：${list.length}件` : `Search completed: ${list.length} results`);
  };

  const handleReset = () => {
    form.resetFields();
    setStudents([...mockDb.getStudents()].sort((a, b) => a.id.localeCompare(b.id)));
  };

  const columns = [
    { 
      title: isJa ? '学籍番号' : 'Student ID', 
      dataIndex: 'id', 
      key: 'id', 
      sorter: (a, b) => a.id.localeCompare(b.id),
      render: (id) => <a style={{ textDecoration: 'underline' }} onClick={() => navigate(`/learning-support/card/${id}`)}>{id}</a>
    },
    { 
      title: isJa ? '学年' : 'Grade', 
      dataIndex: 'grade', 
      key: 'grade',
      align: 'right',
      render: (g) => g
    },
    { 
      title: isJa ? '氏名カナ' : 'Name Kana', 
      key: 'nameKana', 
      render: (_, r) => `${r.lastNameKana} ${r.firstNameKana}` 
    },
    { 
      title: isJa ? '氏名漢字' : 'Name Kanji', 
      key: 'name', 
      render: (_, r) => <a style={{ textDecoration: 'underline' }} onClick={() => navigate(`/learning-support/card/${r.id}`)}>{r.lastName} {r.firstName}</a>
    },
    { 
      title: isJa ? '学科' : 'Department', 
      dataIndex: 'departmentCd', 
      key: 'departmentCd',
      render: (d) => {
        const depts = { M: '機械工学科', E: 'E 電気情報工学科', I: 'I 情報メディア工学科', A: 'A 建築学科', D: 'D データサイエンス学科', R: 'R ロボティクス学科' };
        return depts[d] || d;
      }
    },
    { 
      title: isJa ? '学籍区分' : 'Registry Status', 
      dataIndex: 'statusCd', 
      key: 'statusCd', 
      render: (st) => {
        if (isJa) return st === 'active' ? '開始' : '休学';
        return st === 'active' ? 'Active' : 'Leave';
      }
    }
  ];

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: `
        .sl-top-banner {
          background-color: #b4c7eb;
          padding: 8px 12px;
          font-weight: bold;
          font-size: 15px;
          color: #000000;
          border: 1px solid #99b4e6;
          margin-bottom: 16px;
        }
        .sl-grid {
          display: flex;
          gap: 16px;
          margin-bottom: 16px;
        }
        .sl-col {
          flex: 1;
        }
        .sl-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #bbbbbb;
        }
        .sl-table td {
          border: 1px solid #bbbbbb;
          padding: 4px 8px;
          vertical-align: middle;
          height: 38px;
          font-size: 13px;
        }
        .sl-label {
          background-color: #e8e8e8;
          color: #333333;
          width: 140px;
          font-weight: bold;
        }
        .sl-value {
          background-color: #ffffff;
          padding: 2px 6px !important;
        }
        .sl-value .ant-form-item {
          margin-bottom: 0 !important;
        }
        .sl-btn-blue {
          background-color: #1d427d !important;
          color: #ffffff !important;
          border: none !important;
          border-radius: 2px !important;
          height: 32px;
          font-weight: bold;
          font-size: 13px;
          width: 100px;
          text-align: center;
          cursor: pointer;
        }
        .sl-btn-blue:hover {
          background-color: #2b5fa8 !important;
        }
        .sl-btn-white {
          background-color: #ffffff !important;
          color: #333333 !important;
          border: 1px solid #bbbbbb !important;
          border-radius: 2px !important;
          height: 32px;
          font-weight: bold;
          font-size: 13px;
          width: 100px;
          text-align: center;
          cursor: pointer;
        }
        .sl-btn-white:hover {
          border-color: #1d427d !important;
          color: #1d427d !important;
        }
        .sl-results-table .ant-table-thead > tr > th {
          background-color: #e8e8e8 !important;
          font-weight: bold;
          color: #333333 !important;
          border-bottom: 1px solid #bbbbbb !important;
          border-right: 1px solid #bbbbbb !important;
          text-align: left;
        }
        .sl-results-table .ant-table-tbody > tr > td {
          border-bottom: 1px solid #bbbbbb !important;
          border-right: 1px solid #bbbbbb !important;
        }
        .sl-results-table .ant-table {
          border: 1px solid #bbbbbb !important;
          border-bottom: none !important;
          border-right: none !important;
        }
      `}} />

      <div className="sl-top-banner">
        {isJa ? '【学生情報】検索・一覧' : '[Student Information] Search / List'}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <Button 
            className="sl-btn-blue" 
            onClick={() => setShowFilters(!showFilters)}
            style={{ width: '100px' }}
          >
            {showFilters ? (isJa ? '非表示' : 'Hide') : (isJa ? '表示' : 'Show')}
          </Button>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Button 
            className="sl-btn-blue" 
            onClick={() => message.success(isJa ? '一括印刷を実行しました。' : 'Bulk print executed.')}
            style={{ width: '120px' }}
          >
            {isJa ? '一括印刷' : 'Bulk Print'}
          </Button>
          <Button 
            className="sl-btn-blue" 
            type="primary" 
            onClick={() => form.submit()}
            style={{ width: '120px' }}
          >
            {isJa ? '検索' : 'Search'}
          </Button>
        </div>
      </div>

      <div style={{ display: showFilters ? 'block' : 'none', marginBottom: 16 }}>
        <SectionCard noMargin>
          <Form form={form} onFinish={handleSearch} layout="vertical">
            <div className="sl-grid">
              <div className="sl-col">
                <table className="sl-table">
                  <tbody>
                    <tr>
                      <td className="sl-label">{isJa ? '学生分類' : 'Student Category'}</td>
                      <td className="sl-value">
                        <Form.Item name="studentClassCd">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear>
                            <Select.Option value="1">{isJa ? '1 学部生' : '1 Undergraduate'}</Select.Option>
                            <Select.Option value="2">{isJa ? '2 大学院生' : '2 Graduate'}</Select.Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '学科' : 'Department'}</td>
                      <td className="sl-value">
                        <Form.Item name="departmentCd">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear>
                            <Select.Option value="A">{isJa ? 'A 建築学科' : 'A Architecture'}</Select.Option>
                            <Select.Option value="D">{isJa ? 'D データサイエンス学科' : 'D Data Science'}</Select.Option>
                            <Select.Option value="E">{isJa ? 'E 電気情報工学科' : 'E Electrical & Info'}</Select.Option>
                            <Select.Option value="I">{isJa ? 'I 情報メディア工学科' : 'I Information Media'}</Select.Option>
                            <Select.Option value="R">{isJa ? 'R ロボティクス学科' : 'R Robotics'}</Select.Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '学年' : 'Grade'}</td>
                      <td className="sl-value">
                        <Form.Item name="grade">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear>
                            <Select.Option value="1">1年</Select.Option>
                            <Select.Option value="2">2年</Select.Option>
                            <Select.Option value="3">3年</Select.Option>
                            <Select.Option value="4">4年</Select.Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '在籍区分' : 'Enrollment Status'}</td>
                      <td className="sl-value">
                        <Form.Item name="statusCd" initialValue="active">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear>
                            <Select.Option value="active">{isJa ? '在籍者のみ' : 'Enrolled only'}</Select.Option>
                            <Select.Option value="inactive">{isJa ? '在籍者以外' : 'Not Enrolled'}</Select.Option>
                            <Select.Option value="all">{isJa ? 'すべて' : 'All'}</Select.Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '学籍区分' : 'Student Registry'}</td>
                      <td className="sl-value">
                        <Form.Item name="registryCd">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear>
                            <Select.Option value="active">{isJa ? '在籍' : 'Active'}</Select.Option>
                            <Select.Option value="leave">{isJa ? '休学' : 'Leave'}</Select.Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '出身校都道府県' : 'Origin School Pref.'}</td>
                      <td className="sl-value">
                        <Form.Item name="originPref">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear showSearch>
                            {(isJa ? PREFECTURES_JA : PREFECTURES_EN).map((p, idx) => (
                              <Select.Option key={PREFECTURES_EN[idx]} value={PREFECTURES_EN[idx]}>{p}</Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '保証人郵便番号' : 'Guarantor Postal'}</td>
                      <td className="sl-value">
                        <Form.Item name="guarantorPostal">
                          <Input placeholder="e.g. 343-0027" />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '保証人都道府県' : 'Guarantor Pref.'}</td>
                      <td className="sl-value">
                        <Form.Item name="guarantorPref">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear showSearch>
                            {(isJa ? PREFECTURES_JA : PREFECTURES_EN).map((p, idx) => (
                              <Select.Option key={PREFECTURES_EN[idx]} value={PREFECTURES_EN[idx]}>{p}</Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '保証人市区町村' : 'Guarantor City'}</td>
                      <td className="sl-value">
                        <Form.Item name="guarantorCity">
                          <Input />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '出身校' : 'Origin High School'}</td>
                      <td className="sl-value">
                        <Form.Item name="originSchool">
                          <Input />
                        </Form.Item>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="sl-col">
                <table className="sl-table">
                  <tbody>
                    <tr>
                      <td className="sl-label">{isJa ? '学籍番号' : 'Student ID'}</td>
                      <td className="sl-value" style={{ display: 'flex', gap: 6, border: 'none', alignItems: 'center' }}>
                        <Form.Item name="matchType" initialValue="contains" style={{ width: '100px' }}>
                          <Select size="small">
                            <Select.Option value="contains">{isJa ? '部分一致' : 'Partial'}</Select.Option>
                            <Select.Option value="starts">{isJa ? '前方一致' : 'Prefix'}</Select.Option>
                            <Select.Option value="ends">{isJa ? '後方一致' : 'Suffix'}</Select.Option>
                          </Select>
                        </Form.Item>
                        <Form.Item name="id" style={{ flex: 1 }}>
                          <Input />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '氏名姓・名(漢字)' : 'Name Kanji (Last/First)'}</td>
                      <td className="sl-value" style={{ display: 'flex', gap: 6, border: 'none' }}>
                        <Form.Item name="lastNameKanji" style={{ flex: 1 }}>
                          <Input placeholder={isJa ? '姓' : 'Last'} />
                        </Form.Item>
                        <Form.Item name="firstNameKanji" style={{ flex: 1 }}>
                          <Input placeholder={isJa ? '名' : 'First'} />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '氏名姓・名(半角ｶﾅ)' : 'Name Kana (Last/First)'}</td>
                      <td className="sl-value" style={{ display: 'flex', gap: 6, border: 'none' }}>
                        <Form.Item name="lastNameKana" style={{ flex: 1 }}>
                          <Input placeholder={isJa ? '姓' : 'Last'} />
                        </Form.Item>
                        <Form.Item name="firstNameKana" style={{ flex: 1 }}>
                          <Input placeholder={isJa ? '名' : 'First'} />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '生年月日' : 'Birth Date'}</td>
                      <td className="sl-value">
                        <Form.Item name="birthDate">
                          <DatePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '性別' : 'Gender'}</td>
                      <td className="sl-value">
                        <Form.Item name="gender">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear>
                            <Select.Option value="1">{isJa ? '男' : 'Male'}</Select.Option>
                            <Select.Option value="2">{isJa ? '女' : 'Female'}</Select.Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '国籍' : 'Foreign National'}</td>
                      <td className="sl-value">
                        <Form.Item name="foreignNationalOnly" valuePropName="checked">
                          <Checkbox />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '学生郵便番号' : 'Student Postal'}</td>
                      <td className="sl-value">
                        <Form.Item name="studentPostal">
                          <Input placeholder="e.g. 343-0027" />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '学生都道府県' : 'Student Pref.'}</td>
                      <td className="sl-value">
                        <Form.Item name="studentPref">
                          <Select placeholder={isJa ? '選択' : 'Select'} allowClear showSearch>
                            {(isJa ? PREFECTURES_JA : PREFECTURES_EN).map((p, idx) => (
                              <Select.Option key={PREFECTURES_EN[idx]} value={PREFECTURES_EN[idx]}>{p}</Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '学生市区町村' : 'Student City'}</td>
                      <td className="sl-value">
                        <Form.Item name="studentCity">
                          <Input />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="sl-label">{isJa ? '卒業証明書等印刷日' : 'Grad. Cert Print Date'}</td>
                      <td className="sl-value" style={{ display: 'flex', flexDirection: 'column', gap: 4, border: 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Form.Item name="gradPrintFrom" style={{ flex: 1 }}>
                            <DatePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
                          </Form.Item>
                          <span>{isJa ? 'から' : 'From'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Form.Item name="gradPrintTo" style={{ flex: 1 }}>
                            <DatePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
                          </Form.Item>
                          <span>{isJa ? 'まで' : 'To'}</span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Form>
        </SectionCard>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ 
          backgroundColor: '#e8e8e8', 
          border: '1px solid #bbbbbb', 
          padding: '4px 12px', 
          fontSize: '13px', 
          fontWeight: 'bold', 
          color: '#333', 
          width: '120px', 
          textAlign: 'center',
          display: 'inline-block',
          borderRight: 'none',
          height: '32px',
          lineHeight: '22px'
        }}>
          {isJa ? '検索結果件数' : 'Results Count'}
        </span>
        <span style={{ 
          border: '1px solid #bbbbbb', 
          padding: '4px 16px', 
          fontSize: '14px', 
          fontWeight: 'bold', 
          color: '#000', 
          width: '120px', 
          textAlign: 'center',
          backgroundColor: '#ffffff',
          display: 'inline-block',
          height: '32px',
          lineHeight: '22px'
        }}>
          {students.length}
        </span>
      </div>

      <div className="sl-results-table" style={{ marginTop: 12 }}>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={students}
          pagination={{ pageSize: 10 }}
          bordered
          size="small"
        />
      </div>
    </div>
  );
}
