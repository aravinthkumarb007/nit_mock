import React, { useMemo } from 'react';
import { Button, Space, Typography, Empty } from 'antd';
import { PrinterOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { space } from '../StudentInfo/components/tokens';
import { criteriaFromSearchParams, filterScholarships } from './scholarshipSearch';

const { Text } = Typography;

// R228 Note.md §6 — B02-B05, the four label/sticker print modes. Route:
// /scholarships/labels/:mode where :mode is one of guarantor |
// student-address | student-name | joint (matching Note.md §1's route
// table exactly). Search criteria arrive via the URL query string (same
// scholarshipSearch.js filter engine as ScholarshipsSearch.jsx), so this
// screen opened directly by link — or via the Search screen's "open in new
// window" buttons — reruns the identical search rather than needing any
// state handed off in memory.

const MODE_META = {
  guarantor: { titleKey: 'sch_btnGuarantor', reportName: 'B02_正保証人タックシール' },
  'student-address': { titleKey: 'sch_btnStudentAddress', reportName: 'B03_学生現住所タックシール' },
  'student-name': { titleKey: 'sch_btnStudentName', reportName: 'B04_学生氏名タックシール' },
  joint: { titleKey: 'sch_btnJoint', reportName: 'B05_連名シール' },
};

// §6.3: address is stored in 5 parts, packed into 3 lines of 30 BYTES each
// (kanji/kana = 2 bytes, ASCII = 1 byte, so ~15 kanji per line). A part
// longer than 30 bytes is never split (sits alone, overflows); anything
// that doesn't fit in 3 lines is silently dropped; only the apartment/
// building part gets a leading space. The mock's address model
// (postalCode/prefecture/city/street) is coarser than the 5-part model the
// doc describes (都道府県/区郡市/町村字/丁地番番地/アパート等) — packed here
// as [prefecture+city, street, (no separate apartment field in this mock)]
// so the byte-packing RULE is demonstrated correctly even though the
// mock's own address fields aren't split as finely as the real schema.
function byteLength(str) {
  let len = 0;
  for (const ch of str) len += ch.codePointAt(0) > 0x7f ? 2 : 1;
  return len;
}

function packAddressLines(parts) {
  const lines = [];
  let current = '';
  for (const part of parts) {
    if (!part) continue;
    const candidate = current ? current + part : part;
    if (byteLength(candidate) <= 30) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // A part longer than 30 bytes alone is never split — it sits alone
      // and overflows the line width, per §6.3.
      current = part;
    }
  }
  if (current) lines.push(current);
  // Anything beyond 3 lines is silently dropped, per §6.3.
  return lines.slice(0, 3);
}

function buildAddressParts(record) {
  if (!record) return [];
  const line1 = record.prefecture ? `${record.prefecture} ${record.city || ''}`.trim() : (record.city || '');
  const line2 = record.street || '';
  return [line1, line2].filter(Boolean);
}

