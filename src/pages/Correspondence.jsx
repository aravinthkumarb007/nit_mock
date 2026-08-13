import React, { useState, useEffect, useRef } from "react";
import {
  Table,
  Button,
  Form,
  Input,
  Select,
  Modal,
  message,
  Space,
  Row,
  Col,
  Checkbox,
  Divider,
  Tag,
  Tooltip,
} from "antd";
import {
  SearchOutlined,
  PlusOutlined,
  PrinterOutlined,
  EditOutlined,
  DeleteOutlined,
  CloseOutlined,
  SaveOutlined,
  ReloadOutlined,
  ExclamationCircleOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { mockDb } from "../services/mockData";
import { useLanguage } from "../i18n";
import { confirmDelete, confirmSave, confirmPrint } from "../utils/confirm";

const { Option } = Select;

// ── Constants ────────────────────────────────────────────────────────────────

const PREFECTURES = [
  "北海道",
  "青森県",
  "岩手県",
  "宮城県",
  "秋田県",
  "山形県",
  "福島県",
  "茨城県",
  "栃木県",
  "群馬県",
  "埼玉県",
  "千葉県",
  "東京都",
  "神奈川県",
  "新潟県",
  "富山県",
  "石川県",
  "福井県",
  "山梨県",
  "長野県",
  "岐阜県",
  "静岡県",
  "愛知県",
  "三重県",
  "滋賀県",
  "京都府",
  "大阪府",
  "兵庫県",
  "奈良県",
  "和歌山県",
  "鳥取県",
  "島根県",
  "岡山県",
  "広島県",
  "山口県",
  "徳島県",
  "香川県",
  "愛媛県",
  "高知県",
  "福岡県",
  "佐賀県",
  "長崎県",
  "熊本県",
  "大分県",
  "宮崎県",
  "鹿児島県",
  "沖縄県",
];

// R231/R232/R233 §Delivery category (発送分類CD) — CRITICAL DATA GAP:
// The 16 real delivery categories (発送分類CD, master table 001_TBL_発送分類)
// are NOT correctly represented here — this list is a placeholder/fabrication
// and must be replaced with the real master data before this screen is
// considered accurate. The design doc's dropdown screenshot, cross-checked
// against the 4-column/16-row lookup table, confirms this mock's codes and
// labels correspond to NO real category (e.g. this mock's category "3" is
// "後援会役員" (Alumni Association Officer) — the real category 3 is "Dean
// of Engineering at another university" (他大学工学部長)). Several real
// categories are omitted outright. Do NOT treat any label below as accurate;
// they are kept only so the rest of the mock (forms, filters, tack-seal
// printing) keeps functioning until real master data is available.
//
// R231/R232/R233 §Delivery category — MISSING ACCESS CONTROL: this dropdown
// is also supposed to be a content filter tied to session/department
// context — different departments should only see a subset of the 16 real
// categories. That department-based visibility filtering is entirely
// unimplemented here; every user currently sees the same (fabricated) full
// list regardless of department. This is a required but currently-missing
// access-control feature, not just a labeling problem.
const CATEGORY_OPTIONS = [
  { value: "1", label: "高等学校長" },
  { value: "2", label: "高校教員" },
  { value: "3", label: "後援会役員" },
  { value: "4", label: "後援会会員" },
  { value: "5", label: "学部生" },
  { value: "6", label: "卒業生" },
  { value: "7", label: "退職教職員" },
  { value: "8", label: "企業" },
  { value: "9", label: "高校教員（非常勤）" },
  { value: "10", label: "その他" },
  { value: "22", label: "高校教員(卒業生)" },
];

const CATEGORY_MAP = Object.fromEntries(
  CATEGORY_OPTIONS.map((o) => [o.value, o.label]),
);

// Categories that involve a high school
const HIGH_SCHOOL_CATS = new Set(["1", "2", "9", "22"]);
// Categories that involve a company name
const COMPANY_CATS = new Set(["8"]);
// Categories that involve graduation info (alumni / retired)
const GRAD_CATS = new Set(["6", "7"]);

const JOB_TITLE_OPTIONS = [
  { value: "1", label: "校長" },
  { value: "2", label: "教員" },
  { value: "3", label: "役員" },
  { value: "4", label: "会員" },
  { value: "5", label: "学生" },
  { value: "6", label: "卒業生" },
  { value: "7", label: "退職教職員" },
  { value: "8", label: "担当者" },
  { value: "9", label: "非常勤教員" },
  { value: "10", label: "その他" },
];

const DEPT_OPTIONS = [
  { value: "M", label: "機械工学科" },
  { value: "E", label: "電気電子工学科" },
  { value: "I", label: "情報工学科" },
  { value: "C", label: "創造システム工学科" },
  { value: "A", label: "建築学科" },
  { value: "BS", label: "基礎教育研究センター" },
];

// Sample high-school master for lookup
const SCHOOL_MASTER = [
  {
    cd: "011100",
    name: "札幌工業高校",
    pref: "北海道",
    establishment: "公立",
    schedule: "全日制",
  },
  {
    cd: "112101",
    name: "埼玉工業高校",
    pref: "埼玉県",
    establishment: "私立",
    schedule: "全日制",
  },
  {
    cd: "112102",
    name: "越ヶ谷高等学校",
    pref: "埼玉県",
    establishment: "公立",
    schedule: "全日制",
  },
  {
    cd: "112103",
    name: "宮代高等学校",
    pref: "埼玉県",
    establishment: "公立",
    schedule: "定時制",
  },
  {
    cd: "130001",
    name: "日比谷高等学校",
    pref: "東京都",
    establishment: "公立",
    schedule: "全日制",
  },
  {
    cd: "130002",
    name: "都立工業高校",
    pref: "東京都",
    establishment: "公立",
    schedule: "全日制",
  },
  {
    cd: "141201",
    name: "横浜翠嵐高校",
    pref: "神奈川県",
    establishment: "公立",
    schedule: "全日制",
  },
];

const STOP_OPTIONS = [
  { value: "発送", label: "発送" },
  { value: "停止", label: "停止" },
  { value: "不明", label: "不明" },
];

// Postal code lookup stub
const POSTAL_MAP = {
  3458501: { prefecture: "埼玉県", city: "南埼玉郡宮代町", town: "学園台" },
  1000001: { prefecture: "東京都", city: "千代田区", town: "千代田" },
  3490101: { prefecture: "埼玉県", city: "蓮田市", town: "関山" },
  3690293: { prefecture: "埼玉県", city: "深谷市", town: "普済寺" },
  3430813: { prefecture: "埼玉県", city: "越谷市", town: "越ヶ谷東" },
  3450836: { prefecture: "埼玉県", city: "宮代町", town: "須賀" },
  1050011: { prefecture: "東京都", city: "港区", town: "芝公園" },
};

// ── Helper ───────────────────────────────────────────────────────────────────

function newId(list) {
  const nums = list
    .map((d) => parseInt((d.id || "").replace(/\D/g, ""), 10))
    .filter((n) => !isNaN(n));
  const next = nums.length ? Math.max(...nums) + 1 : 1;
  return `D${String(next).padStart(2, "0")}`;
}

function buildAddress(rec) {
  return [rec.prefecture, rec.city, rec.town, rec.streetNo, rec.building]
    .filter(Boolean)
    .join("");
}

// ── Sub-component: School Search Modal ───────────────────────────────────────

function SchoolSearchModal({ open, onSelect, onClose }) {
  const { t } = useLanguage();
  const [keyword, setKeyword] = useState("");
  const [prefFilter, setPrefFilter] = useState("");
  const [results, setResults] = useState(SCHOOL_MASTER);

  const handleSearch = () => {
    setResults(
      SCHOOL_MASTER.filter(
        (s) =>
          (!keyword || s.name.includes(keyword)) &&
          (!prefFilter || s.pref === prefFilter),
      ),
    );
  };

  const handleReset = () => {
    setKeyword("");
    setPrefFilter("");
    setResults(SCHOOL_MASTER);
  };

  const cols = [
    { title: "School Code (学校CD)", dataIndex: "cd", width: 110 },
    { title: "School Name (学校名)", dataIndex: "name", ellipsis: true },
    { title: "Prefecture (都道府県)", dataIndex: "pref", width: 110 },
    { title: "Type (設立)", dataIndex: "establishment", width: 80 },
    { title: "Schedule (日程)", dataIndex: "schedule", width: 90 },
    {
      title: "Select",
      key: "sel",
      width: 70,
      render: (_, r) => (
        <Button size="small" type="primary" onClick={() => onSelect(r)}>
          Select
        </Button>
      ),
    },
  ];

  return (
    <Modal
      title="School Search (学校検索)"
      open={open}
      onCancel={onClose}
      footer={null}
      width={700}
    >
      <Space style={{ marginBottom: 12 }} wrap>
        <Input
          placeholder="School name keyword (学校名キーワード)"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ width: 240 }}
          onPressEnter={handleSearch}
        />
        <Select
          placeholder="Prefecture (都道府県)"
          value={prefFilter || undefined}
          onChange={setPrefFilter}
          allowClear
          style={{ width: 130 }}
        >
          {PREFECTURES.map((p) => (
            <Option key={p} value={p}>
              {p}
            </Option>
          ))}
        </Select>
        <Button icon={<SearchOutlined />} type="primary" onClick={handleSearch}>
          {t("search")}
        </Button>
        <Button icon={<ReloadOutlined />} onClick={handleReset}>
          {t("reset")}
        </Button>
      </Space>
      <Table
        dataSource={results}
        columns={cols}
        rowKey="cd"
        size="small"
        pagination={{ pageSize: 8, size: "small" }}
        bordered
        locale={{ emptyText: t("noResults") }}
      />
    </Modal>
  );
}

