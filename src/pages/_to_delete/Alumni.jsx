import React, { useState, useEffect, useRef } from "react";
import {
  Table, Button, Form, Input, Select, Modal, message,
  Space, Row, Col, Checkbox, Tag, Tooltip, Divider,
} from "antd";
import {
  SearchOutlined, PlusOutlined, PrinterOutlined, EditOutlined,
  DeleteOutlined, CloseOutlined, SaveOutlined, ReloadOutlined,
  FileExcelOutlined, BookOutlined, DownloadOutlined, UserAddOutlined,
} from "@ant-design/icons";
import { mockDb } from "../services/mockData";
import { useLanguage } from "../i18n";
import { confirmDelete, confirmSave, confirmPrint } from "../utils/confirm";
import * as XLSX from "xlsx";
const { Option } = Select;

// ── Constants & Masters (R235 / R236 / R237) ──────────────────────────────────

const PREFECTURES = [
  "北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県",
  "茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県",
  "新潟県","富山県","石川県","福井県","山梨県","長野県",
  "岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府",
  "兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県",
  "山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県",
  "長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県",
];

// R235 P06: Fixed options 22 (中学校教員) and 2 (高校教員)
const CATEGORY_OPTIONS = [
  { value: "2", label: "2 高校教員 (High School Teacher)" },
  { value: "22", label: "22 中学校教員 (Junior High Teacher)" },
];

const JOB_TITLE_OPTIONS = [
  { value: "1", label: "1 教諭" },
  { value: "2", label: "2 副校長" },
  { value: "3", label: "3 校長" },
  { value: "4", label: "4 主任" },
  { value: "5", label: "5 非常勤講師" },
];
const JOB_MAP = Object.fromEntries(JOB_TITLE_OPTIONS.map((o) => [o.value, o.label]));

const SCHOOL_KBN_OPTIONS = [
  { value: "0", label: "0 小・中学校" },
  { value: "1", label: "1 高等学校" },
  { value: "9", label: "9 その他" },
];

const ESTABLISHMENT_OPTIONS = [
  { value: "公立", label: "公立" },
  { value: "私立", label: "私立" },
  { value: "国立", label: "国立" },
];

const SCHEDULE_OPTIONS = [
  { value: "全日制", label: "全日制" },
  { value: "定時制", label: "定時制" },
  { value: "通信制", label: "通信制" },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildAddress(rec) {
  return [rec.prefecture, rec.city, rec.town, rec.streetNo, rec.building]
    .filter(Boolean)
    .join("");
}

const exportToExcel = (data) => {
  if (!data || data.length === 0) {
    message.warning("出力するデータがありません (No data to export)");
    return;
  }

  const headers = [
    "県名",
    "学校CD",
    "学校名",
    "定時",
    "職名",
    "氏名",
    "卒業年月",
    "卒業学科",
    "〒",
    "都道府県",
    "区郡市",
    "町村字",
    "丁・地番・番地",
    "ｱﾊﾟｰﾄ・ﾏﾝｼｮﾝ等",
    "TEL",
    "備考",
  ];

  const rows = data.map((a) => [
    a.highSchoolPref || "",
    a.highSchoolCd || "",
    a.highSchoolName || "",
    a.schedule || "",
    JOB_MAP[a.jobTitleCd] || a.jobTitleCd || "",
    a.name || "",
    a.graduationYm || "",
    a.graduationDeptCd || "",
    a.postalCode || "",
    a.prefecture || "",
    a.city || "",
    a.town || "",
    a.streetNo || "",
    a.building || "",
    a.tel || "",
    a.remarks || "",
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "卒業生教員一覧");

  const filename = `卒業生教員一覧_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}.xlsx`;
  XLSX.writeFile(wb, filename);
  message.success("EXCELデータを出力しました (Excel exported successfully)");
};

// ── Sub-component: School Search Modal ───────────────────────────────────────

function SchoolSearchModal({ open, onSelect, onClose }) {
  const { t } = useLanguage();
  const [keyword, setKeyword] = useState("");
  const [prefFilter, setPrefFilter] = useState("");
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (open) setResults(mockDb.getSchoolMasters());
  }, [open]);

  const handleSearch = () => {
    const all = mockDb.getSchoolMasters();
    setResults(
      all.filter(
        (s) =>
          (!keyword || s.name.includes(keyword) || s.cd.includes(keyword)) &&
          (!prefFilter || s.pref === prefFilter)
      )
    );
  };

  const cols = [
    { title: "学校コード (cd)", dataIndex: "cd", width: 110 },
    { title: "学校名 (s_name)", dataIndex: "name", ellipsis: true },
    { title: "都道府県 (ken)", dataIndex: "pref", width: 100 },
    { title: "設立", dataIndex: "establishment", width: 80 },
    { title: "全日制/定時制", dataIndex: "schedule", width: 100 },
    {
      title: "選択",
      key: "action",
      width: 70,
      render: (_, r) => (
        <Button size="small" type="link" onClick={() => { onSelect(r); onClose(); }}>
          選択
        </Button>
      ),
    },
  ];
  return (
    <Modal
      title={<span style={{ color: "var(--color-primary)", fontWeight: 700 }}>学校マスタ検索</span>}
      open={open} onCancel={onClose} width={700} footer={null} destroyOnClose
    >
      <Space style={{ marginBottom: 12 }}>
        <Input
          placeholder="学校名または学校コード"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ width: 220 }}
          size="small"
        />
        <Select
          placeholder="都道府県"
          value={prefFilter || undefined}
          onChange={setPrefFilter}
          allowClear
          style={{ width: 140 }}
          size="small"
        >
          {PREFECTURES.map((p) => <Option key={p} value={p}>{p}</Option>)}
        </Select>
        <Button icon={<SearchOutlined />} size="small" type="primary" onClick={handleSearch}>
          {t("search")}
        </Button>
      </Space>
      <Table
        dataSource={results} columns={cols} rowKey="cd" size="small"
        pagination={{ pageSize: 8, size: "small" }} bordered
        style={{ fontSize: 12 }}
        locale={{ emptyText: t("noResults") }}
      />
    </Modal>
  );
}

