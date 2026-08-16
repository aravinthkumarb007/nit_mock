import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Table, Button, Select, Input, Checkbox, Space, Row, Col, Tag, Modal, message } from 'antd';
import { SearchOutlined, ClearOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmDelete, confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import {
  CATEGORY_OPTIONS,
  CATEGORY_MAP,
  DEPARTMENTS,
  resolveVisibleCategories,
  expandAggregateCategory,
  sortDispatches,
  applyExcludeUnprintable,
  buildAddress,
  canAddNewUnderCategory,
  SORT_OPTIONS,
} from './correspondenceLogic';

const STOP_OPTIONS = [
  { value: '発送', label: '発送 (Sending)' },
  { value: '停止', label: '停止 (Stopped)' },
  { value: '不明', label: '不明 (Unknown)' },
];

// Tack-seal / mailing-label print modal. R231's own drill-through (D02)
// confirms this button should hand off to a SEPARATE Cognos report (11
// named parameters — 印刷設定/印刷順/発送分類CD/印刷種類/部署略称有無/連番/
// 発送停止区分/印刷不可除外/卒業生有無/kencd/s_name/会社名/氏名), and that
// report's own design workbook was never supplied (see businessRules/
// correspondence.js openQuestions). Rather than block printing entirely on
// that missing spec, this restores the same client-side "old way" print
// behavior the previous mock implemented: a live label-sheet preview
// rendered right here, opened in a new window and sent to window.print().
// It is a stand-in for the real Cognos report, not a rebuild of it — the
// filters below (category / shipping status / columns / start position)
// mirror the KINDS of controls DT1-DT6 imply that report takes, not its
// exact confirmed layout.
function TackSealModal({ open, onClose, dispatches }) {
  const { t } = useLanguage();
  const [catFilter, setCatFilter] = useState([]);
  const [stopFilter, setStopFilter] = useState(['発送']);
  const [cols, setCols] = useState(3);
  const [startPos, setStartPos] = useState(1);
  const printRef = useRef(null);

  const filtered = dispatches.filter((d) => {
    const matchCat = catFilter.length === 0 || catFilter.includes(d.classificationCd);
    const matchStop = stopFilter.length === 0 || stopFilter.includes(d.stopStatus);
    return matchCat && matchStop;
  });

  const doPrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open('', '_blank', 'width=800,height=600');
    win.document.write(`
      <html><head><title>タックシール印刷</title>
      <style>
        body { margin: 0; font-family: serif; }
        .grid { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 4px; padding: 8px; }
        .label { border: 1px solid #999; padding: 10px 12px; min-height: 80px; box-sizing: border-box; font-size: 11px; }
        .label.blank { border: 1px dashed #ddd; }
        .postal { font-size: 12px; margin-bottom: 4px; }
        .address { margin-bottom: 4px; line-height: 1.4; }
        .org { margin-bottom: 4px; }
        .name { font-size: 13px; font-weight: bold; text-align: right; margin-top: 6px; }
      </style></head><body>${content}</body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const handlePrint = () => {
    confirmPrint({
      t,
      detail: `対象 ${filtered.length} 件のタックシールを印刷します。( Print tack seal labels for ${filtered.length} record(s). )`,
      onOk: doPrint,
    });
  };

  const blankCount = Math.max(0, startPos - 1);
  const labelItems = [];
  for (let i = 0; i < blankCount; i++) {
    labelItems.push(<div key={`blank-${i}`} className="label blank" />);
  }
  filtered.forEach((d) => {
    const isSchool = ['1', '2', '22'].includes(d.classificationCd);
    labelItems.push(
      <div key={d.id} className="label">
        <div className="postal">〒 {d.postalCode}</div>
        <div className="address">{buildAddress(d)}</div>
        {!isSchool && d.companyName && <div className="org">{d.companyName}</div>}
        {isSchool && d.highSchoolName && <div className="org">{d.highSchoolName}</div>}
        <div className="name">{d.name} 様</div>
      </div>
    );
  });

  return (
    <Modal
      title={<span style={{ color: 'var(--color-primary)', fontWeight: 700 }}>Tack Seal Print ( タックシール印刷 )</span>}
      open={open}
      onCancel={onClose}
      width={780}
      footer={
        <Space>
          <Button icon={<PrinterOutlined />} type="primary" onClick={handlePrint}>{t('print')}</Button>
          <Button onClick={onClose}>{t('close')}</Button>
        </Space>
      }
    >
      <div style={{ background: '#f5f7fa', border: '1px solid #e0e6f0', borderRadius: 4, padding: '12px 16px', marginBottom: 16 }}>
        <Row gutter={[16, 8]} align="middle">
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>Category ( 発送分類 )</Col>
          <Col span={19}>
            <Checkbox.Group
              options={CATEGORY_OPTIONS.filter(o => !o.aggregate).map(o => ({ label: `${o.value} ${o.label}`, value: o.value }))}
              value={catFilter}
              onChange={setCatFilter}
              style={{ fontSize: 11 }}
            />
          </Col>
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>Dispatch Status ( 発送停止区分 )</Col>
          <Col span={19}>
            <Checkbox.Group
              options={STOP_OPTIONS.map(o => ({ label: o.label, value: o.value }))}
              value={stopFilter}
              onChange={setStopFilter}
              style={{ fontSize: 11 }}
            />
          </Col>
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>Columns ( 列数 )</Col>
          <Col span={7}>
            <Select value={cols} onChange={setCols} style={{ width: 80 }}>
              {[2, 3, 4].map(n => <Select.Option key={n} value={n}>{n} cols</Select.Option>)}
            </Select>
          </Col>
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>Start Position ( 印刷開始位置 )</Col>
          <Col span={7}>
            <Select value={startPos} onChange={setStartPos} style={{ width: 90 }}>
              {Array.from({ length: cols * 3 }, (_, i) => i + 1).map(n => <Select.Option key={n} value={n}>No. {n}</Select.Option>)}
            </Select>
          </Col>
        </Row>
        <div style={{ marginTop: 8, fontSize: 11, color: '#666' }}>
          Target records (対象件数): <strong>{filtered.length}</strong>
        </div>
      </div>

      <div style={{ border: '1px solid #d0d0d0', borderRadius: 4, padding: 8, background: '#fff', maxHeight: 340, overflowY: 'auto' }}>
        <div ref={printRef} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 4 }}>
          {labelItems}
        </div>
      </div>
    </Modal>
  );
}

// R231 — 【日工大通信】発送先管理: search/prompt screen (02.プロンプト設計) +
// results list (03.レポート設計(検索結果)).
//
// Route: /correspondence (redirects here), /correspondence/search — the
// entry point for the whole module, matching the split-route pattern
// already used for Candidates/Scholarships (search screen is the sidebar
// destination; Add/Edit and the Confirmation screen are reached only via
// this screen's own buttons and rows, never browsed to directly).
export default function CorrespondenceSearch() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  // No real session/department context exists in this mock yet — the
  // department selector below is a deliberate stand-in for whatever the
  // real login session would supply, so the department-based visibility
  // rule (R231 §5 department-flag callout) has something to filter against
  // instead of silently showing every category to everyone the way the
  // previous mock did.
  const [department, setDepartment] = useState(DEPARTMENTS[0].key);
  const visibleCategories = useMemo(() => resolveVisibleCategories(department), [department]);

  const [dispatches, setDispatches] = useState([]);

  // P01-P09 search fields.
  const [category, setCategory] = useState('');
  const [stopStatus, setStopStatus] = useState('');
  const [showSerial, setShowSerial] = useState(false); // P03 連番
  const [excludeUnprintable, setExcludeUnprintable] = useState(false); // P04
  const [nameFilter, setNameFilter] = useState(''); // P05 校長名／氏名
  const [prefFilter, setPrefFilter] = useState(''); // P07 都道府県（学校）— category 1/2/22 only
  const [schoolNameFilter, setSchoolNameFilter] = useState(''); // P08 — category 1/2/22 only
  const [companyNameFilter, setCompanyNameFilter] = useState(''); // P06 — category not in 1/2/22
  const [sortOrder, setSortOrder] = useState('0'); // P09

  const [results, setResults] = useState(null); // null = not yet searched
  const [tackOpen, setTackOpen] = useState(false);

  const reload = () => setDispatches(mockDb.getDispatches ? mockDb.getDispatches() : []);
  useEffect(() => { reload(); }, []);

  const isSchoolCategorySelected = ['1', '2', '22'].includes(category);

  const runSearch = (list) => {
    let out = list;
    if (category) {
      const expanded = expandAggregateCategory(category);
      out = out.filter(d => expanded.includes(d.classificationCd));
    }
    if (stopStatus) out = out.filter(d => d.stopStatus === stopStatus);
    out = applyExcludeUnprintable(out, excludeUnprintable);
    if (nameFilter) out = out.filter(d => (d.name || '').includes(nameFilter));
    if (isSchoolCategorySelected) {
      if (prefFilter) out = out.filter(d => d.highSchoolPref === prefFilter);
      if (schoolNameFilter) out = out.filter(d => (d.highSchoolName || '').includes(schoolNameFilter));
    } else if (companyNameFilter) {
      out = out.filter(d => (d.companyName || '').includes(companyNameFilter));
    }
    out = sortDispatches(out, sortOrder);
    return out;
  };

  const handleSearch = () => setResults(runSearch(dispatches));
  const handleReset = () => {
    setCategory('');
    setStopStatus('');
    setShowSerial(false);
    setExcludeUnprintable(false);
    setNameFilter('');
    setPrefFilter('');
    setSchoolNameFilter('');
    setCompanyNameFilter('');
    setSortOrder('0');
    setResults(null);
  };

  const displayList = results !== null ? results : sortDispatches(dispatches, sortOrder);

  const handleDelete = (rec) => {
    confirmDelete({
      t,
      itemLabel: rec.name,
      onOk: () => {
        mockDb.deleteDispatch(rec.id);
        reload();
        message.success('発送先を削除しました。 (Recipient deleted.)');
        if (results !== null) setResults(prev => prev.filter(r => r.id !== rec.id));
      },
    });
  };

  const columns = [
    { title: 'No.', key: 'no', width: 50, render: (_, __, i) => i + 1 },
    {
      title: '発送分類 (Category)',
      dataIndex: 'classificationCd',
      width: 220,
      render: (cd) => <Tag color="blue" style={{ fontSize: 11 }}>{cd} {CATEGORY_MAP[cd] || cd}</Tag>,
    },
    {
      title: '校長名／氏名 (Principal / Name)',
      dataIndex: 'name',
      width: 140,
      ellipsis: true,
      render: (text, record) => (
        <Button type="link" style={{ padding: 0 }} onClick={() => navigate(`/correspondence/edit/${record.id}`)}>
          {text}
        </Button>
      ),
    },
    {
      title: '学校名／会社名 (School / Company)',
      key: 'org',
      width: 180,
      ellipsis: true,
      render: (_, r) => {
        const isSchool = ['1', '2', '22'].includes(r.classificationCd);
        const label = isSchool ? r.highSchoolName : r.companyName;
        // R231 D05 (【卒業生教員管理】学校マスタ更新, added v1.1/H-C-00090):
        // clicking a school name here drills through to the Alumni module's
        // school-master EDIT screen (R236), carrying the school code —
        // previously a stub message since that screen didn't exist as a
        // real route; now navigates for real.
        return (
          <Button
            type="link"
            style={{ padding: 0 }}
            disabled={!isSchool || !r.highSchoolCd}
            onClick={() => isSchool && r.highSchoolCd && navigate(`/alumni/schools/${r.highSchoolCd}`)}
          >
            {label || '—'}
          </Button>
        );
      },
    },
    { title: '〒 (Postal Code)', dataIndex: 'postalCode', width: 90 },
    { title: '都道府県 (Prefecture)', dataIndex: 'prefecture', width: 90 },
    { title: '住所 (Address)', key: 'address', ellipsis: true, render: (_, r) => buildAddress(r) },
    {
      title: '発送区分 (Status)',
      dataIndex: 'stopStatus',
      width: 90,
      render: (s) => <Tag color={s === '発送' ? 'green' : s === '停止' ? 'red' : 'default'}>{s}</Tag>,
    },
    { title: '備考 (Remarks)', dataIndex: 'remarks', width: 120, ellipsis: true, render: (v) => v || '—' },
    ...(showSerial ? [{ title: '連番 (Serial No.)', key: 'serial', width: 70, render: (_, __, i) => i + 1 }] : []),
    {
      title: t('actions') || 'Actions',
      key: 'actions',
      width: 80,
      render: (_, r) => (
        <Button danger size="small" onClick={() => handleDelete(r)}>{t('delete')}</Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('cor_title')}
        subtitle={t('cor_subtitle')}
        action={
          <Space>
            {canAddNewUnderCategory(category) && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/correspondence/new', { state: { classificationCd: category || undefined } })}>
                {t('add')}
              </Button>
            )}
            <Button icon={<PrinterOutlined />} onClick={() => setTackOpen(true)}>
              {t('print')}
            </Button>
          </Space>
        }
      />

      <SectionCard title="Login Department (session stand-in — not part of R231's own fields; see code comment)">
        <Select value={department} onChange={(v) => { setDepartment(v); setCategory(''); }} style={{ width: 480 }}>
          {DEPARTMENTS.map(d => <Select.Option key={d.key} value={d.key}>{d.label}</Select.Option>)}
        </Select>
      </SectionCard>

      <SectionCard title="Search Conditions (検索条件)">
        <Row gutter={[16, 12]}>
          <Col xs={24} md={8}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>発送分類 (Mailing Category) *</div>
            <Select allowClear placeholder="選択 (Select)" value={category || undefined} onChange={(v) => setCategory(v || '')} style={{ width: '100%' }}>
              {visibleCategories.map(c => <Select.Option key={c.value} value={c.value}>{c.value} {c.label}</Select.Option>)}
            </Select>
          </Col>
          <Col xs={24} md={8}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>発送停止区分 (Shipping-Stop Status)</div>
            <Select allowClear placeholder="すべて (All)" value={stopStatus || undefined} onChange={(v) => setStopStatus(v || '')} style={{ width: '100%' }}>
              {STOP_OPTIONS.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
            </Select>
          </Col>
          <Col xs={24} md={8}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>ソート順 (Sort Order)</div>
            <Select value={sortOrder} onChange={setSortOrder} style={{ width: '100%' }}>
              {SORT_OPTIONS.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
            </Select>
          </Col>

          <Col xs={24} md={8}>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>{category === '1' ? '校長名 (Principal Name)' : '氏名 (Name)'}</div>
            <Input placeholder="部分一致 (contains)" value={nameFilter} onChange={(e) => setNameFilter(e.target.value)} />
          </Col>

          {isSchoolCategorySelected ? (
            <>
              <Col xs={24} md={8}>
                <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>都道府県（学校） (Prefecture — School)</div>
                <Input placeholder="部分一致 (contains)" value={prefFilter} onChange={(e) => setPrefFilter(e.target.value)} />
              </Col>
              <Col xs={24} md={8}>
                <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>学校名 (School Name)</div>
                <Input placeholder="部分一致 (contains)" value={schoolNameFilter} onChange={(e) => setSchoolNameFilter(e.target.value)} />
              </Col>
            </>
          ) : (
            <Col xs={24} md={8}>
              <div style={{ marginBottom: 4, fontSize: 12, color: '#666' }}>会社名・学校名 (Company/School Name)</div>
              <Input placeholder="部分一致 (contains)" value={companyNameFilter} onChange={(e) => setCompanyNameFilter(e.target.value)} />
            </Col>
          )}

          <Col xs={24} md={8}>
            <Checkbox checked={showSerial} onChange={(e) => setShowSerial(e.target.checked)}>
              連番 (Show serial number on labels)
            </Checkbox>
          </Col>
          <Col xs={24} md={8}>
            <Checkbox checked={excludeUnprintable} onChange={(e) => setExcludeUnprintable(e.target.checked)}>
              印刷不可除外 (Exclude un-printable — no postal code, or shipping stopped)
            </Checkbox>
          </Col>
        </Row>

        <Row justify="end" style={{ marginTop: 16 }}>
          <Space>
            <Button icon={<ClearOutlined />} onClick={handleReset}>{t('reset')}</Button>
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('search')}</Button>
          </Space>
        </Row>
      </SectionCard>

      <SectionCard title={`発送対象数 (Target Count): ${displayList.length} 件`} noMargin bodyStyle={{ padding: 0 }}>
        <Table
          bordered
          size="small"
          dataSource={displayList}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 15 }}
          scroll={{ x: 1000 }}
          locale={{ emptyText: t('noResults') }}
        />
      </SectionCard>

      <TackSealModal open={tackOpen} onClose={() => setTackOpen(false)} dispatches={displayList} />
    </div>
  );
}
