import React, { useEffect, useMemo, useState } from 'react';
import { Select, Input, Checkbox, Space, Row, Col, Button, Descriptions, Alert, message, Radio } from 'antd';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmDelete } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';

const PREFECTURES = [
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県',
  '埼玉県', '千葉県', '東京都', '神奈川県', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県',
  '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
  '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県',
  '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
];

// R236 (kbn=0/1/9 all documented as display values) vs R237's own
// registration dropdown (offers only 0/1) — a genuine, unresolved
// documentation gap (see businessRules/alumni.js openQuestions: "how can a
// school record acquire the 9/その他 value if the only registration screen
// never offers it?"). This rebuild reproduces that exact asymmetry rather
// than silently adding a 3rd option to "fix" it: kbn=9 can be displayed
// (existing seed/imported rows) but not chosen when registering new.
const SCHOOL_KBN_DISPLAY = { '0': '0 小・中学校', '1': '1 高等学校', '9': '9 その他' };
const SCHOOL_KBN_REGISTER_OPTIONS = [
  { value: '0', label: '0 小・中学校' },
  { value: '1', label: '1 高等学校' },
];

// Postal code -> address stub, mirrors CorrespondenceForm.jsx's own stand-in
// for the real 郵便番号MST (~141,103 rows per businessRules) — kept as a
// SEPARATE small sample here since the two screens search different things
// (this one only needs city/town for the school's OWN address).
const POSTAL_MAP = {
  3458501: { city: '南埼玉郡宮代町', town: '学園台' },
  1000001: { city: '千代田区', town: '千代田' },
  1050011: { city: '港区', town: '芝公園' },
  '011100': { city: '札幌市中央区', town: '大通西' },
};