// ── Sub-component: View Modal ─────────────────────────────────────────────────

function ViewModal({ record, onClose, onEdit, onDelete }) {
  const { t } = useLanguage();
  if (!record) return null;

  const LabelCol = ({ children }) => (
    <Col span={6}>
      <div
        style={{
          background: "#e8eef7",
          padding: "4px 8px",
          fontWeight: 600,
          fontSize: 12,
          borderRight: "1px solid #d0d7e3",
          height: "100%",
        }}
      >
        {children}
      </div>
    </Col>
  );
  const ValueCol = ({ children, span = 18 }) => (
    <Col span={span}>
      <div style={{ padding: "4px 8px", fontSize: 12, minHeight: 28 }}>
        {children || "—"}
      </div>
    </Col>
  );
  const RowWrap = ({ children }) => (
    <Row style={{ borderBottom: "1px solid #e8e8e8" }}>{children}</Row>
  );

  return (
    <Modal
      title={
        <span style={{ color: "var(--color-primary)", fontWeight: 700 }}>
          Dispatch Address Detail (発送先詳細)
        </span>
      }
      open={!!record}
      onCancel={onClose}
      width={700}
      footer={
        <Space>
          <Button
            icon={<EditOutlined />}
            type="primary"
            onClick={() => onEdit(record)}
          >
            {t("edit")}
          </Button>
          <Button
            icon={<DeleteOutlined />}
            danger
            onClick={() => onDelete(record)}
          >
            {t("delete")}
          </Button>
          <Button onClick={onClose}>{t("close")}</Button>
        </Space>
      }
    >
      <div
        style={{
          border: "1px solid #d0d7e3",
          borderRadius: 4,
          overflow: "hidden",
          fontSize: 12,
        }}
      >
        <RowWrap>
          <LabelCol>Dispatch ID (発送先ID)</LabelCol>
          <ValueCol>{record.id}</ValueCol>
        </RowWrap>
        <RowWrap>
          <LabelCol>Category (発送分類)</LabelCol>
          <ValueCol>
            {record.classificationCd} —{" "}
            {CATEGORY_MAP[record.classificationCd] || record.classificationCd}
          </ValueCol>
        </RowWrap>
        <RowWrap>
          <LabelCol>Name / Principal (氏名 / 校長名)</LabelCol>
          <ValueCol>{record.name}</ValueCol>
        </RowWrap>
        <RowWrap>
          <LabelCol>Job Title (職名)</LabelCol>
          <ValueCol>{record.jobTitle}</ValueCol>
        </RowWrap>
        {HIGH_SCHOOL_CATS.has(record.classificationCd) && (
          <>
            <RowWrap>
              <LabelCol>School Code (学校CD)</LabelCol>
              <ValueCol span={6}>{record.highSchoolCd}</ValueCol>
              <LabelCol>Type (設立)</LabelCol>
              <ValueCol span={6}>{record.establishment}</ValueCol>
            </RowWrap>
            <RowWrap>
              <LabelCol>High School Name (高校名)</LabelCol>
              <ValueCol span={6}>{record.highSchoolName}</ValueCol>
              <LabelCol>HS Prefecture (高校都道府県)</LabelCol>
              <ValueCol span={6}>{record.highSchoolPref}</ValueCol>
            </RowWrap>
            <RowWrap>
              <LabelCol>Schedule (定時チェック)</LabelCol>
              <ValueCol span={6}>{record.scheduleTypeCheck}</ValueCol>
              <LabelCol>Designated School (指定校)</LabelCol>
              <ValueCol span={6}>
                {record.designatedSchoolA ? "Recommendation A " : ""}
                {record.designatedSchoolB ? "Recommendation B" : ""}
                {!record.designatedSchoolA && !record.designatedSchoolB
                  ? "—"
                  : ""}
              </ValueCol>
            </RowWrap>
          </>
        )}
        {COMPANY_CATS.has(record.classificationCd) && (
          <RowWrap>
            <LabelCol>Company Name (会社名)</LabelCol>
            <ValueCol>{record.companyName}</ValueCol>
          </RowWrap>
        )}
        {GRAD_CATS.has(record.classificationCd) && (
          <RowWrap>
            <LabelCol>Graduation Year/Month (卒業年月)</LabelCol>
            <ValueCol span={6}>{record.graduationYm}</ValueCol>
            <LabelCol>Department (卒業学科)</LabelCol>
            <ValueCol span={6}>{record.graduationDept}</ValueCol>
          </RowWrap>
        )}
        <RowWrap>
          <LabelCol>Postal Code (〒)</LabelCol>
          <ValueCol span={6}>{record.postalCode}</ValueCol>
          <LabelCol>TEL</LabelCol>
          <ValueCol span={6}>{record.tel}</ValueCol>
        </RowWrap>
        <RowWrap>
          <LabelCol>Prefecture (都道府県)</LabelCol>
          <ValueCol span={6}>{record.prefecture}</ValueCol>
          <LabelCol>City / District (区郡市)</LabelCol>
          <ValueCol span={6}>{record.city}</ValueCol>
        </RowWrap>
        <RowWrap>
          <LabelCol>Town (町村字)</LabelCol>
          <ValueCol span={6}>{record.town}</ValueCol>
          <LabelCol>Street No. (丁地番番地)</LabelCol>
          <ValueCol span={6}>{record.streetNo}</ValueCol>
        </RowWrap>
        <RowWrap>
          <LabelCol>Building (アパート・マンション等)</LabelCol>
          <ValueCol>{record.building}</ValueCol>
        </RowWrap>
        <RowWrap>
          <LabelCol>Dispatch Status (発送停止区分)</LabelCol>
          <ValueCol span={6}>
            <Tag
              color={
                record.stopStatus === "発送"
                  ? "green"
                  : record.stopStatus === "停止"
                    ? "red"
                    : "default"
              }
            >
              {record.stopStatus}
            </Tag>
          </ValueCol>
          <LabelCol>Remarks (備考)</LabelCol>
          <ValueCol span={6}>{record.remarks}</ValueCol>
        </RowWrap>
      </div>
    </Modal>
  );
}