// ── Sub-component: Alumni Form Modal (R232 / R233) ────────────────────────────

function AlumniFormModal({ open, record, onClose, onSaved, allRecords }) {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  const [schoolModalOpen, setSchoolModalOpen] = useState(false);
  const isEdit = !!record;

  useEffect(() => {
    if (open) {
      if (record) {
        form.setFieldsValue({ ...record });
      } else {
        form.resetFields();
        form.setFieldsValue({ categoryCd: "2", stopStatus: "発送" });
      }
    }
  }, [open, record, form]);

  const handleSchoolSelect = (school) => {
    form.setFieldsValue({
      highSchoolCd: school.cd,
      highSchoolName: school.name,
      highSchoolPref: school.pref,
      establishment: school.establishment,
      schedule: school.schedule,
    });
  };

  const handleSave = () => {
    form.validateFields().then((values) => {
      const rec = { ...values, id: record?.id || `AL${Date.now().toString().slice(-4)}` };
      confirmSave({
        t,
        detail: isEdit
          ? `${rec.name || rec.id} の卒業生教員情報を更新します。`
          : `${rec.name || rec.id} を卒業生教員として新規登録します。`,
        onOk: () => {
          mockDb.saveAlumni(rec);
          onSaved();
          onClose();
          message.success(isEdit ? "更新しました" : "登録しました");
        },
      });
    }).catch(() => {});
  };

  const labelStyle = {
    padding: "6px 12px", fontWeight: 500, backgroundColor: "#fafafa",
    whiteSpace: "nowrap", verticalAlign: "middle", fontSize: 12,
    borderRight: "1px solid #e0e6f0",
  };
  const reqMark = <span style={{ color: "red", marginLeft: 2 }}>*</span>;

  return (
    <Modal
      title={
        <span style={{ color: "var(--color-primary)", fontWeight: 700, fontSize: 16 }}>
          {isEdit ? "卒業生教員更新 (R232)" : "卒業生教員新規登録 (R233)"}
        </span>
      }
      open={open} onCancel={onClose} width={850}
      footer={
        <Space>
          <Button icon={<SaveOutlined />} type="primary" onClick={handleSave}>
            {t("save")}
          </Button>
          <Button icon={<CloseOutlined />} onClick={onClose}>{t("cancel")}</Button>
        </Space>
      }
      destroyOnClose
    >
      <Form form={form} layout="vertical" size="small">
        <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #d0d7e3", borderRadius: 4 }}>
          <tbody>
            <tr style={{ borderBottom: "1px solid #e0e6f0", background: "#f7f9fc" }}>
              <td colSpan={4} style={{ padding: "8px 12px", fontWeight: 600, fontSize: 12, color: "var(--color-primary)" }}>
                発送分類・学校情報
              </td>
            </tr>
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>発送分類CD{reqMark}</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="categoryCd" rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                  <Select style={{ width: "100%" }}>
                    {CATEGORY_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                  </Select>
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>学校コード (cd)</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Space.Compact style={{ width: "100%" }}>
                  <Form.Item name="highSchoolCd" style={{ marginBottom: 0, flex: 1 }}>
                    <Input readOnly style={{ width: "100%" }} placeholder="検索から選択" />
                  </Form.Item>
                  <Button size="middle" onClick={() => setSchoolModalOpen(true)}>{t("search")}</Button>
                </Space.Compact>
              </td>
            </tr>
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>学校名 (s_name)</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="highSchoolName" style={{ marginBottom: 0 }}>
                  <Input readOnly style={{ width: "100%" }} />
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>都道府県 (ken)</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="highSchoolPref" style={{ marginBottom: 0 }}>
                  <Input readOnly style={{ width: "100%" }} />
                </Form.Item>
              </td>
            </tr>

            <tr style={{ borderBottom: "1px solid #e0e6f0", background: "#f7f9fc" }}>
              <td colSpan={4} style={{ padding: "8px 12px", fontWeight: 600, fontSize: 12, color: "var(--color-primary)" }}>
                教員個人情報
              </td>
            </tr>
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>氏名{reqMark}</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="name" rules={[{ required: true, message: "氏名を入力してください" }]} style={{ marginBottom: 0 }}>
                  <Input maxLength={255} style={{ width: "100%" }} placeholder="例: 山田 太郎" />
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>職名</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="jobTitleCd" style={{ marginBottom: 0 }}>
                  <Select style={{ width: "100%" }} placeholder="— 選択 —" allowClear>
                    {JOB_TITLE_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                  </Select>
                </Form.Item>
              </td>
            </tr>
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>卒業年月 (YYYYMM)</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item
                  name="graduationYm"
                  rules={[{ pattern: /^\d{6}$/, message: "YYYYMM形式で6桁の数字を入力してください" }]}
                  style={{ marginBottom: 0 }}
                >
                  <Input placeholder="例: 202003" maxLength={6} style={{ width: "100%" }} />
                </Form.Item>
              </td>
              <td style={{ ...labelStyle, width: "18%" }}>卒業学科</td>
              <td style={{ padding: "6px 12px", width: "32%" }}>
                <Form.Item name="graduationDeptCd" style={{ marginBottom: 0 }}>
                  <Input maxLength={255} placeholder="例: 機械工学科" style={{ width: "100%" }} />
                </Form.Item>
              </td>
            </tr>
            <tr style={{ borderBottom: "1px solid #e0e6f0" }}>
              <td style={{ ...labelStyle, width: "18%" }}>発送停止区分</td>
              <td colSpan={3} style={{ padding: "6px 12px" }}>
                <Form.Item name="stopStatus" initialValue="発送" style={{ marginBottom: 0 }}>
                  <Select style={{ width: 180 }}>
                    <Option value="発送">発送</Option>
                    <Option value="停止">停止</Option>
                    <Option value="不明">不明</Option>
                  </Select>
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

// ── Sub-component: School Master Modal (R236 / R237) ──────────────────────────

function SchoolMasterModal({ open, onClose, onSaved }) {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  const [schools, setSchools] = useState([]);
  const [editingSchool, setEditingSchool] = useState(null);

  useEffect(() => {
    if (open) {
      setSchools(mockDb.getSchoolMasters());
      setEditingSchool(null);
      form.resetFields();
    }
  }, [open, form]);

  const handleSave = () => {
    form.validateFields().then((values) => {
      const rec = {
        kbn: values.kbn,
        cd: values.cd,
        name: values.name,
        establishment: values.establishment,
        schedule: values.schedule || "",
        postalCode: values.postalCode || "",
        pref: values.pref,
        addressMode: values.addressMode || "1",
        address: values.address || "",
      };
      confirmSave({
        t,
        detail: `${rec.name || rec.cd} の学校マスタ情報を保存します。`,
        onOk: () => {
          mockDb.saveSchoolMaster(rec);
          setSchools(mockDb.getSchoolMasters());
          form.resetFields();
          setEditingSchool(null);
          message.success("学校マスタを保存しました");
          if (onSaved) onSaved();
        },
      });
    }).catch(() => {});
  };

  const handleEdit = (school) => {
    setEditingSchool(school);
    form.setFieldsValue({
      kbn: school.kbn || "1",
      cd: school.cd,
      name: school.name,
      establishment: school.establishment,
      schedule: school.schedule,
      postalCode: school.postalCode,
      pref: school.pref,
      addressMode: "1",
      address: school.address,
    });
  };

  const handleDelete = (cd, name) => {
    confirmDelete({
      t,
      itemLabel: `${name || ""} (${cd})`,
      onOk: () => {
        mockDb.deleteSchoolMaster(cd);
        setSchools(mockDb.getSchoolMasters());
        message.success("削除しました");
        if (onSaved) onSaved();
      },
    });
  };

  const labelStyle = {
    padding: "6px 12px", fontWeight: 500, backgroundColor: "#fafafa",
    whiteSpace: "nowrap", verticalAlign: "middle", fontSize: 12,
    borderRight: "1px solid #e0e6f0",
  };
  const reqMark = <span style={{ color: "red", marginLeft: 2 }}>*</span>;

  const cols = [
    { title: "学校区分 (kbn)", dataIndex: "kbn", width: 100, render: (v) => v === "0" ? "0 小・中学校" : v === "9" ? "9 その他" : "1 高等学校" },
    { title: "学校コード (cd)", dataIndex: "cd", width: 110 },
    { title: "学校名 (s_name)", dataIndex: "name", ellipsis: true },
    { title: "都道府県", dataIndex: "pref", width: 90 },
    { title: "設立", dataIndex: "establishment", width: 70 },
    {
      title: "操作",
      key: "actions",
      width: 120,
      render: (_, r) => (
        <Space size="small">
          <Button size="small" type="link" onClick={() => handleEdit(r)}>{t("edit")}</Button>
          <Button size="small" type="link" danger onClick={() => handleDelete(r.cd, r.name)}>{t("delete")}</Button>
        </Space>
      ),
    },
  ];

  return (
    <Modal
      title={<span style={{ color: "var(--color-primary)", fontWeight: 700, fontSize: 16 }}>学校マスタ登録・更新 (R236/R237)</span>}
      open={open} onCancel={onClose} width={900}
      footer={<Button onClick={onClose}>{t("close")}</Button>}
      destroyOnClose
    >
      <div style={{ border: "1px solid #d0d7e3", borderRadius: 4, padding: "12px 16px", marginBottom: 16, background: "#f8fafd" }}>
        <div style={{ fontWeight: 600, fontSize: 12, color: "var(--color-primary)", marginBottom: 8 }}>
          {editingSchool ? "学校マスタ編集 (R236)" : "学校マスタ新規登録 (R237)"}
        </div>
        <Form form={form} size="small" layout="vertical">
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="kbn" label="学校区分 *" initialValue="1" rules={[{ required: true }]}>
                <Select disabled={!!editingSchool}>
                  {SCHOOL_KBN_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="cd" label="学校コード *" rules={[{ required: true, max: 10, message: "10文字以内で入力してください" }]}>
                <Input disabled={!!editingSchool} placeholder="例: 112104" maxLength={10} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="name" label="学校名 *" rules={[{ required: true, max: 255 }]}>
                <Input placeholder="例: 日本工業大学高等学校" maxLength={255} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="establishment" label="設立" initialValue="私立">
                <Select>
                  {ESTABLISHMENT_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="schedule" label="全日制/定時制" initialValue="全日制">
                <Select allowClear>
                  {SCHEDULE_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="pref" label="都道府県 *" rules={[{ required: true }]}>
                <Select placeholder="— 選択 —">
                  {PREFECTURES.map((p) => <Option key={p} value={p}>{p}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="postalCode" label="郵便番号">
                <Input placeholder="例: 345-8501" maxLength={255} />
              </Form.Item>
            </Col>
            <Col span={16}>
              <Form.Item name="address" label="学校住所">
                <Input placeholder="例: 南埼玉郡宮代町学園台1-1" maxLength={255} />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ textAlign: "right", marginTop: 8 }}>
            <Space>
              {editingSchool && (
                <Button onClick={() => { setEditingSchool(null); form.resetFields(); }}>編集キャンセル</Button>
              )}
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
                {editingSchool ? "更新保存" : "新規登録"}
              </Button>
            </Space>
          </div>
        </Form>
      </div>

      <Table
        dataSource={schools} columns={cols} rowKey="cd" size="small" bordered
        pagination={{ pageSize: 6, size: "small" }}
        style={{ fontSize: 12 }}
        locale={{ emptyText: t("noResults") }}
      />
    </Modal>
  );
}

// ── Tack Seal Print Modal (R235 Sheet 03 & 04) ────────────────────────────────

function TackSealPrintModal({ open, mode, serialNo, excludeInvalid, onClose, alumni }) {
  const { t } = useLanguage();
  const printRef = useRef(null);

  // R235 P05: 印刷不可除外 Filter Logic (〒 IS NOT NULL AND 発送停止区分 = '発送')
  const filtered = alumni.filter((a) => {
    if (excludeInvalid) {
      return a.postalCode && a.stopStatus === "発送";
    }
    return true;
  });

  const doPrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open("", "_blank", "width=800,height=600");
    win.document.write(`
      <html><head><title>タックシール印刷 (R235)</title>
      <style>
        body { margin: 0; font-family: serif; }
        .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; padding: 12px; }
        .label { border: 1px dashed #999; padding: 12px; min-height: 100px; box-sizing: border-box; font-size: 11px; }
        .postal { font-size: 12px; font-weight: bold; margin-bottom: 4px; }
        .address { margin-bottom: 4px; line-height: 1.4; }
        .name { font-size: 13px; font-weight: bold; text-align: right; margin-top: 10px; }
        .seq { font-size: 9px; color: #555; text-align: right; }
      </style></head><body>${content}</body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  return (
    <Modal
      title={
        <span style={{ color: "var(--color-primary)", fontWeight: 700 }}>
          {mode === "principal" ? "校長宛タックシール印刷 (B03)" : "個人宛タックシール印刷 (B04)"}
        </span>
      }
      open={open} onCancel={onClose} width={750}
      footer={
        <Space>
          <Button icon={<PrinterOutlined />} type="primary" onClick={doPrint}>{t("print")}</Button>
          <Button onClick={onClose}>{t("close")}</Button>
        </Space>
      }
    >
      <div style={{ marginBottom: 12, fontSize: 12 }}>
        対象件数: <strong>{filtered.length}</strong> 件 (連番表示: {serialNo ? "あり" : "なし"}, 印刷不可除外: {excludeInvalid ? "有効" : "無効"})
      </div>

      <div ref={printRef} style={{ maxHeight: 380, overflowY: "auto", border: "1px solid #e0e0e0", padding: 8 }}>
        <div className="grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
          {filtered.map((a, idx) => (
            <div key={a.id || idx} className="label" style={{ border: "1px dashed #999", padding: 10 }}>
              <div className="postal">〒 {a.postalCode || "___-____"}</div>
              <div className="address">{a.highSchoolPref} {a.city} {a.town} {a.streetNo}</div>
              <div style={{ fontWeight: "bold" }}>{a.highSchoolName}</div>
              <div className="name" style={{ fontSize: 13, textAlign: "right", marginTop: 8 }}>
                {mode === "principal" ? "校長 殿" : `${a.name || "教員"} 様`}
              </div>
              {serialNo && <div className="seq" style={{ fontSize: 9, textAlign: "right", color: "#666" }}>No. {idx + 1}</div>}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

// ── Main Alumni Component (R235) ──────────────────────────────────────────────

export default function Alumni() {
  const { t } = useLanguage();
  const [alumni, setAlumni] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  
  // Modals & Navigation States
  const [formOpen, setFormOpen] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [schoolMasterOpen, setSchoolMasterOpen] = useState(false);
  const [tackModal, setTackModal] = useState({ open: false, mode: "principal" });

  const [searchForm] = Form.useForm();

  const reload = () => {
    const list = mockDb.getAlumni();
    setAlumni(list);
    setSearchResults(null);
  };

  useEffect(() => { reload(); }, []);

  // R235 Prompt Search Handler (Sheet 02 & 03)
  const handleSearch = () => {
    const vals = searchForm.getFieldsValue();
    const list = mockDb.getAlumni().filter((a) => {
      // P06 発送分類
      const matchCat = !vals.categoryCd || a.categoryCd === vals.categoryCd;
      // P01 都道府県
      const matchPref = !vals.prefecture || a.highSchoolPref === vals.prefecture;
      // P02 卒業生氏名
      const matchName = !vals.name || (a.name || "").includes(vals.name);
      // P03 卒業学科名
      const matchDept = !vals.graduationDeptCd || (a.graduationDeptCd || "").includes(vals.graduationDeptCd);
      // P07 学校CD
      const matchHsCd = !vals.highSchoolCd || (a.highSchoolCd || "").includes(vals.highSchoolCd);
      // P08 学校名
      const matchHsName = !vals.highSchoolName || (a.highSchoolName || "").includes(vals.highSchoolName);
      // P09 職名
      const matchJob = !vals.jobTitleCd || a.jobTitleCd === vals.jobTitleCd;

      // P05 印刷不可除外 Filter Rule: 〒 IS NOT NULL AND 発送停止区分 = '発送'
      const matchExclude = !vals.excludeInvalid || (a.postalCode && a.stopStatus === "発送");

      // P10 卒業生在籍校のみ Toggle Rule
      const matchAlumniOnly = vals.alumniOnly === false || (a.name && a.name.trim() !== "");

      return matchCat && matchPref && matchName && matchDept && matchHsCd && matchHsName && matchJob && matchExclude && matchAlumniOnly;
    });
    setSearchResults(list);
    message.success(t("ss_searchCompleted", { count: list.length }));
  };

  const handleReset = () => {
    searchForm.resetFields();
    searchForm.setFieldsValue({
      categoryCd: "2",
      alumniOnly: true,
      serialNo: false,
      excludeInvalid: false,
    });
    setSearchResults(null);
  };

  const displayList = searchResults !== null ? searchResults : alumni;

  // Grid Columns (R235 Sheet 03: R1 to R10)
  const columns = [
    { title: "No.", key: "no", width: 50, render: (_, __, i) => i + 1 },
    { title: "県名 (ken)", dataIndex: "highSchoolPref", width: 90, sorter: (a, b) => (a.highSchoolPref || "").localeCompare(b.highSchoolPref || "") },
    {
      title: "学校CD (cd)", dataIndex: "highSchoolCd", width: 100,
      render: (cd, r) => (
        <Button type="link" size="small" onClick={() => setSchoolMasterOpen(true)} style={{ padding: 0 }}>
          {cd}
        </Button>
      )
    },
    { title: "学校名 (s_name)", dataIndex: "highSchoolName", width: 160, ellipsis: true },
    { title: "定時", dataIndex: "schedule", width: 70 },
    { title: "職名", dataIndex: "jobTitleCd", width: 90, render: (cd) => JOB_MAP[cd] || cd || "—" },
    {
      title: "氏名", dataIndex: "name", width: 120,
      render: (name, r) => (
        <Button type="link" size="small" onClick={() => { setEditRecord(r); setFormOpen(true); }} style={{ padding: 0, fontWeight: "bold" }}>
          {name || "—"}
        </Button>
      )
    },
    { title: "卒業年月", dataIndex: "graduationYm", width: 90 },
    { title: "卒業学科", dataIndex: "graduationDeptCd", width: 130 },
  ];

  return (
    <div style={{ padding: 16 }}>
      {/* Page Header */}
      <div style={{ background: "var(--color-primary)", color: "#fff", padding: "8px 14px", fontWeight: 700, fontSize: 14, marginBottom: 16, borderRadius: 2 }}>
        【卒業生教員管理】検索・一覧 (R235)
      </div>

      {/* ── Search Prompts Panel (R235 Sheet 02) ── */}
      <div style={{ border: "1px solid #d0d7e3", borderRadius: 4, padding: "12px 16px", marginBottom: 16, background: "#f8fafd" }}>
        <Form
          form={searchForm} size="small" layout="vertical"
          initialValues={{ categoryCd: "2", alumniOnly: true, serialNo: false, excludeInvalid: false }}
        >
          <Row gutter={[16, 8]}>
            <Col span={6}>
              <Form.Item name="categoryCd" label="発送分類 (P06) *" rules={[{ required: true }]}>
                <Select>
                  {CATEGORY_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="prefecture" label="都道府県 (P01)">
                <Select allowClear placeholder="すべて">
                  {PREFECTURES.map((p) => <Option key={p} value={p}>{p}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="highSchoolCd" label="学校コード (P07)">
                <Input placeholder="部分一致" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="highSchoolName" label="学校名 (P08)">
                <Input placeholder="部分一致" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 8]}>
            <Col span={6}>
              <Form.Item name="name" label="卒業生氏名 (P02)">
                <Input placeholder="部分一致" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="graduationDeptCd" label="卒業学科名 (P03)">
                <Input placeholder="部分一致" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="jobTitleCd" label="職名 (P09)">
                <Select allowClear placeholder="すべての職名">
                  {JOB_TITLE_OPTIONS.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6} style={{ display: "flex", alignItems: "center", paddingTop: 16 }}>
              <Space>
                <Form.Item name="alumniOnly" valuePropName="checked" style={{ marginBottom: 0 }}>
                  <Checkbox>卒業生在籍校のみ (P10)</Checkbox>
                </Form.Item>
              </Space>
            </Col>
          </Row>

          <Row gutter={[16, 8]} align="middle">
            <Col span={12}>
              <Space size="large">
                <Form.Item name="serialNo" valuePropName="checked" style={{ marginBottom: 0 }}>
                  <Checkbox>連番表示 (P04)</Checkbox>
                </Form.Item>
                <Form.Item name="excludeInvalid" valuePropName="checked" style={{ marginBottom: 0 }}>
                  <Checkbox>印刷不可除外 (P05)</Checkbox>
                </Form.Item>
              </Space>
            </Col>
            <Col span={12} style={{ textAlign: "right" }}>
              <Space>
                <Button icon={<ReloadOutlined />} onClick={handleReset}>{t("reset")}</Button>
                <Button icon={<SearchOutlined />} type="primary" onClick={handleSearch}>{t("search")}</Button>
              </Space>
            </Col>
          </Row>
        </Form>
      </div>

      {/* ── Action Toolbar (R235 Sheet 03: B01 to B06) ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: "#555" }}>
          検索結果: <strong>{displayList.length}</strong> 件
        </div>
        <Space wrap>
          <Button icon={<UserAddOutlined />} type="primary" size="small" onClick={() => { setEditRecord(null); setFormOpen(true); }}>
            卒業生教員追加 (B05)
          </Button>
          <Button icon={<BookOutlined />} size="small" onClick={() => setSchoolMasterOpen(true)}>
            学校マスタ追加 (B06)
          </Button>
          <Button icon={<PrinterOutlined />} size="small" onClick={() => confirmPrint({ t, detail: "名簿(PDF)を出力します。", onOk: () => window.print() })}>
            名簿印刷 (B01)
          </Button>
          <Button icon={<PrinterOutlined />} size="small" onClick={() => setTackModal({ open: true, mode: "principal" })}>
            校長宛タックシール (B03)
          </Button>
          <Button icon={<PrinterOutlined />} size="small" onClick={() => setTackModal({ open: true, mode: "individual" })}>
            個人宛タックシール (B04)
          </Button>
          <Button
  icon={<DownloadOutlined />}
  size="small"
  onClick={() => {
    confirmPrint({
      t,
      detail: `対象 ${displayList.length} 件をEXCEL出力します。よろしいですか？`,
      onOk: () => exportToExcel(displayList),
    });
  }}
>
  EXCEL出力 (B02)
</Button>
        </Space>
      </div>

      {/* ── Results Table Grid (R235 Sheet 03) ── */}
      <Table
        dataSource={displayList}
        columns={columns}
        rowKey="id"
        size="small"
        bordered
        pagination={{ pageSize: 12, size: "small" }}
        style={{ fontSize: 12 }}
        locale={{ emptyText: t("noResults") }}
      />

      {/* ── Sub-component Modals ── */}
      <AlumniFormModal
        open={formOpen}
        record={editRecord}
        onClose={() => setFormOpen(false)}
        onSaved={reload}
        allRecords={alumni}
      />

      <SchoolMasterModal
        open={schoolMasterOpen}
        onClose={() => setSchoolMasterOpen(false)}
        onSaved={reload}
      />

      <TackSealPrintModal
        open={tackModal.open}
        mode={tackModal.mode}
        serialNo={searchForm.getFieldValue("serialNo")}
        excludeInvalid={searchForm.getFieldValue("excludeInvalid")}
        onClose={() => setTackModal({ ...tackModal, open: false })}
        alumni={displayList}
      />
    </div>
  );
}
