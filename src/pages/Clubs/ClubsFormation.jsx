import React, { useState, useEffect, useCallback } from 'react';
import {
  Button, Form, Select, Input, Space, Tag, Empty
} from 'antd';
import {
  SearchOutlined, PrinterOutlined, ClearOutlined, FileTextOutlined
} from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';

const { Option } = Select;

const cognosStyle = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Meiryo, "MS PGothic", sans-serif',
  fontSize: 13,
};

// R224 — Club Formation Notice (団体結成届)
// This is a read/print screen. Per the R224 legacy business spec, the
// Representative/Responsible Officer (代表責任者) and Officer 1/2 (役員1/2)
// are fields entered directly on the Club Master record (see
// ClubsMaster.jsx: representativeId/officer1Id/officer2Id, etc.) — they are
// NOT derived by scanning the member roster for a "Captain" position tag.
// This screen renders those master-record fields directly.
export default function ClubsFormation() {
  const { t } = useLanguage();
  const [clubOptions, setClubOptions] = useState([]);
  const [selected, setSelected] = useState([]); // clubs to display
  const [searched, setSearched] = useState(false);
  const [searchForm] = Form.useForm();

  const loadOptions = useCallback(() => {
    setClubOptions(mockDb.getClubMasters());
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  // Build display record for a club: the Representative-Responsible-Officer
  // (代表責任者) and Officer 1/2 (役員1/2) come directly from the Club Master
  // record fields per the R224 spec — NOT from scanning the member roster for
  // a "Captain" position tag (that was a business-logic bug in an earlier
  // version of this screen).
  const buildNotice = (club) => {
    const members = mockDb.getClubMembers().filter(m => m.clubCode === club.clubCode);
    const representative = club.representativeId
      ? { studentId: club.representativeId, student: mockDb.getStudentById(club.representativeId) }
      : null;
    const officer1 = club.officer1Id
      ? { title: club.officer1Title, studentId: club.officer1Id, student: mockDb.getStudentById(club.officer1Id) }
      : null;
    const officer2 = club.officer2Id
      ? { title: club.officer2Title, studentId: club.officer2Id, student: mockDb.getStudentById(club.officer2Id) }
      : null;
    return { club, members, representative, officer1, officer2 };
  };

  // ── Search / Display ───────────────────────────────────────────────────────
  const handleSearch = (values) => {
    let clubs = mockDb.getClubMasters();
    if (values.clubCode) {
      clubs = clubs.filter(c => c.clubCode === values.clubCode);
    }
    if (values.clubType) {
      clubs = clubs.filter(c => c.clubType === values.clubType);
    }
    if (values.clubName) {
      clubs = clubs.filter(c =>
        c.clubName.toLowerCase().includes(values.clubName.toLowerCase())
      );
    }
    setSelected(clubs.map(buildNotice));
    setSearched(true);
  };

  const handleShowAll = () => {
    searchForm.resetFields();
    setSelected(mockDb.getClubMasters().map(buildNotice));
    setSearched(true);
  };

  const handleReset = () => {
    searchForm.resetFields();
    setSelected([]);
    setSearched(false);
  };

  const clubTypeOptions = [...new Set(clubOptions.map(c => c.clubType))];

  return (
    <div style={cognosStyle}>
      {/* ── Print stylesheet ── */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .notice-card { page-break-after: always; }
          .notice-card:last-child { page-break-after: auto; }
          body { font-family: "MS PGothic", Meiryo, sans-serif; font-size: 11pt; }
        }
      `}</style>

      {/* ── Page Header ── */}
      <div
        style={{
          background: 'var(--color-primary)',
          color: '#fff',
          padding: '6px 12px',
          marginBottom: 12,
          fontWeight: 'bold',
          fontSize: 14,
        }}
      >
        【学内クラブ活動】Club Formation Notice (R224) — 団体結成届
      </div>

      {/* ── Search Panel ── */}
      <div
        className="no-print"
        style={{
          border: '1px solid var(--color-border)',
          padding: '10px 14px',
          marginBottom: 16,
          background: 'var(--color-bg-container)',
        }}
      >
        <Form form={searchForm} layout="inline" onFinish={handleSearch}>
          <Form.Item name="clubCode" label={<span style={cognosStyle}>Club Code (クラブコード)</span>}>
            <Select
              allowClear
              showSearch
              placeholder="All clubs"
              style={{ width: 230, ...cognosStyle }}
              optionFilterProp="label"
            >
              {clubOptions.map(c => (
                <Option key={c.clubCode} value={c.clubCode} label={`${c.clubCode} ${c.clubName}`}>
                  {c.clubCode} — {c.clubName}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="clubType" label={<span style={cognosStyle}>Type (区分)</span>}>
            <Select allowClear style={{ width: 160, ...cognosStyle }} placeholder="All types">
              {clubTypeOptions.map(t => (
                <Option key={t} value={t}>{t}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="clubName" label={<span style={cognosStyle}>Club Name (クラブ名)</span>}>
            <Input style={{ width: 160, ...cognosStyle }} placeholder="Keyword" />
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
              <Button onClick={handleShowAll} style={cognosStyle}>
                All Clubs (全クラブ)
              </Button>
              <Button icon={<ClearOutlined />} onClick={handleReset} style={cognosStyle}>
                {t('reset')}
              </Button>
              <Button
                icon={<PrinterOutlined />}
                onClick={() => confirmPrint({ t, detail: t('printFormationDetail'), onOk: () => window.print() })}
                disabled={selected.length === 0}
                style={cognosStyle}
              >
                {t('print')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </div>

      {/* ── Notices Output ── */}
      {!searched ? (
        <div
          style={{
            textAlign: 'center',
            color: '#999',
            padding: '48px 0',
            border: '1px dashed #ccc',
          }}
        >
          <FileTextOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          Select a club and click Display, or click All Clubs to view all formation notices.
        </div>
      ) : selected.length === 0 ? (
        <Empty description={t('noResults')} />
      ) : (
        selected.map(({ club, members, representative, officer1, officer2 }) => (
          <div
            key={club.clubCode}
            className="notice-card"
            style={{
              border: '2px solid #003580',
              marginBottom: 24,
              padding: 0,
              maxWidth: 720,
            }}
          >
            {/* Notice title bar */}
            <div
              style={{
                background: '#003580',
                color: '#fff',
                textAlign: 'center',
                padding: '8px 0',
                fontSize: 16,
                fontWeight: 'bold',
                letterSpacing: 2,
              }}
            >
              団体結成届 — Club Formation Notice
            </div>

            {/* Issuing note */}
            <div
              style={{
                textAlign: 'right',
                padding: '6px 16px 0 16px',
                color: '#555',
                fontSize: 12,
              }}
            >
              Established (設立日): {club.establishedDate || '—'}
              {club.abolishedDate && (
                <span style={{ marginLeft: 16, color: '#c00' }}>
                  Abolished (廃部日): {club.abolishedDate}
                </span>
              )}
            </div>

            {/* Main notice body */}
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 13,
                fontFamily: cognosStyle.fontFamily,
                margin: '8px 0',
              }}
            >
              <tbody>
                <NoticeRow label="Club Code (クラブコード)" value={club.clubCode} />
                <NoticeRow
                  label="Club Name (クラブ名)"
                  value={
                    <span style={{ fontWeight: 'bold', fontSize: 14 }}>{club.clubName}</span>
                  }
                />
                <NoticeRow
                  label="Abbreviation (略称)"
                  value={club.clubNameAbbr || '—'}
                />
                <NoticeRow
                  label="Club Type (クラブ区分)"
                  value={
                    <Tag
                      color={
                        club.clubType?.startsWith('Sports') ? 'blue'
                        : club.clubType?.startsWith('Culture') ? 'green'
                        : 'default'
                      }
                    >
                      {club.clubType}
                    </Tag>
                  }
                />
                <NoticeRow label="Activity Location (活動場所)" value={club.activityLocation || '—'} />
                <NoticeRow
                  label="Faculty Advisor (顧問)"
                  value={
                    <span>
                      {club.advisorName || '—'}
                      {club.advisorCode && (
                        <span style={{ color: '#888', marginLeft: 8 }}>({club.advisorCode})</span>
                      )}
                    </span>
                  }
                />

                {/* Divider row */}
                <tr>
                  <td
                    colSpan={2}
                    style={{
                      background: '#d0ddf0',
                      border: '1px solid #7f9db9',
                      padding: '3px 10px',
                      fontWeight: 'bold',
                    }}
                  >
                    Officer Information (役員情報)
                  </td>
                </tr>

                <NoticeRow
                  label="Representative / Responsible Officer (代表責任者)"
                  value={
                    representative ? (
                      <span>
                        {representative.student
                          ? `${representative.student.lastName} ${representative.student.firstName}`
                          : 'Unknown Student'}
                        <span style={{ color: '#888', marginLeft: 8 }}>
                          (ID: {representative.studentId}
                          {representative.student
                            ? ` / ${representative.student.departmentCd} Year ${representative.student.grade}`
                            : ''})
                        </span>
                      </span>
                    ) : (
                      <span style={{ color: '#aaa' }}>Not assigned (未登録)</span>
                    )
                  }
                />
                <NoticeRow
                  label="Officer 1 (役員1)"
                  value={
                    officer1 ? (
                      <span>
                        {officer1.title ? `${officer1.title} — ` : ''}
                        {officer1.student
                          ? `${officer1.student.lastName} ${officer1.student.firstName}`
                          : 'Unknown Student'}
                        <span style={{ color: '#888', marginLeft: 8 }}>
                          (ID: {officer1.studentId})
                        </span>
                      </span>
                    ) : (
                      <span style={{ color: '#aaa' }}>Not assigned (未登録)</span>
                    )
                  }
                />
                <NoticeRow
                  label="Officer 2 (役員2)"
                  value={
                    officer2 ? (
                      <span>
                        {officer2.title ? `${officer2.title} — ` : ''}
                        {officer2.student
                          ? `${officer2.student.lastName} ${officer2.student.firstName}`
                          : 'Unknown Student'}
                        <span style={{ color: '#888', marginLeft: 8 }}>
                          (ID: {officer2.studentId})
                        </span>
                      </span>
                    ) : (
                      <span style={{ color: '#aaa' }}>Not assigned (未登録)</span>
                    )
                  }
                />

                {/* Divider row */}
                <tr>
                  <td
                    colSpan={2}
                    style={{
                      background: '#d0ddf0',
                      border: '1px solid #7f9db9',
                      padding: '3px 10px',
                      fontWeight: 'bold',
                    }}
                  >
                    Membership Summary (会員状況)
                  </td>
                </tr>

                <NoticeRow
                  label="Total Registered Members (登録会員数)"
                  value={`${members.length} member${members.length !== 1 ? 's' : ''} (名)`}
                />
                <NoticeRow
                  label="Remarks (備考)"
                  value={club.remarks || '—'}
                />
              </tbody>
            </table>

            {/* Member list (compact) */}
            {members.length > 0 && (
              <div style={{ padding: '0 12px 12px 12px' }}>
                <div
                  style={{
                    background: '#eaf0fb',
                    border: '1px solid #b5b8c8',
                    borderBottom: 'none',
                    padding: '3px 8px',
                    fontWeight: 'bold',
                    fontSize: 12,
                  }}
                >
                  Member List (会員名簿)
                </div>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: 12,
                    fontFamily: cognosStyle.fontFamily,
                  }}
                >
                  <thead>
                    <tr style={{ background: '#f0f4fc' }}>
                      {['#', 'Student ID (学籍番号)', 'Name (氏名)', 'Dept.', 'Yr', 'Position (役職)', 'Join Date (加入日)'].map(h => (
                        <th
                          key={h}
                          style={{
                            border: '1px solid #b5b8c8',
                            padding: '3px 7px',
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
                    {members.map((m, idx) => (
                      <tr key={m.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f8faff' }}>
                        <td style={compactTd}>{idx + 1}</td>
                        <td style={compactTd}>{m.studentId}</td>
                        <td style={compactTd}>{m.studentName}</td>
                        <td style={compactTd}>
                          <Tag
                            color={
                              m.department === 'M' ? 'blue'
                              : m.department === 'E' ? 'orange'
                              : m.department === 'I' ? 'green'
                              : 'default'
                            }
                            style={{ fontSize: 10 }}
                          >
                            {m.department}
                          </Tag>
                        </td>
                        <td style={{ ...compactTd, textAlign: 'center' }}>{m.grade}</td>
                        <td style={compactTd}>{m.position}</td>
                        <td style={compactTd}>{m.joinDate || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Signature block */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 32,
                padding: '8px 24px 16px 24px',
                borderTop: '1px solid #d0ddf0',
                marginTop: 4,
                color: '#555',
                fontSize: 12,
              }}
            >
              <SignBox label="Student Affairs Office (学生課)" />
              <SignBox label="Faculty Advisor (顧問)" />
              <SignBox label="Representative / Responsible Officer (代表責任者)" />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function NoticeRow({ label, value }) {
  return (
    <tr>
      <td
        style={{
          background: '#f0f4fc',
          border: '1px solid #b5b8c8',
          padding: '4px 10px',
          fontWeight: 'bold',
          width: '35%',
          whiteSpace: 'nowrap',
          verticalAlign: 'top',
        }}
      >
        {label}
      </td>
      <td
        style={{
          border: '1px solid #b5b8c8',
          padding: '4px 10px',
          verticalAlign: 'top',
        }}
      >
        {value}
      </td>
    </tr>
  );
}

function SignBox({ label }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          width: 120,
          height: 48,
          border: '1px solid #aaa',
          marginBottom: 4,
        }}
      />
      <div style={{ fontSize: 11 }}>{label}</div>
    </div>
  );
}

const compactTd = {
  border: '1px solid #b5b8c8',
  padding: '3px 7px',
  whiteSpace: 'nowrap',
};