// ── Sub-component: Tack Seal Print Modal ─────────────────────────────────────

function TackSealModal({ open, onClose, dispatches }) {
  const { t } = useLanguage();
  const [catFilter, setCatFilter] = useState([]);
  const [stopFilter, setStopFilter] = useState(["発送"]);
  const [cols, setCols] = useState(3);
  const [startPos, setStartPos] = useState(1);
  const printRef = useRef(null);

  const filtered = dispatches.filter((d) => {
    const matchCat =
      catFilter.length === 0 || catFilter.includes(d.classificationCd);
    const matchStop =
      stopFilter.length === 0 || stopFilter.includes(d.stopStatus);
    return matchCat && matchStop;
  });

  const doPrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open("", "_blank", "width=800,height=600");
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
    labelItems.push(
      <div key={d.id} className="label">
        <div className="postal">〒 {d.postalCode}</div>
        <div className="address">{buildAddress(d)}</div>
        {d.companyName && <div className="org">{d.companyName}</div>}
        {d.highSchoolName && <div className="org">{d.highSchoolName}</div>}
        <div className="name">{d.name} 様</div>
      </div>,
    );
  });

  return (
    <Modal
      title={
        <span style={{ color: "var(--color-primary)", fontWeight: 700 }}>
          Tack Seal Print ( タックシール印刷 )
        </span>
      }
      open={open}
      onCancel={onClose}
      width={780}
      footer={
        <Space>
          <Button
            icon={<PrinterOutlined />}
            type="primary"
            onClick={handlePrint}
          >
            {t("print")}
          </Button>
          <Button onClick={onClose}>{t("close")}</Button>
        </Space>
      }
    >
      {/* Print options */}
      <div
        style={{
          background: "#f5f7fa",
          border: "1px solid #e0e6f0",
          borderRadius: 4,
          padding: "12px 16px",
          marginBottom: 16,
        }}
      >
        <Row gutter={[16, 8]} align="middle">
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>
            Category ( 発送分類 )
          </Col>
          <Col span={19}>
            <Checkbox.Group
              options={CATEGORY_OPTIONS.map((o) => ({
                label: o.label,
                value: o.value,
              }))}
              value={catFilter}
              onChange={setCatFilter}
              style={{ fontSize: 11 }}
            />
          </Col>
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>
            Dispatch Status ( 発送停止区分 )
          </Col>
          <Col span={19}>
            <Checkbox.Group
              options={STOP_OPTIONS.map((o) => ({
                label: o.label,
                value: o.value,
              }))}
              value={stopFilter}
              onChange={setStopFilter}
              style={{ fontSize: 11 }}
            />
          </Col>
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>
            Columns ( 列数 )
          </Col>
          <Col span={7}>
            <Select value={cols} onChange={setCols} style={{ width: 80 }}>
              {[2, 3, 4].map((n) => (
                <Option key={n} value={n}>
                  {n} cols
                </Option>
              ))}
            </Select>
          </Col>
          <Col span={5} style={{ fontWeight: 600, fontSize: 12 }}>
            Start Position ( 印刷開始位置 )
          </Col>
          <Col span={7}>
            <Select
              value={startPos}
              onChange={setStartPos}
              style={{ width: 90 }}
            >
              {Array.from({ length: cols * 3 }, (_, i) => i + 1).map((n) => (
                <Option key={n} value={n}>
                  No. {n}
                </Option>
              ))}
            </Select>
          </Col>
        </Row>
        <div style={{ marginTop: 8, fontSize: 11, color: "#666" }}>
          Target records (対象件数): <strong>{filtered.length}</strong>
        </div>
      </div>

      {/* Preview */}
      <div
        style={{
          border: "1px solid #d0d0d0",
          borderRadius: 4,
          padding: 8,
          background: "#fff",
          maxHeight: 340,
          overflowY: "auto",
        }}
      >
        <div
          ref={printRef}
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: 4,
          }}
        >
          {labelItems}
        </div>
      </div>
    </Modal>
  );
}

