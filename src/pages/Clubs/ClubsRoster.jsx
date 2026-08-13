import React, { useState, useEffect, useCallback } from 'react';
import {
  Button, Form, Select, Space, Tag, Empty
} from 'antd';
import {
  SearchOutlined, PrinterOutlined, ClearOutlined, PlusOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';

const { Option } = Select;

const cognosStyle = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Meiryo, "MS PGothic", sans-serif',
  fontSize: 13,
};

const DEPT_LABELS = { M: 'Mechanical (M)', E: 'Electrical (E)', I: 'Information (I)', A: 'Advanced (A)' };

// R223 — Club Member Roster (構成会員名簿)
export default function ClubsRoster() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [clubOptions, setClubOptions] = useState([]);
  const [grouped, setGrouped] = useState([]); // [{ club, members[] }]
  const [searched, setSearched] = useState(false);
  const [searchForm] = Form.useForm();

  // Module 5 report (screenBehavior — R223's "Screen input required" tag is
  // CONFIRMED accurate): R223's own design defines two drill-throughs,
  // neither previously implemented in this file — clicking a member's
  // Student ID opens R222's update screen for that row, and a page-level
  // Add button opens R222's registration screen for a new member. Both use
  // react-router navigation to /clubs/members (the only navigation pattern
  // used elsewhere in this Clubs folder — see ClubsMembers.jsx's modal/
  // route setup), passing the target record via route state so
  // ClubsMembers.jsx can pre-select/open its edit (or add) modal on load.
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

  // ── Search / Display ───────────────────────────────────────────────────────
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

    // Group by club
    const clubMap = {};
    filtered.forEach(m => {
      if (!clubMap[m.clubCode]) {
        clubMap[m.clubCode] = { clubCode: m.clubCode, clubName: m.clubName, members: [] };
      }
      clubMap[m.clubCode].members.push(m);
    });

    // Sort: captain first within each club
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

  // ── Club type options from masters ─────────────────────────────────────────
  const clubTypeOptions = [...new Set(clubOptions.map(c => c.clubType))];

  // ── Print styles injected into <head> ─────────────────────────────────────
  // (uses @media print to hide non-roster elements)

  return (
    <div style={cognosStyle}>
      {/* ── Print stylesheet (injected once) ── */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-section { page-break-inside: avoid; }
          body { font-family: "MS PGothic", Meiryo, sans-serif; font-size: 12pt; }
          .roster-header-bar { background: #003580 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* ── Page Header ── */}
      <div
        className="roster-header-bar"
        style={{
          background: 'var(--color-primary)',
          color: '#fff',
          padding: '6px 12px',
          marginBottom: 12,
          fontWeight: 'bold',
          fontSize: 14,
        }}
      >
        【学内クラブ活動】Club Member Roster (R223) — 構成会員名簿
      </div>

      {/* ── Search Panel ── */}
      <div
        className="no-print"
        style={{
          border: '1px solid var(--color-border)',
          padding: '10px 14px',
          marginBottom: 12,
          background: 'var(--color-bg-container)',
        }}
      >
        <Form form={searchForm} layout="inline" onFinish={handleSearch}>
          <Form.Item name="clubCode" label={<span style={cognosStyle}>Club Code (クラブコード)</span>}>
            <Select
              allowClear
              showSearch
              placeholder="All clubs"
              style={{ width: 220, ...cognosStyle }}
              optionFilterProp="label"
            >
              {clubOptions.map(c => (
                <Option key={c.clubCode} value={c.clubCode} label={`${c.clubCode} ${c.clubName}`}>
                  {c.clubCode} — {c.clubName}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="academicYear" label={<span style={cognosStyle}>Academic Year (年度)</span>}>
            <Select allowClear style={{ width: 120, ...cognosStyle }} placeholder="All years">
              {['2026', '2025', '2024', '2023'].map(y => (
                <Option key={y} value={y}>{y}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="clubType" label={<span style={cognosStyle}>Club Type (区分)</span>}>
            <Select allowClear style={{ width: 160, ...cognosStyle }} placeholder="All types">
              {clubTypeOptions.map(t => (
                <Option key={t} value={t}>{t}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Space>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SearchOutlined />}
                style={{ background: '#1a50a1', borderColor: '#1a50a1', ...cognosStyle }}
              >
                {t('search')}
              </Button>
              <Button
                onClick={handleShowAll}
                style={cognosStyle}
              >
                All Clubs (全クラブ)
              </Button>
              <Button
                icon={<ClearOutlined />}
                onClick={handleReset}
                style={cognosStyle}
              >
                {t('reset')}
              </Button>
              <Button
                icon={<PrinterOutlined />}
                onClick={handlePrint}
                disabled={grouped.length === 0}
                style={cognosStyle}
              >
                {t('print')}
              </Button>
              {/* Module 5 report (screenBehavior): page-level Add button —
                  drill-through to R222's new-member registration flow.
                  Previously entirely absent from this screen. */}
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={openMemberAdd}
                style={{ background: '#217645', borderColor: '#217645', ...cognosStyle }}
              >
                {t('add')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </div>

      {/* ── Roster Output ── */}
      {!searched ? (
        <div
          style={{
            textAlign: 'center',
            color: '#999',
            padding: '48px 0',
            border: '1px dashed #ccc',
          }}
        >
          Select a club and click Display, or click All Clubs to show all rosters.
        </div>
      ) : grouped.length === 0 ? (
        <Empty description={t('noResults')} />
      ) : (
        grouped.map((group) => {
          const clubInfo = clubOptions.find(c => c.clubCode === group.clubCode);
          return (
            <div
              key={group.clubCode}
              className="print-section"
              style={{ marginBottom: 28 }}
            >
              {/* Club header */}
              <div
                style={{
                  background: '#d0ddf0',
                  border: '1px solid #7f9db9',
                  borderBottom: 'none',
                  padding: '5px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                <span style={{ fontWeight: 'bold', fontSize: 14 }}>
                  {group.clubCode} — {group.clubName}
                </span>
                {clubInfo && (
                  <>
                    <span style={{ color: '#555' }}>
                      Type: <strong>{clubInfo.clubType}</strong>
                    </span>
                    <span style={{ color: '#555' }}>
                      Location: <strong>{clubInfo.activityLocation}</strong>
                    </span>
                    <span style={{ color: '#555' }}>
                      Advisor: <strong>{clubInfo.advisorName}</strong>
                    </span>
                    <span style={{ color: '#555', marginLeft: 'auto' }}>
                      Total Members: <strong>{group.members.length}</strong>
                    </span>
                  </>
                )}
              </div>

              {/* Member table */}
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 13,
                  fontFamily: cognosStyle.fontFamily,
                }}
              >
                <thead>
                  <tr style={{ background: '#eaf0fb' }}>
                    {[
                      '#',
                      'Student ID (学籍番号)',
                      'Student Name (氏名)',
                      'Dept. (学科)',
                      'Grade (学年)',
                      'Position (役職)',
                      'Join Date (加入日)',
                      'Leave Date (退部日)',
                      'Remarks (備考)',
                    ].map((h) => (
                      <th
                        key={h}
                        style={{
                          border: '1px solid #7f9db9',
                          padding: '4px 8px',
                          textAlign: 'left',
                          fontWeight: 'bold',
                          whiteSpace: 'nowrap',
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
                      style={{ background: idx % 2 === 0 ? '#fff' : '#f5f8ff' }}
                    >
                      <td style={tdStyle}>{idx + 1}</td>
                      {/* Module 5 report (screenBehavior): Student ID
                          drill-through to R222's update screen for this
                          specific member — previously plain text with no
                          click handler anywhere in this file. */}
                      <td style={tdStyle}>
                        <a onClick={() => openMemberEdit(m)} style={{ cursor: 'pointer' }}>
                          {m.studentId}
                        </a>
                      </td>
                      <td style={tdStyle}>{m.studentName}</td>
                      <td style={tdStyle}>
                        <Tag
                          color={
                            m.department === 'M' ? 'blue'
                            : m.department === 'E' ? 'orange'
                            : m.department === 'I' ? 'green'
                            : 'default'
                          }
                          style={{ fontSize: 11 }}
                        >
                          {DEPT_LABELS[m.department] || m.department}
                        </Tag>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>{m.grade}</td>
                      <td style={tdStyle}>{m.position}</td>
                      <td style={tdStyle}>{m.joinDate || '—'}</td>
                      <td style={tdStyle}>{m.leaveDate || '—'}</td>
                      <td style={tdStyle}>{m.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: '#eaf0fb' }}>
                    <td
                      colSpan={9}
                      style={{
                        border: '1px solid #7f9db9',
                        padding: '4px 10px',
                        fontWeight: 'bold',
                        textAlign: 'right',
                      }}
                    >
                      Total (合計): {group.members.length} member{group.members.length !== 1 ? 's' : ''}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          );
        })
      )}
    </div>
  );
}

const tdStyle = {
  border: '1px solid #b5b8c8',
  padding: '4px 8px',
  whiteSpace: 'nowrap',
};