// R236 (Update) + R237 (New Registration) — combined into one component,
// mirroring CorrespondenceForm.jsx's own R232/R233 pattern: both design
// sheets document nearly identical field sets funneling into the SAME
// confirmation screen (02_3), differing in which fields are shown/required.
//
// Route: /alumni/schools/new (isNew=true) and /alumni/schools/:cd (edit an
// existing school-master row by its school code). Both Correspondence's
// school-search widget (CorrespondenceForm.jsx) and Alumni's own search
// screen (AlumniSearch.jsx) drill through here — this screen is the ONLY
// write path for mockDb's shared schoolMasters array (see
// businessRules/alumni.js's screenBehavior: 3 independently-produced
// sources all agree on this ownership split).
export default function AlumniSchoolMaster() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { cd } = useParams();
  const isNew = !cd || cd === 'new';

  const [view, setView] = useState('form'); // 'form' | 'confirm'
  const allSchools = useMemo(() => mockDb.getSchoolMasters(), []);
  const existing = useMemo(() => (isNew ? null : allSchools.find(s => s.cd === cd)), [isNew, cd, allSchools]);

  const [deleteRecord, setDeleteRecord] = useState(false); // R237 Update screen only

  const [kbn, setKbn] = useState(existing?.kbn || '1');
  const [schoolCd, setSchoolCd] = useState(existing?.cd || '');
  const [name, setName] = useState(existing?.name || '');
  const [establishment, setEstablishment] = useState(existing?.establishment || '');
  const [schedule, setSchedule] = useState(existing?.schedule || '');
  const [postalCode, setPostalCode] = useState(existing?.postalCode || '');
  const [pref, setPref] = useState(existing?.pref || '');
  const [addressMode, setAddressMode] = useState('1'); // I09: 1=番地以下を入力する, 2=全入力する — not itself an updatable field
  const [cityTown, setCityTown] = useState(''); // looked-up 市区町村+町域名 when addressMode=1
  const [address, setAddress] = useState(existing?.address || '');

  const [errors, setErrors] = useState([]);

  useEffect(() => {
    if (!isNew && !existing) {
      message.error(`学校コード「${cd}」が見つかりません。 (School code "${cd}" not found.)`);
      navigate('/alumni');
    }
  }, [isNew, existing, cd, navigate]);

  const handlePostalLookup = () => {
    const raw = (postalCode || '').replace(/[-\s]/g, '');
    const found = POSTAL_MAP[raw];
    if (found) {
      setCityTown(`${found.city}${found.town}`);
      message.success('住所を自動入力しました。 (Address auto-filled.)');
    } else {
      message.warning('該当する住所が見つかりませんでした。 (No matching address found.)');
    }
  };

  // R236/R237 §1 field-level constraints — the only validation documented
  // in either workbook.
  const validate = () => {
    const errs = [];
    if (!deleteRecord) {
      if (isNew && !schoolCd.trim()) errs.push('学校コード (School Code) is required.');
      if (isNew && schoolCd.length > 10) errs.push('学校コード exceeds 10 characters.');
      if (!pref) errs.push('都道府県 (Prefecture) is required.');
      if (name.length > 255) errs.push('学校名 exceeds 255 characters.');
      if (establishment.length > 20) errs.push('設立 exceeds 20 characters.');
      if (postalCode.length > 255) errs.push('郵便番号 exceeds 255 characters.');
      const fullAddress = addressMode === '1' ? `${cityTown}${address}` : address;
      if (fullAddress.length > 255) errs.push('学校住所 exceeds 255 characters.');
    }
    return errs;
  };

  const goToConfirm = () => {
    const errs = validate();
    setErrors(errs);
    if (errs.length > 0) {
      message.error('入力内容にエラーがあります。エラーメッセージを確認してください。');
      return;
    }
    setView('confirm');
  };

  const computedAddress = addressMode === '1' ? `${cityTown}${address}` : address;

  const doSave = () => {
    if (deleteRecord && !isNew) {
      mockDb.deleteSchoolMaster(cd);
      message.success('学校マスタを削除しました。 (School record deleted.)');
      navigate('/alumni');
      return;
    }
    mockDb.saveSchoolMaster({
      kbn, cd: isNew ? schoolCd : cd, name, establishment, schedule,
      postalCode, pref, address: computedAddress,
    });
    message.success(isNew ? '学校マスタを登録しました。 (School registered.)' : '学校マスタを更新しました。 (School updated.)');
    navigate('/alumni');
  };

  const handleSave = () => {
    const detail = deleteRecord
      ? 'このレコードを削除します。よろしいですか？※以下に入力がある場合は、無効となります。'
      : isNew
        ? '以下の内容で登録します。よろしいですか？'
        : '以下の内容で更新します。よろしいですか？';
    confirmSave({ t, detail, onOk: doSave });
  };

  return (
    <div>
      <PageHeader
        title={t('alm_schoolMasterTitle')}
        subtitle="The single write path for the school-address master shared with Correspondence's school-search widget and Alumni's own search screen."
        action={<Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/alumni')}>{t('back')}</Button>}
      />

      {view === 'form' && (
        <SectionCard title={isNew ? 'New School Details' : 'Update School Details'}>
          {errors.length > 0 && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
              message="入力内容にエラーがあります。エラーメッセージを確認してください。"
              description={<ul style={{ margin: 0 }}>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
            />
          )}

          {!isNew && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
              message={
                <Checkbox checked={deleteRecord} onChange={(e) => setDeleteRecord(e.target.checked)}>
                  削除 (Delete this record) — このレコードを削除します※以下に入力がある場合は、無効となります。
                </Checkbox>
              }
            />
          )}

          <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="学校区分 (School Category) *">
              {isNew ? (
                <Select value={kbn} onChange={setKbn} style={{ width: '100%' }} disabled={deleteRecord}>
                  {SCHOOL_KBN_REGISTER_OPTIONS.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                </Select>
              ) : (
                // R236 confirms 学校区分 is part of the composite PK on Update
                // (registration-only, not editable afterward) — displayed
                // read-only here, including the 9/その他 value if a record
                // somehow carries it (see the code comment at the top of
                // this file re: the documented dropdown/display asymmetry).
                <span>{SCHOOL_KBN_DISPLAY[kbn] || kbn}</span>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="学校コード (School Code) *">
              {isNew ? (
                <Input value={schoolCd} onChange={(e) => setSchoolCd(e.target.value)} maxLength={10} placeholder="例: 112104" disabled={deleteRecord} />
              ) : (
                <span>{cd}</span>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="学校名 (School Name)" span={2}>
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={255} placeholder="例: 日本工業大学高等学校" disabled={deleteRecord} />
            </Descriptions.Item>
            <Descriptions.Item label="設立 (Establishment)">
              <Input value={establishment} onChange={(e) => setEstablishment(e.target.value)} maxLength={20} placeholder="例: 公立 / 私立" disabled={deleteRecord} />
            </Descriptions.Item>
            <Descriptions.Item label="全日制/定時制 (Schedule)">
              <Select allowClear value={schedule || undefined} onChange={setSchedule} style={{ width: '100%' }} disabled={deleteRecord}>
                <Select.Option value="全日制">全日制</Select.Option>
                <Select.Option value="定時制">定時制</Select.Option>
                <Select.Option value="通信制">通信制</Select.Option>
              </Select>
            </Descriptions.Item>
          </Descriptions>

          <Descriptions bordered size="small" column={2}>
            <Descriptions.Item label="郵便番号 (Postal Code)">
              <Space.Compact style={{ width: '100%' }}>
                <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} maxLength={255} disabled={deleteRecord} />
                <Button onClick={handlePostalLookup} disabled={deleteRecord || addressMode !== '1'}>Lookup</Button>
              </Space.Compact>
            </Descriptions.Item>
            <Descriptions.Item label="都道府県 (Prefecture) *">
              <Select value={pref || undefined} onChange={setPref} style={{ width: '100%' }} disabled={deleteRecord}>
                {PREFECTURES.map(p => <Select.Option key={p} value={p}>{p}</Select.Option>)}
              </Select>
            </Descriptions.Item>
            <Descriptions.Item label="住所表示切替 (Address Input Mode)" span={2}>
              <Radio.Group value={addressMode} onChange={(e) => setAddressMode(e.target.value)} disabled={deleteRecord}>
                <Radio value="1">番地以下を入力する (Look up city/town by postal code, then enter the rest)</Radio>
                <Radio value="2">全入力する (Enter the full address manually)</Radio>
              </Radio.Group>
            </Descriptions.Item>
            {addressMode === '1' && (
              <Descriptions.Item label="市区町村・町域名 (Looked-up City/Town)" span={2}>
                <Input readOnly value={cityTown} placeholder="郵便番号検索後に表示されます" />
              </Descriptions.Item>
            )}
            <Descriptions.Item label={addressMode === '1' ? '番地以下 (Remaining Address)' : '学校住所 (Full Address)'} span={2}>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={255} disabled={deleteRecord} />
            </Descriptions.Item>
          </Descriptions>

          <Row justify="end" style={{ marginTop: 24 }}>
            <Space>
              <Button onClick={() => navigate('/alumni')}>{t('cancel')}</Button>
              <Button type="primary" onClick={goToConfirm}>Proceed to Confirmation</Button>
            </Space>
          </Row>
        </SectionCard>
      )}

      {view === 'confirm' && (
        <SectionCard title="Review School Details (入力確認)">
          <Alert
            type={deleteRecord ? 'warning' : 'info'}
            showIcon
            style={{ marginBottom: 16 }}
            message={deleteRecord ? 'このレコードを削除します。よろしいですか？' : (isNew ? '以下の内容で登録します。よろしいですか？' : '以下の内容で更新します。よろしいですか？')}
          />
          {!deleteRecord && (
            <Descriptions bordered column={2} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="学校区分">{SCHOOL_KBN_DISPLAY[kbn]}</Descriptions.Item>
              <Descriptions.Item label="学校コード">{isNew ? schoolCd : cd}</Descriptions.Item>
              <Descriptions.Item label="学校名" span={2}>{name || '—'}</Descriptions.Item>
              <Descriptions.Item label="設立">{establishment || '—'}</Descriptions.Item>
              <Descriptions.Item label="全日制/定時制">{schedule || '—'}</Descriptions.Item>
              <Descriptions.Item label="郵便番号">{postalCode || '—'}</Descriptions.Item>
              <Descriptions.Item label="都道府県">{pref}</Descriptions.Item>
              <Descriptions.Item label="学校住所" span={2}>{computedAddress || '—'}</Descriptions.Item>
            </Descriptions>
          )}
          <Row justify="end">
            <Space>
              <Button onClick={() => setView('form')}>戻る (Back)</Button>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>保存 (Save)</Button>
            </Space>
          </Row>
        </SectionCard>
      )}
    </div>
  );
}