// ── Sub-component: Form Modal (New / Edit) ────────────────────────────────────
// ── Sub-component: Form Modal (New / Edit) ────────────────────────────────────

function DispatchFormModal({ open, record, onClose, onSaved, allRecords }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [catCd, setCatCd] = useState("1");
  const [schoolModalOpen, setSchoolModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const isEdit = !!record;

  // Populate form when opening
  useEffect(() => {
    if (!open) return;
    if (record) {
      form.setFieldsValue({
        classificationCd: record.classificationCd,
        name: record.name,
        graduationYm: record.graduationYm || "",
        graduationDeptCd: record.graduationDeptCd || "",
        graduationDept: record.graduationDept || "",
        highSchoolCd: record.highSchoolCd || "",
        establishment: record.establishment || "",
        companyName: record.companyName || "",
        highSchoolName: record.highSchoolName || "",
        highSchoolPref: record.highSchoolPref || "",
        jobTitleCd: record.jobTitleCd || "",
        jobTitle: record.jobTitle || "",
        postalCode: record.postalCode || "",
        prefecture: record.prefecture || "",
        city: record.city || "",
        town: record.town || "",
        streetNo: record.streetNo || "",
        building: record.building || "",
        tel: record.tel || "",
        designatedSchoolA: !!record.designatedSchoolA,
        designatedSchoolB: !!record.designatedSchoolB,
        scheduleType: record.scheduleType || "",
        scheduleTypeCheck: record.scheduleTypeCheck || "",
        remarks: record.remarks || "",
        stopStatus: record.stopStatus || "発送",
      });
      setCatCd(record.classificationCd || "1");
      setSelectedSchool(
        record.highSchoolCd
          ? {
              cd: record.highSchoolCd,
              name: record.highSchoolName,
              pref: record.highSchoolPref,
              establishment: record.establishment,
              schedule: record.scheduleType,
            }
          : null,
      );
    } else {
      form.resetFields();
      form.setFieldsValue({ classificationCd: "1", stopStatus: "発送" });
      setCatCd("1");
      setSelectedSchool(null);
    }
  }, [open, record, form]);

  const handleCatChange = (val) => {
    setCatCd(val);
    const defaultJobs = {
      1: "1",
      2: "2",
      3: "3",
      4: "4",
      5: "5",
      6: "6",
      7: "7",
      8: "8",
      9: "9",
      10: "10",
      22: "2",
    };
    form.setFieldsValue({ jobTitleCd: defaultJobs[val] || "" });
  };

  const handlePostalLookup = () => {
    const raw = (form.getFieldValue("postalCode") || "").replace(/[-\s]/g, "");
    const found = POSTAL_MAP[raw];
    if (found) {
      form.setFieldsValue({
        prefecture: found.prefecture,
        city: found.city,
        town: found.town,
      });
      message.success("住所を自動入力しました。");
    } else {
      message.warning("該当する住所が見つかりませんでした。");
    }
  };

  const handleSchoolSelect = (school) => {
    setSelectedSchool(school);
    setSchoolModalOpen(false);
    form.setFieldsValue({
      highSchoolCd: school.cd,
      highSchoolName: school.name,
      highSchoolPref: school.pref,
      establishment: school.establishment,
      scheduleType: school.schedule,
      scheduleTypeCheck: school.schedule,
    });
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        id: isEdit ? record.id : newId(allRecords),
        classificationCd: values.classificationCd,
        name: values.name,
        graduationYm: values.graduationYm || "",
        graduationDeptCd: values.graduationDeptCd || "",
        graduationDept:
          (DEPT_OPTIONS.find((d) => d.value === values.graduationDeptCd) || {})
            .label ||
          values.graduationDept ||
          "",
        highSchoolCd: values.highSchoolCd || "",
        establishment: values.establishment || "",
        companyName: values.companyName || "",
        highSchoolName: values.highSchoolName || "",
        highSchoolPrefCd: "",
        highSchoolPref: values.highSchoolPref || "",
        jobTitleCd: values.jobTitleCd || "",
        jobTitle:
          (JOB_TITLE_OPTIONS.find((j) => j.value === values.jobTitleCd) || {})
            .label ||
          values.jobTitle ||
          "",
        postalCode: values.postalCode || "",
        prefCd: "",
        prefecture: values.prefecture || "",
        city: values.city || "",
        town: values.town || "",
        streetNo: values.streetNo || "",
        building: values.building || "",
        tel: values.tel || "",
        designatedSchoolA: values.designatedSchoolA ? 1 : 0,
        designatedSchoolB: values.designatedSchoolB ? 1 : 0,
        scheduleType: values.scheduleType || "",
        scheduleTypeCheck: values.scheduleTypeCheck || "",
        remarks: values.remarks || "",
        stopStatus: values.stopStatus || "発送",
      };
      confirmSave({
        t,
        detail: isEdit
          ? `${payload.name} の発送先情報を更新します。( Update dispatch address record for ${payload.name}. )`
          : `${payload.name} を発送先として新規登録します。( Register new dispatch address record for ${payload.name}. )`,
        onOk: () => {
          mockDb.saveDispatch(payload);
          message.success(
            isEdit ? "発送先を更新しました。" : "発送先を登録しました。",
          );
          onSaved();
        },
      });
    } catch {
      // validation errors shown inline
    }
  };

  const isHighSchool = HIGH_SCHOOL_CATS.has(catCd);
  const isCompany = COMPANY_CATS.has(catCd);
  const isGrad = GRAD_CATS.has(catCd);

  // Shared label style
  const labelStyle = {
    padding: "6px 12px",
    fontWeight: 500,
    backgroundColor: "#fafafa",
    whiteSpace: "nowrap",
    verticalAlign: "middle",
    fontSize: "12px",
    borderRight: "1px solid #e0e6f0",
  };

  const reqMark = <span style={{ color: "red", marginLeft: 2 }}>*</span>;

  return (
    <Modal
      title={
        <span style={{ color: "var(--color-primary)", fontWeight: 700, fontSize: 16 }}>
          {isEdit
            ? "Update Dispatch Address (発送先更新)"
            : "Register Dispatch Address (発送先新規登録)"}
        </span>
      }
      open={open}
      onCancel={onClose}
      width={850}
      footer={
        <Space>
          <Button icon={<SaveOutlined />} type="primary" onClick={handleSave}>
            {t("save")}
          </Button>
          <Button icon={<CloseOutlined />} onClick={onClose}>
            {t("cancel")}
          </Button>
        </Space>
      }
      destroyOnClose
    >
      <Form form={form} layout="vertical" size="small">
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            border: "1px solid #d0d7e3",
            borderRadius: "4px",
            overflow: "hidden",
          }}
        >
          <tbody>
            {/* Row: 発送分類 */}
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>
                Category (発送分類){reqMark}
              </td>
              <td colSpan={3} style={{ padding: "6px 12px" }}>
                <Form.Item
                  name="classificationCd"
                  rules={[
                    {
                      required: true,
                      message: "Please select a dispatch category",
                    },
                  ]}
                  style={{ marginBottom: 0 }}
                >
                  <Select
                    style={{ width: 280 }}
                    onChange={handleCatChange}
                    placeholder="Select category"
                  >
                    {CATEGORY_OPTIONS.map((o) => (
                      <Option key={o.value} value={o.value}>
                        {o.value} — {o.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </td>
            </tr>

            {/* Row: 氏名 / 職名 */}
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>
                Name / Principal (氏名 / 校長名){reqMark}
              </td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item
                  name="name"
                  rules={[{ required: true, message: "Please enter a name" }]}
                  style={{ marginBottom: 0 }}
                >
                  <Input
                    maxLength={255}
                    style={{ width: "100%" }}
                    placeholder="Enter name"
                  />
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>Job Title (職名)</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="jobTitleCd" style={{ marginBottom: 0 }}>
                  <Select style={{ width: "100%" }} placeholder="— 選択 —">
                    <Option value="">— 選択 —</Option>
                    {JOB_TITLE_OPTIONS.map((o) => (
                      <Option key={o.value} value={o.value}>
                        {o.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </td>
            </tr>

            {/* Graduation fields — only for alumni/retired */}
            {isGrad && (
              <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
                <td style={{ ...labelStyle, width: "18%" }}>
                  Graduation Year/Month (卒業年月)
                </td>
                <td style={{ padding: "6px 12px", width: "32%" }}>
                  <Form.Item name="graduationYm" style={{ marginBottom: 0 }}>
                    <Input
                      placeholder="e.g. 200203 (YYYYMM)"
                      maxLength={10}
                      style={{ width: "100%" }}
                    />
                  </Form.Item>
                </td>
                <td style={{ ...labelStyle, width: "18%" }}>
                  Department (卒業学科)
                </td>
                <td style={{ padding: "6px 12px", width: "32%" }}>
                  <Form.Item
                    name="graduationDeptCd"
                    style={{ marginBottom: 0 }}
                  >
                    <Select
                      style={{ width: "100%" }}
                      allowClear
                      placeholder="— 選択 —"
                    >
                      <Option value="">— 選択 —</Option>
                      {DEPT_OPTIONS.map((o) => (
                        <Option key={o.value} value={o.value}>
                          {o.label}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </td>
              </tr>
            )}

            {/* Company name — only for 企業 */}
            {isCompany && (
              <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
                <td style={{ ...labelStyle, width: "18%" }}>
                  Company Name (会社名)
                </td>
                <td colSpan={3} style={{ padding: "6px 12px" }}>
                  <Form.Item name="companyName" style={{ marginBottom: 0 }}>
                    <Input
                      maxLength={30}
                      style={{ width: "60%" }}
                      placeholder="Enter company name"
                    />
                  </Form.Item>
                </td>
              </tr>
            )}

            {/* High school fields — only for high school categories */}
            {isHighSchool && (
              <>
                <tr
                  style={{
                    borderBottom: "1px solid #e0e6f0",
                    background: "#f7f9fc",
                  }}
                >
                  <td
                    colSpan={4}
                    style={{
                      padding: "8px 12px",
                      fontWeight: 600,
                      fontSize: 12,
                      color: "var(--color-primary)",
                    }}
                  >
                    High School Info (高校情報)
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
                  <td style={{ ...labelStyle, width: "18%" }}>
                    School Code (高校CD)
                  </td>
                  <td style={{ padding: "6px 12px", width: "32%" }}>
                    <Space.Compact style={{ width: "100%" }}>
                      <Form.Item
                        name="highSchoolCd"
                        style={{ marginBottom: 0, flex: 1 }}
                      >
                        <Input
                          maxLength={10}
                          style={{ width: "100%" }}
                          readOnly
                          placeholder="Select from search"
                        />
                      </Form.Item>
                      <Button
                        size="middle"
                        onClick={() => setSchoolModalOpen(true)}
                      >
                        {t("search")}
                      </Button>
                      {/* R231 §screenBehavior + Module 7 (alumni.js) §alumni-school-master:
                          the design docs confirm this module's search screen should
                          be able to drill into the school master (001_TCD_学校住所) to
                          add/edit a school — the school master is owned/WRITTEN only
                          by the Alumni/Graduate-Faculty module's R236/R237 screens
                          (surfaced here as Alumni.jsx's SchoolMasterModal). That modal
                          is a local sub-component of Alumni.jsx, not a separately
                          routed screen, so there is no real drill-through target to
                          link to directly from here yet. As a stand-in, this button
                          navigates to the Alumni module page, where "学校マスタ管理"
                          opens the actual add/edit modal — this is NOT the documented
                          entry point itself, just the closest reachable substitute
                          until the school master gets its own routable screen. */}
                      <Tooltip title="Add / edit this school in the Alumni module's School Master (学校マスタ管理) — see code comment for why this is a substitute link, not the documented entry point">
                        <Button
                          size="middle"
                          icon={<LinkOutlined />}
                          onClick={() => navigate("/alumni")}
                        >
                          学校マスタ
                        </Button>
                      </Tooltip>
                    </Space.Compact>
                  </td>
                  <td style={{ ...labelStyle, width: "18%" }}>Type (設立)</td>
                  <td style={{ padding: "6px 12px", width: "32%" }}>
                    <Form.Item name="establishment" style={{ marginBottom: 0 }}>
                      <Input
                        maxLength={50}
                        style={{ width: "100%" }}
                        readOnly
                      />
                    </Form.Item>
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
                  <td style={{ ...labelStyle, width: "18%" }}>
                    High School Name (高校名)
                  </td>
                  <td style={{ padding: "6px 12px", width: "32%" }}>
                    <Form.Item
                      name="highSchoolName"
                      style={{ marginBottom: 0 }}
                    >
                      <Input
                        maxLength={255}
                        style={{ width: "100%" }}
                        placeholder="Enter high school name"
                      />
                    </Form.Item>
                  </td>
                  <td style={{ ...labelStyle, width: "18%" }}>
                    HS Prefecture (高校都道府県)
                  </td>
                  <td style={{ padding: "6px 12px", width: "32%" }}>
                    <Form.Item
                      name="highSchoolPref"
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        style={{ width: "100%" }}
                        allowClear
                        placeholder="— 選択 —"
                      >
                        <Option value="">— 選択 —</Option>
                        {PREFECTURES.map((p) => (
                          <Option key={p} value={p}>
                            {p}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
                  <td style={{ ...labelStyle, width: "18%" }}>
                    Schedule Type (定時チェック)
                  </td>
                  <td style={{ padding: "6px 12px", width: "32%" }}>
                    <Form.Item
                      name="scheduleTypeCheck"
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        style={{ width: "100%" }}
                        placeholder="— Select —"
                      >
                        <Option value="">— Select —</Option>
                        <Option value="全日制">全日制 (Full-time)</Option>
                        <Option value="定時制">定時制 (Part-time)</Option>
                        <Option value="通信制">通信制 (Correspondence)</Option>
                      </Select>
                    </Form.Item>
                  </td>
                  <td style={{ ...labelStyle, width: "18%" }}>
                    Designated School (指定校)
                  </td>
                  <td style={{ padding: "6px 12px", width: "32%" }}>
                    {/* R231/R232/R233: designated_school_a / designated_school_b
                        are live, populated DB columns on 001_T_日工大通信発送先,
                        but neither is documented in either Cognos design
                        workbook. This "Recommendation A / Recommendation B"
                        checkbox treatment is the mock author's own unverified
                        guess (evidently reverse-engineered from the DB schema,
                        not from any design doc) — it is NOT a confirmed
                        requirement and needs client validation before being
                        treated as accurate. */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px",
                      }}
                    >
                      <Form.Item
                        name="designatedSchoolA"
                        valuePropName="checked"
                        style={{ marginBottom: 0 }}
                      >
                        <Checkbox>Recommendation A (A推薦)</Checkbox>
                      </Form.Item>
                      <Form.Item
                        name="designatedSchoolB"
                        valuePropName="checked"
                        style={{ marginBottom: 0 }}
                      >
                        <Checkbox>Recommendation B (B推薦)</Checkbox>
                      </Form.Item>
                    </div>
                  </td>
                </tr>
              </>
            )}

            {/* Address section header */}
            <tr
              style={{
                borderBottom: "1px solid #e0e6f0",
                background: "#f7f9fc",
              }}
            >
              <td
                colSpan={4}
                style={{
                  padding: "8px 12px",
                  fontWeight: 600,
                  fontSize: 12,
                  color: "var(--color-primary)",
                }}
              >
                Address (住所)
              </td>
            </tr>

            {/* 〒 + TEL */}
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>
                Postal Code (〒){reqMark}
              </td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Space.Compact style={{ width: "100%" }}>
                  <Form.Item
                    name="postalCode"
                    rules={[
                      { required: true, message: "Please enter a postal code" },
                    ]}
                    style={{ marginBottom: 0, flex: 1 }}
                  >
                    <Input
                      maxLength={8}
                      placeholder="e.g. 3458501"
                      style={{ width: "100%" }}
                    />
                  </Form.Item>
                  <Tooltip title="Auto-fill address from postal code (郵便番号から住所を自動入力)">
                    <Button size="middle" onClick={handlePostalLookup}>
                      Lookup
                    </Button>
                  </Tooltip>
                </Space.Compact>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>TEL</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="tel" style={{ marginBottom: 0 }}>
                  <Input
                    maxLength={50}
                    style={{ width: "100%" }}
                    placeholder="Enter telephone number"
                  />
                </Form.Item>
              </td>
            </tr>

            {/* 都道府県 + 区郡市 */}
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>
                Prefecture (都道府県){reqMark}
              </td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item
                  name="prefecture"
                  rules={[
                    { required: true, message: "Please select a prefecture" },
                  ]}
                  style={{ marginBottom: 0 }}
                >
                  <Select style={{ width: "100%" }} placeholder="— Select —">
                    <Option value="">— Select —</Option>
                    {PREFECTURES.map((p) => (
                      <Option key={p} value={p}>
                        {p}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>
                City / District (区郡市){reqMark}
              </td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item
                  name="city"
                  rules={[
                    {
                      required: true,
                      message: "Please enter a city / district",
                    },
                  ]}
                  style={{ marginBottom: 0 }}
                >
                  <Input
                    maxLength={255}
                    style={{ width: "100%" }}
                    placeholder="Enter city/district"
                  />
                </Form.Item>
              </td>
            </tr>

            {/* 町村字 + 丁地番番地 */}
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>Town (町村字)</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="town" style={{ marginBottom: 0 }}>
                  <Input
                    maxLength={30}
                    style={{ width: "100%" }}
                    placeholder="Enter town"
                  />
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>
                Street No. (丁地番番地)
              </td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="streetNo" style={{ marginBottom: 0 }}>
                  <Input
                    maxLength={30}
                    style={{ width: "100%" }}
                    placeholder="Enter street number"
                  />
                </Form.Item>
              </td>
            </tr>

            {/* アパート・マンション等 */}
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>
                Building (アパート・マンション等)
              </td>
              <td colSpan={3} style={{ padding: "6px 12px" }}>
                <Form.Item name="building" style={{ marginBottom: 0 }}>
                  <Input
                    maxLength={30}
                    style={{ width: "60%" }}
                    placeholder="Enter building name"
                  />
                </Form.Item>
              </td>
            </tr>

            {/* 発送停止区分 + 備考 */}
            <tr>
              <td style={{ ...labelStyle, width: "18%" }}>
                Dispatch Status (発送停止区分){reqMark}
              </td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item
                  name="stopStatus"
                  rules={[
                    {
                      required: true,
                      message: "発送停止区分を選択してください",
                    },
                  ]}
                  style={{ marginBottom: 0 }}
                >
                  <Select style={{ width: "100%" }} placeholder="Select status">
                    {STOP_OPTIONS.map((o) => (
                      <Option key={o.value} value={o.value}>
                        {o.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>Remarks (備考)</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="remarks" style={{ marginBottom: 0 }}>
                  <Input
                    maxLength={255}
                    style={{ width: "100%" }}
                    placeholder="Enter remarks"
                  />
                </Form.Item>
              </td>
            </tr>
          </tbody>
        </table>

        <SchoolSearchModal
          open={schoolModalOpen}
          onSelect={handleSchoolSelect}
          onClose={() => setSchoolModalOpen(false)}
        />
      </Form>
    </Modal>
  );
}

// ── Main Page Component ───────────────────────────────────────────────────────

export default function Correspondence() {
  const { t } = useLanguage();
  const [dispatches, setDispatches] = useState([]);
  const [searchResults, setSearchResults] = useState(null); // null = not yet searched
  const [viewRecord, setViewRecord] = useState(null);
  const [editRecord, setEditRecord] = useState(null); // null = closed, false = new, object = edit
  const [formOpen, setFormOpen] = useState(false);
  const [tackOpen, setTackOpen] = useState(false);

  const [searchForm] = Form.useForm();

  const reload = () => {
    const list = mockDb.getDispatches() || [];
    setDispatches(list);
  };

  useEffect(() => {
    reload();
  }, []);

  // ── Search ─────────────────────────────────────────────────────────────────

  const handleSearch = () => {
    const v = searchForm.getFieldsValue();
    const results = dispatches.filter((d) => {
      if (
        v.classificationCd &&
        v.classificationCd !== "" &&
        d.classificationCd !== v.classificationCd
      )
        return false;
      if (v.stopStatus && v.stopStatus !== "" && d.stopStatus !== v.stopStatus)
        return false;
      if (v.name && !d.name.includes(v.name)) return false;
      if (
        v.highSchoolName &&
        !(d.highSchoolName || "").includes(v.highSchoolName)
      )
        return false;
      if (v.companyName && !(d.companyName || "").includes(v.companyName))
        return false;
      if (v.prefecture && d.prefecture !== v.prefecture) return false;
      if (v.remarks && !(d.remarks || "").includes(v.remarks)) return false;
      return true;
    });
    setSearchResults(results);
  };

  const handleReset = () => {
    searchForm.resetFields();
    setSearchResults(null);
  };

  const displayList = searchResults !== null ? searchResults : dispatches;

  // ── Delete ─────────────────────────────────────────────────────────────────

  const handleDeleteConfirm = (rec) => {
    confirmDelete({
      t,
      itemLabel: rec.name,
      onOk: () => {
        mockDb.deleteDispatch(rec.id);
        reload();
        setViewRecord(null);
        message.success("発送先を削除しました。");
      },
    });
  };

  // ── Open form handlers ──────────────────────────────────────────────────────

  const openNew = () => {
    setEditRecord(null);
    setFormOpen(true);
  };
  const openEdit = (rec) => {
    setViewRecord(null);
    setEditRecord(rec);
    setFormOpen(true);
  };

  const handleSaved = () => {
    setFormOpen(false);
    reload();
    // Refresh search results if a search was active
    if (searchResults !== null) handleSearch();
  };

  // ── Table columns ──────────────────────────────────────────────────────────

  const columns = [
    {
      title: "No.",
      key: "no",
      width: 50,
      render: (_, __, i) => i + 1,
    },
    {
      title: "Category ( 発送分類 )",
      dataIndex: "classificationCd",
      width: 130,
      render: (cd) => (
        <Tag color="blue" style={{ fontSize: 11 }}>
          {cd} {CATEGORY_MAP[cd] || cd}
        </Tag>
      ),
    },
    {
      title: "Name / Principal Name ( 氏名 / 校長名 )",
      dataIndex: "name",
      width: 140,
      ellipsis: true,
    },
    {
      title: "HS Name / Company Name ( 高校名 / 会社名 )",
      key: "org",
      width: 160,
      ellipsis: true,
      render: (_, r) => r.highSchoolName || r.companyName || "—",
    },
    {
      title: "Postal Code ( 〒 )",
      dataIndex: "postalCode",
      width: 85,
    },
    {
      title: "Prefecture ( 都道府県 )",
      dataIndex: "prefecture",
      width: 85,
    },
    {
      title: "Address Line ( 住所 )",
      key: "address",
      ellipsis: true,
      render: (_, r) => buildAddress(r),
    },
    {
      title: "Dispatch Status ( 発送区分 )",
      dataIndex: "stopStatus",
      width: 80,
      render: (s) => (
        <Tag
          color={s === "発送" ? "green" : s === "停止" ? "red" : "default"}
          style={{ fontSize: 11 }}
        >
          {s}
        </Tag>
      ),
    },
    {
      title: "Remarks ( 備考 )",
      dataIndex: "remarks",
      width: 120,
      ellipsis: true,
      render: (v) => v || "—",
    },
  ];

  return (
    <div style={{ padding: 16, background: "transparent", minHeight: "100vh" }}>
      {/* Page header */}
      <div
        style={{
          background: "var(--color-primary)",
          color: "#fff",
          padding: "8px 14px",
          fontWeight: 700,
          fontSize: 14,
          marginBottom: 16,
          borderRadius: 2,
        }}
      >
        Nikkodai Tsushin Dispatch Address Management ( 【日工大通信】発送先管理
        )
      </div>

      {/* ── Search Panel ── */}
      <div
        style={{
          border: "1px solid #d0d7e3",
          borderRadius: 4,
          padding: "12px 16px",
          marginBottom: 16,
          background: "#f8fafd",
        }}
      >
        <div
          style={{
            fontWeight: 600,
            fontSize: 12,
            color: "var(--color-primary)",
            marginBottom: 10,
          }}
        >
          Search Conditions ( 検索条件 )
        </div>
        <Form
          form={searchForm}
          size="small"
          layout="inline"
          style={{ rowGap: 8 }}
        >
          <Row gutter={[16, 8]} style={{ width: "100%" }}>
            <Col span={6}>
              <Form.Item
                label="Category ( 発送分類 )"
                name="classificationCd"
                style={{ marginBottom: 4 }}
              >
                <Select style={{ width: 160 }} allowClear placeholder="すべて">
                  {CATEGORY_OPTIONS.map((o) => (
                    <Option key={o.value} value={o.value}>
                      {o.value} — {o.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item
                label="Stop Status ( 発送停止 )"
                name="stopStatus"
                style={{ marginBottom: 4 }}
              >
                <Select style={{ width: 100 }} allowClear placeholder="すべて">
                  {STOP_OPTIONS.map((o) => (
                    <Option key={o.value} value={o.value}>
                      {o.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item
                label="Prefecture ( 都道府県 )"
                name="prefecture"
                style={{ marginBottom: 4 }}
              >
                <Select style={{ width: 120 }} allowClear placeholder="すべて">
                  {PREFECTURES.map((p) => (
                    <Option key={p} value={p}>
                      {p}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="Name ( 氏名 )"
                name="name"
                style={{ marginBottom: 4 }}
              >
                <Input style={{ width: 140 }} placeholder="部分一致" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="HS Name ( 高校名 )"
                name="highSchoolName"
                style={{ marginBottom: 4 }}
              >
                <Input style={{ width: 160 }} placeholder="部分一致" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="Company Name ( 会社名 )"
                name="companyName"
                style={{ marginBottom: 4 }}
              >
                <Input style={{ width: 160 }} placeholder="部分一致" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="Remarks ( 備考 )"
                name="remarks"
                style={{ marginBottom: 4 }}
              >
                <Input style={{ width: 160 }} placeholder="部分一致" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
        <div style={{ textAlign: "right", marginTop: 8 }}>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>
              {t("reset")} ( クリア )
            </Button>
            <Button
              icon={<SearchOutlined />}
              type="primary"
              onClick={handleSearch}
            >
              {t("search")} ( 検索 )
            </Button>
          </Space>
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 10,
        }}
      >
        <div style={{ fontSize: 12, color: "#555" }}>
          {searchResults !== null
            ? `検索結果: ${searchResults.length} 件 / 全 ${dispatches.length} 件`
            : `全 ${dispatches.length} 件`}
        </div>
        <Space>
          <Button
            icon={<PlusOutlined />}
            type="primary"
            onClick={openNew}
            size="small"
          >
            {t("add")} ( 新規登録 )
          </Button>
          <Button
            icon={<PrinterOutlined />}
            onClick={() => setTackOpen(true)}
            size="small"
          >
            {t("print")} ( タックシール印刷 )
          </Button>
        </Space>
      </div>

      {/* ── Results Table ── */}
      <Table
        dataSource={displayList}
        columns={columns}
        rowKey="id"
        size="small"
        bordered
        pagination={{ pageSize: 15, size: "small", showSizeChanger: false }}
        onRow={(record) => ({
          onClick: () => setViewRecord(record),
          style: { cursor: "pointer", fontSize: 12 },
        })}
        rowClassName={(_, idx) => (idx % 2 === 0 ? "" : "table-row-alt")}
        style={{ fontSize: 12 }}
        scroll={{ x: 900 }}
        locale={{ emptyText: t("noResults") }}
      />

      {/* Row highlight CSS */}
      <style>{`
        .table-row-alt td { background: #f7f9fc !important; }
        .ant-table-tbody > tr:hover > td { background: #e8f0fe !important; }
      `}</style>

      {/* ── Modals ── */}
      <ViewModal
        record={viewRecord}
        onClose={() => setViewRecord(null)}
        onEdit={openEdit}
        onDelete={handleDeleteConfirm}
      />

      <DispatchFormModal
        open={formOpen}
        record={editRecord}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
        allRecords={dispatches}
      />

      <TackSealModal
        open={tackOpen}
        onClose={() => setTackOpen(false)}
        dispatches={displayList}
      />
    </div>
  );
}