export default function ScholarshipsLabels() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { mode } = useParams();
  const [searchParams] = useSearchParams();
  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);

  const students = useMemo(() => mockDb.getStudents(), []);
  const allScholarships = useMemo(() => (mockDb.getScholarships ? mockDb.getScholarships() : []), []);
  const searchResults = useMemo(() => filterScholarships(allScholarships, students, criteria), [allScholarships, students, criteria]);

  const meta = MODE_META[mode] || MODE_META.guarantor;

  // §6.2: three reasons a student drops out of the label run even though
  // they matched the search — no registered guarantor, no registered
  // address, or prefecture code 98 (overseas/unknown). This mock has no
  // numeric prefecture-code field, so "overseas/unknown" is approximated by
  // checking for a missing prefecture on the relevant address record — the
  // closest available proxy given the mock's data shape.
  const printable = useMemo(() => {
    return searchResults
      .map(r => ({ record: r, student: students.find(s => s.id === r.studentId) }))
      .filter(({ student }) => {
        if (!student) return false;
        if (mode === 'guarantor') return !!student.guarantor && !!student.guarantor.prefecture;
        if (mode === 'student-address') return !!student.address && !!student.address.prefecture;
        if (mode === 'student-name') return true; // §6.1 B04: no address needed at all
        // joint (B05): needs at least one of guarantor/student address, per
        // the doc's own uncertainty about B05's exact layout (§6.1 — "NOTHING
        // IS IN THE XL except the button name and the value 4"). Falling
        // back to requiring SOME address is the closest safe reading without
        // inventing a layout the doc says doesn't exist.
        return (!!student.guarantor && !!student.guarantor.prefecture) || (!!student.address && !!student.address.prefecture);
      });
  }, [searchResults, students, mode]);

  const handlePrint = () => {
    confirmPrint({ t, detail: t('printLabelsDetail'), onOk: () => window.print() });
  };

  const renderLabel = ({ record, student }) => {
    const studentName = `${student.lastName} ${student.firstName}`;
    const guarantorName = student.guarantor ? `${student.guarantor.lastName} ${student.guarantor.firstName}` : studentName;

    if (mode === 'student-name') {
      // B04 — Note.md §6.1: NO ADDRESS, NO POSTAL CODE. Just name + student no.
      return (
        <div className="sch-label" key={`${record.studentClassCd}-${record.studentId}-${record.scholarshipNo}`}>
          <div className="sch-label-name">{studentName} 様</div>
          <div className="sch-label-id">{record.studentId}</div>
        </div>
      );
    }

    const isGuarantorMode = mode === 'guarantor';
    const isJoint = mode === 'joint';
    const addrSource = isGuarantorMode ? student.guarantor : student.address;
    const postal = addrSource?.postalCode ? `${addrSource.postalCode.slice(0, 3)}-${addrSource.postalCode.slice(3)}` : '';
    const addressLines = packAddressLines(buildAddressParts(addrSource));
    // §6.1: name line is 姓 + space + 名 + " 様" (last name, space, first
    // name, honorific). Joint mode shows both names per its "連名" (joint
    // name) label, since no field list exists for it in the doc — see the
    // isJoint branch's comment above.
    const nameLine = isJoint ? `${guarantorName} 様　${studentName} 様` : `${isGuarantorMode ? guarantorName : studentName} 様`;

    return (
      <div className="sch-label" key={`${record.studentClassCd}-${record.studentId}-${record.scholarshipNo}`}>
        {postal && <div className="sch-label-postal">〒{postal}</div>}
        {addressLines.map((line, i) => <div className="sch-label-addr" key={i}>{line}</div>)}
        <div className="sch-label-name">{nameLine}</div>
        <div className="sch-label-id">{record.studentId}</div>
      </div>
    );
  };

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title={`${mode ? '' : ''}${t(meta.titleKey)}`}
          subtitle={t('sch_labelsSubtitle', { count: printable.length, searched: searchResults.length })}
          action={
            <Space>
              <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/scholarships/search')}>{t('back')}</Button>
              <Button type="primary" icon={<PrinterOutlined />} onClick={handlePrint}>{t('print')} (B4)</Button>
            </Space>
          }
        />
        <SectionCard>
          {/* §6.2: "Show both, e.g. 'Search 49 records -> 47 labels to print'" */}
          <Text type="secondary">
            {t('sch_labelsCountNote', { searched: searchResults.length, printable: printable.length })}
          </Text>
        </SectionCard>
      </div>

      <div className="sch-label-sheet">
        {printable.length === 0 ? (
          <Empty description={t('noResults')} style={{ padding: `${space.xxl}px 0` }} />
        ) : (
          printable.map(renderLabel)
        )}
      </div>

      {/* §6.1: Paper B4, all four modes; order by student number (already
          the sort order the search results arrive in via scholarshipSearch's
          underlying data, consistent with §4.4's global sort rule). */}
      <style>{`
        .sch-label-sheet {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
          padding: 16px;
        }
        .sch-label {
          border: 1px dashed #999;
          border-radius: 2px;
          padding: 10px 12px;
          min-height: 100px;
          font-family: Meiryo, 'MS PGothic', sans-serif;
          box-sizing: border-box;
        }
        .sch-label-postal { font-size: 10px; margin-bottom: 4px; }
        .sch-label-addr { font-size: 11px; line-height: 1.5; }
        .sch-label-name { font-size: 13px; font-weight: bold; margin-top: 6px; }
        .sch-label-id { font-size: 9px; color: #666; margin-top: 4px; }
        @media print {
          .no-print { display: none !important; }
          @page { size: B4; margin: 10mm; }
          .sch-label-sheet { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}
