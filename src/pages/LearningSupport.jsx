import React, { useState, useEffect, useCallback } from "react";
import {
  Form,
  Input,
  Select,
  DatePicker,
  Space,
  message,
  Button,
  Checkbox,
} from "antd";
import {
  SearchOutlined,
  ClearOutlined,
  ArrowLeftOutlined,
  UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { mockDb } from "../services/mockData";
import { useLanguage } from "../i18n";
import { confirmSave, confirmPrint } from "../utils/confirm";

const { Option } = Select;

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

// Helper to determine weekday character
function getWeekday(dateStr) {
  if (!dateStr) return "";
  const d = dayjs(dateStr.replace(/\//g, "-"));
  return d.isValid() ? WEEKDAYS[d.day()] : "";
}

// R24 field rules ("Handler / Responder (担当者), R24"): the real Cognos
// report hardcodes this exact 8-name list directly in the report
// definition (not sourced from the 32-row 008_TBL_対応者 responder master
// that R27 already uses) — this mock previously used fictional placeholder
// names (山田/田中/鈴木) instead of the real list. Corrected here.
// Note (R24 dropdownRules): migrating this to read from the real 32-row
// master table is a plausible low-risk improvement, but needs client
// confirmation before treating as in-scope — do not do it silently.
const HANDLER_OPTIONS = ["岩﨑", "沖", "大島", "佐藤", "廣瀬", "浅野", "田村", "山田"];

export default function LearningSupport() {
  const { t } = useLanguage();
  const [view, setView] = useState("list"); // list, card
  const [student, setStudent] = useState(null);
  const [records, setRecords] = useState([]);
  const [searchResults, setSearchResults] = useState([]);

  const [searchForm] = Form.useForm();
  const [consultationForm] = Form.useForm();

  useEffect(() => {
    mockDb.getLearningSupport();
  }, []);

  const loadStudentData = useCallback((sId) => {
    const s = mockDb.getStudentById(sId);
    if (s) {
      setStudent(s);
      const recs = mockDb.getLearningRecordsByStudent(sId);
      setRecords(recs);
      setView("card");
    } else {
      message.error(`Student ID "${sId}" not found.`);
    }
  }, []);

  const handleSearch = () => {
    const vals = searchForm.getFieldsValue();
    const students = mockDb.getStudents() || [];

    // Filter students based on input
    const filtered = students.filter((s) => {
      if (vals.studentId && !s.id.includes(vals.studentId.trim())) {
        return false;
      }
      if (
        vals.department &&
        vals.department !== "select" &&
        s.departmentCd !== vals.department
      ) {
        return false;
      }
      if (
        vals.grade &&
        vals.grade !== "select" &&
        String(s.grade) !== vals.grade
      ) {
        return false;
      }
      if (
        vals.furiganaSei &&
        s.lastNameKana &&
        !s.lastNameKana.includes(vals.furiganaSei.trim().toUpperCase())
      ) {
        return false;
      }
      if (
        vals.furiganaMei &&
        s.firstNameKana &&
        !s.firstNameKana.includes(vals.furiganaMei.trim().toUpperCase())
      ) {
        return false;
      }
      return true;
    });

    setSearchResults(filtered);

    if (filtered.length === 0) {
      message.warning("No student records found matching the search criteria.");
    } else if (filtered.length === 1) {
      loadStudentData(filtered[0].id);
    }
  };

  const handleClear = () => {
    searchForm.resetFields();
    setSearchResults([]);
    setStudent(null);
    setRecords([]);
    setView("list");
  };

  const handleRegister = () => {
    consultationForm.validateFields().then((values) => {
      const payload = {
        id: "LS" + String(Date.now()).slice(-6),
        studentId: student.id,
        receiptDate: values.receiptDate
          ? values.receiptDate.format("YYYY/MM/DD")
          : "",
        startHour: "09",
        startMin: "00",
        endHour: "09",
        endMin: "30",
        subject: "学習方法相談",
        item: "学習支援",
        handler: values.handler,
        saHandler: "",
        notes: values.notes,
        fileRequired: "No (不要)",
      };

      // R24 field rules ("Counseling note content (対応内容), R24"): the
      // source doc states this limit THREE contradictory ways — 2,400 chars
      // (UI field spec), 208 chars (CHK_対応内容入力 backend validation
      // formula), and 7,200 chars (actual PostgreSQL column width). No
      // single authoritative limit can be derived from the document as
      // written. 2,400 (the UI-facing spec) is enforced here as the most
      // conservative usable choice, pending client clarification on which
      // of the three is correct — do NOT assume this resolves the conflict.
      if (payload.notes && payload.notes.length > 2400) {
        message.error("ここに入力できる文字数は、2400文字までです。");
        return;
      }

      confirmSave({
        t,
        detail: `${student.lastName || ""}${student.firstName || ""} (${student.id}) の対応内容を登録します。( Register this counseling record for the student. )`,
        onOk: () => {
          mockDb.saveLearningSupport(payload);
          message.success("対応内容を登録しました。");
          consultationForm.resetFields();
          consultationForm.setFieldsValue({ receiptDate: dayjs() });
          loadStudentData(student.id);
        },
      });
    });
  };

  return (
    <div style={{ padding: 12, background: "transparent", minHeight: "600px" }}>
      {/* ── Injection of legacy-oriented CSS styles ── */}
      <style>{`
        .nit-container {
          font-family: Meiryo, "MS PGothic", "MS Gothic", sans-serif;
          font-size: 11px;
          color: var(--color-accent-dark);
        }
        .nit-header-title {
          background: var(--color-primary);
          color: #ffffff;
          padding: 6px 12px;
          font-size: 13px;
          font-weight: bold;
          margin-bottom: 12px;
        }
        .nit-search-title-bar {
          background: var(--color-hover);
          color: var(--color-accent-dark);
          padding: 4px 8px;
          font-size: 12px;
          font-weight: bold;
          border: 1px solid var(--color-border);
          margin-bottom: 8px;
        }
        .nit-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12px;
        }
        .nit-table th, .nit-table td {
          border: 1px solid var(--color-border);
          padding: 4px 6px;
          font-size: 11px;
          vertical-align: middle;
          height: 28px;
        }
        .nit-table th {
          background: var(--color-hover);
          font-weight: normal;
          color: var(--color-accent-dark);
          text-align: left;
        }
        .nit-table td {
          background: var(--color-bg-container);
          color: var(--color-accent-dark);
          text-align: left;
        }
        .nit-search-table {
          border-collapse: collapse;
          margin-right: 16px;
        }
        .nit-search-table td {
          border: 1px solid var(--color-border);
          padding: 4px 8px;
          height: 28px;
          font-size: 11px;
          vertical-align: middle;
          background: var(--color-bg-container);
          color: var(--color-accent-dark);
        }
        .nit-search-label {
          background: var(--color-hover) !important;
          width: 130px;
          color: var(--color-accent-dark) !important;
        }
        .nit-section-header {
          background: var(--color-hover);
          border: 1px solid var(--color-border);
          padding: 4px 8px;
          font-size: 11px;
          font-weight: bold;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
          color: var(--color-primary);
          height: 24px;
        }
        .nit-btn-action {
          display: block;
          width: 140px;
          height: 24px;
          font-size: 11px;
          text-align: center;
          line-height: 22px;
          cursor: pointer;
          margin-bottom: 6px;
          font-weight: bold;
          transition: all 0.15s ease;
        }
        .nit-btn-navy {
          background: var(--color-primary);
          color: #ffffff;
          border: 1px solid var(--color-primary);
        }
        .nit-btn-navy:hover {
          opacity: 0.85;
        }
        .nit-btn-white {
          background: var(--color-bg-container);
          color: #0a3d82;
          border: 1px solid #a0a0a0;
        }
        .nit-btn-white:hover {
          background: #f0f2f5;
          color: #0a3d82;
        }
        /* Custom overrides to make Ant components compact inside cells */
        .nit-table .ant-form-item, 
        .nit-search-table .ant-form-item {
          margin-bottom: 0 !important;
        }
        .nit-table .ant-input, 
        .nit-table .ant-select-selector, 
        .nit-table .ant-picker,
        .nit-search-table .ant-input,
        .nit-search-table .ant-select-selector {
          border-radius: 0 !important;
          font-size: 11px !important;
          border: 1px solid #a0a0a0 !important;
          height: 22px !important;
          padding: 0 6px !important;
          box-shadow: none !important;
        }
        .nit-table .ant-select-selection-item, 
        .nit-table .ant-select-selection-placeholder,
        .nit-search-table .ant-select-selection-item,
        .nit-search-table .ant-select-selection-placeholder {
          line-height: 20px !important;
        }
        .nit-table .ant-picker-input > input {
          font-size: 11px !important;
        }
        .nit-search-btn {
          background: #0c4085;
          color: #ffffff;
          border: 1px solid var(--color-primary);
          font-size: 12px;
          font-weight: bold;
          width: 90px;
          height: 32px;
          text-align: center;
          line-height: 30px;
          cursor: pointer;
          transition: background 0.2s;
        }
        .nit-search-btn:hover {
          background: #1150a2;
        }
      `}</style>

      <div className="nit-container">
        {/* ── Page Header ── */}
        <div className="nit-header-title">
          学修支援対応票 ( Learning Support Response Sheet )
        </div>

        {/* ── SEARCH SCREEN (R24/R27 Search Grid) ── */}
        {view === "list" && (
          <div>
            <div className="nit-search-title-bar">
              【学修支援センター】学修支援対応票検索 ( Learning Support Response
              Sheet Search )
            </div>

            <Form
              form={searchForm}
              initialValues={{ department: "select", grade: "select" }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "var(--color-bg-container)",
                  padding: "12px 8px",
                  border: "1px solid var(--color-border)",
                  marginBottom: "16px",
                }}
              >
                {/* Left Table */}
                <table className="nit-search-table" style={{ width: "350px" }}>
                  <tbody>
                    <tr>
                      <td className="nit-search-label">
                        学籍番号 ( Student ID )
                      </td>
                      <td>
                        <Form.Item name="studentId">
                          <Input style={{ width: "180px" }} />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="nit-search-label">学科 ( Department )</td>
                      <td>
                        <Form.Item name="department">
                          <Select style={{ width: "180px" }}>
                            <Option value="select">選択</Option>
                            <Option value="M">機械工学科</Option>
                            <Option value="E">電気電子工学科</Option>
                            <Option value="J">情報工学科</Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="nit-search-label">学年 ( Grade )</td>
                      <td>
                        <Form.Item name="grade">
                          <Select style={{ width: "180px" }}>
                            <Option value="select">選択</Option>
                            <Option value="1">1年</Option>
                            <Option value="2">2年</Option>
                            <Option value="3">3年</Option>
                            <Option value="4">4年</Option>
                          </Select>
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="nit-search-label">
                        在籍者以外 ( Non-Enrolled )
                      </td>
                      <td>
                        <Form.Item name="nonEnrolled" valuePropName="checked">
                          <Checkbox />
                        </Form.Item>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Right Table */}
                <table className="nit-search-table" style={{ width: "380px" }}>
                  <tbody>
                    <tr>
                      <td className="nit-search-label" rowSpan={2}>
                        氏名フリガナ（半角カタカナ） ( Furigana )
                      </td>
                      <td style={{ width: "70px", background: "#eaeaea" }}>
                        姓 ( Last Name )
                      </td>
                      <td>
                        <Form.Item name="furiganaSei">
                          <Input style={{ width: "140px" }} />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ width: "70px", background: "#eaeaea" }}>
                        名 ( First Name )
                      </td>
                      <td>
                        <Form.Item name="furiganaMei">
                          <Input style={{ width: "140px" }} />
                        </Form.Item>
                      </td>
                    </tr>
                    <tr>
                      <td className="nit-search-label">
                        対応履歴 ( Response History )
                      </td>
                      <td colSpan={2}>
                        <Form.Item name="hasHistory" valuePropName="checked">
                          <Checkbox />
                        </Form.Item>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Centered Search Button */}
                <div className="nit-search-btn" onClick={handleSearch}>
                  検索 ( Search )
                </div>
              </div>
            </Form>

            {/* Multiple Search Results */}
            {searchResults.length > 1 && (
              <div>
                <div className="nit-section-header">
                  <span>
                    検索結果一覧 ( Search Results ) - {searchResults.length} 件
                  </span>
                </div>
                <table className="nit-table">
                  <thead>
                    <tr style={{ background: "#eaeaea" }}>
                      <th style={{ width: "15%" }}>学籍番号 ( Student ID )</th>
                      <th style={{ width: "25%" }}>氏名 ( Name )</th>
                      <th style={{ width: "25%" }}>フリガナ ( Furigana )</th>
                      <th style={{ width: "20%" }}>学科 ( Department )</th>
                      <th style={{ width: "15%" }}>操作 ( Select )</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.map((s) => (
                      <tr key={s.id}>
                        <td>{s.id}</td>
                        <td>
                          {s.lastName} {s.firstName}
                        </td>
                        <td>
                          {s.lastNameKana} {s.firstNameKana}
                        </td>
                        <td>
                          {s.departmentCd === "M"
                            ? "機械工学科"
                            : s.departmentCd === "E"
                              ? "電気電子工学科"
                              : "情報工学科"}
                        </td>
                        <td>
                          <Button
                            size="small"
                            type="primary"
                            onClick={() => loadStudentData(s.id)}
                            style={{
                              borderRadius: 0,
                              background: "#0c4085",
                              borderColor: "#0c4085",
                            }}
                          >
                            選択 ( Select )
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── MAIN DETAIL VIEW ── */}
        {view === "card" && student && (
          <div>
            {/* Quick Search and Navigation */}
            <div
              style={{
                marginBottom: 12,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "bold",
                    marginRight: "8px",
                  }}
                >
                  学修支援対応票検索へ戻る：
                </span>
                <Button
                  size="small"
                  onClick={handleClear}
                  icon={<ArrowLeftOutlined />}
                  style={{ borderRadius: 0 }}
                >
                  戻る ( 検索画面 )
                </Button>
              </div>
            </div>

            {/* MAIN PROFILE TABLE BLOCK */}
            <table className="nit-table">
              <tbody>
                <tr>
                  <th style={{ width: "12%" }}>学籍番号 ( Student ID )</th>
                  <td style={{ width: "18%" }}>{student.id}</td>
                  <th style={{ width: "12%" }}>国籍名 ( Nationality )</th>
                  <td style={{ width: "18%" }}>日本</td>
                  {/* Photo Frame */}
                  <td
                    rowSpan={14}
                    style={{
                      border: "1px solid var(--color-border)",
                      width: "120px",
                      textAlign: "center",
                      background: "var(--color-bg-container)",
                      verticalAlign: "middle",
                      padding: "8px",
                    }}
                  >
                    <div
                      style={{
                        width: 100,
                        height: 120,
                        border: "1px solid #d9d9d9",
                        margin: "0 auto",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#f5f5f5",
                      }}
                    >
                      <UserOutlined
                        style={{ fontSize: 40, color: "#bfbfbf" }}
                      />
                    </div>
                  </td>
                  {/* Action Buttons Column */}
                  <td
                    rowSpan={14}
                    style={{
                      border: "1px solid var(--color-border)",
                      width: "160px",
                      verticalAlign: "top",
                      padding: "8px",
                      background: "var(--color-bg-container)",
                    }}
                  >
                    <div
                      className="nit-btn-action nit-btn-navy"
                      onClick={() =>
                        message.success("データが最新に更新されました。")
                      }
                    >
                      データ更新 ( Update Data )
                    </div>
                    <div
                      className="nit-btn-action nit-btn-white"
                      onClick={() =>
                        confirmPrint({
                          t,
                          detail: "このページを印刷します。( Print the current page. )",
                          onOk: () => window.print(),
                        })
                      }
                    >
                      このページを印刷 ( Print Page )
                    </div>
                    <div
                      className="nit-btn-action nit-btn-navy"
                      onClick={() =>
                        confirmPrint({
                          t,
                          detail: `${student.lastName || ""}${student.firstName || ""} (${student.id}) の学籍履歴を印刷します。( Print enrollment history for this student. )`,
                          onOk: () =>
                            message.success("学籍履歴の印刷ジョブを送信しました。"),
                        })
                      }
                    >
                      学籍履歴印刷 ( Print History )
                    </div>
                    <div
                      className="nit-btn-action nit-btn-navy"
                      onClick={() =>
                        confirmPrint({
                          t,
                          detail: "育英会振込用紙を印刷します。( Print the Ikueikai transfer slip. )",
                          onOk: () =>
                            message.success("育英会振込用紙の印刷を実行します。"),
                        })
                      }
                    >
                      育英会振込用紙 ( Ikueikai Slip )
                    </div>
                  </td>
                </tr>
                <tr>
                  <th>氏名 ( Name )</th>
                  <td>
                    {student.lastName} {student.firstName}
                  </td>
                  <th>学生分類 ( Student Class )</th>
                  <td>１ 学部生</td>
                </tr>
                <tr>
                  <th>氏名・カナ ( Name Kana )</th>
                  <td>
                    {student.lastNameKana} {student.firstNameKana}
                  </td>
                  <th>学科 ( Department )</th>
                  <td>
                    {student.departmentCd === "M"
                      ? "機械工学科"
                      : student.departmentCd === "E"
                        ? "電気電子工学科"
                        : "情報工学科"}
                  </td>
                </tr>
                <tr>
                  <th>生年月日 ( Birth Date )</th>
                  <td>
                    {student.birthDate
                      ? student.birthDate.replace(/-/g, "/")
                      : "1998/09/24"}
                  </td>
                  <th>学年 ( Grade )</th>
                  <td>{student.grade}年</td>
                </tr>
                <tr>
                  <th>入学年月日 ( Admission Date )</th>
                  <td>2025/04/01</td>
                  <th>性別 ( Gender )</th>
                  <td>{student.genderCd === "1" ? "男" : "女"}</td>
                </tr>
                <tr>
                  <th>入学区分 ( Admission Type )</th>
                  <td>学校推薦</td>
                  <th>学籍区分 ( Enrollment Status )</th>
                  <td>復学</td>
                </tr>
                <tr>
                  <th>受験番号 ( Exam Number )</th>
                  <td>521001</td>
                  <th>生死区分 ( Status of Life )</th>
                  <td>生存</td>
                </tr>
                <tr>
                  <th>学生証有効期限 ( Student Card Expiry )</th>
                  <td>2029/03/31</td>
                  <th>続柄 ( Relation )</th>
                  <td>子</td>
                </tr>
                <tr>
                  <th>ICCardID ( IC Card ID )</th>
                  <td>55515E6D</td>
                  <th>血液型 ( Blood Type )</th>
                  <td>A</td>
                </tr>
                <tr>
                  <th>学生証発行日 ( Student Card Issue Date )</th>
                  <td>2025/03/29</td>
                  <th>RH ( RH )</th>
                  <td>+</td>
                </tr>
                <tr>
                  <th>卒研着手日 ( Graduation Thesis Start Date )</th>
                  <td>—</td>
                  <th>
                    命にかかわる特記事項 ( Life-threatening Medical Conditions )
                  </th>
                  <td>—</td>
                </tr>
                <tr>
                  <th>趣味特技 ( Hobbies / Skills )</th>
                  <td>読書 卓球 計算</td>
                  <th>研究室名 ( Laboratory )</th>
                  <td>—</td>
                </tr>
                <tr>
                  <th>ロッカーNo. ( Locker No. )</th>
                  <td>{student.lockerNo || "—"}</td>
                  <th>
                    フレッシュマンゼミ担当教員 ( Freshman Seminar Adviser )
                  </th>
                  <td>丹澤 祥晃</td>
                </tr>
                <tr>
                  <th>在留資格（種類） ( Residence Status )</th>
                  <td>—</td>
                  <th>在留期間満了日 ( Period of Stay Expiration )</th>
                  <td>—</td>
                </tr>
              </tbody>
            </table>

            {/* 学生現住所 SECTION */}
            <div className="nit-section-header">
              <span>学生現住所 ( Student Present Address )</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: "normal",
                  color: "#666",
                }}
              >
                更新：2025/04/11 bt_52_01
              </span>
            </div>
            <table className="nit-table">
              <tbody>
                <tr>
                  <th style={{ width: "12%" }}>郵便番号 ( Postal Code )</th>
                  <td style={{ width: "20%" }}>
                    {student.address?.postalCode
                      ? student.address.postalCode.replace(
                          /(...)(....)/,
                          "$1-$2",
                        )
                      : "343-0027"}
                  </td>
                  <th style={{ width: "12%" }}>住所 ( Address )</th>
                  <td>
                    {student.address?.prefecture}
                    {student.address?.city}
                    {student.address?.street}
                  </td>
                </tr>
                <tr>
                  <th>住所区分 ( Address Type )</th>
                  <td>保証人と同居</td>
                  <th></th>
                  <td></td>
                </tr>
                <tr>
                  <th>電話番号 ( Telephone )</th>
                  <td>{student.address?.phone || "080-2158-6962"}</td>
                  <th>電話番号2 ( Telephone 2 )</th>
                  <td>048-975-4272</td>
                </tr>
              </tbody>
            </table>

            {/* 正保証人 SECTION */}
            <div className="nit-section-header">
              <span>正保証人 ( Primary Guarantor )</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: "normal",
                  color: "#666",
                }}
              >
                更新：2025/04/01 bt_51_01
              </span>
            </div>
            <table className="nit-table">
              <tbody>
                <tr>
                  <th style={{ width: "12%" }}>氏名 ( Name )</th>
                  <td style={{ width: "38%" }}>
                    <div style={{ fontSize: "9px", color: "#666" }}>
                      シバザキ タカコ
                    </div>
                    <div>柴崎 孝子</div>
                  </td>
                  <th style={{ width: "12%" }}>続柄 ( Relation )</th>
                  <td style={{ width: "13%" }}>母</td>
                  <th style={{ width: "12%" }}>性別 ( Gender )</th>
                  <td style={{ width: "13%" }}>女</td>
                </tr>
                <tr>
                  <th>郵便番号 ( Postal Code )</th>
                  <td>
                    {student.guarantor?.postalCode
                      ? student.guarantor.postalCode.replace(
                          /(...)(....)/,
                          "$1-$2",
                        )
                      : "343-0027"}
                  </td>
                  <th>生年月日 ( Birth Date )</th>
                  <td>1968/10/16</td>
                  <th>電話番号 ( Telephone )</th>
                  <td>048-975-4272</td>
                </tr>
                <tr>
                  <th>住所 ( Address )</th>
                  <td colSpan={3}>
                    {student.guarantor?.prefecture || "埼玉県"}
                    {student.guarantor?.city || "越谷市"}
                    {student.guarantor?.street || "大房 1006-3"}
                  </td>
                  <th>携帯電話 ( Mobile Phone )</th>
                  <td>090-5996-1837</td>
                </tr>
                <tr>
                  <th>職業 ( Occupation )</th>
                  <td>パート</td>
                  <th>勤務 ( Employment )</th>
                  <td>勤務</td>
                  <th>勤務先 ( Employer )</th>
                  <td>かっぱ寿司大里店</td>
                </tr>
              </tbody>
            </table>

            {/* 家族構成 SECTION */}
            <div className="nit-section-header">
              <span>家族構成 ( Family Structure )</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: "normal",
                  color: "#666",
                }}
              >
                更新：2025/04/11 bt_52_04_2
              </span>
            </div>
            <table className="nit-table">
              <thead>
                <tr style={{ background: "#eaeaea" }}>
                  <th style={{ textAlign: "center" }}>氏名 ( Name )</th>
                  <th style={{ textAlign: "center" }}>続柄 ( Relation )</th>
                  <th style={{ textAlign: "center" }}>
                    職業または学校 ( Occupation / School )
                  </th>
                  <th style={{ textAlign: "center", width: "10%" }}>
                    年齢 ( Age )
                  </th>
                  <th style={{ textAlign: "center" }}>備考 ( Remarks )</th>
                </tr>
              </thead>
              <tbody>
                {student.family &&
                  student.family.map((f) => (
                    <tr key={f.name}>
                      <td>{f.name}</td>
                      <td>{f.relation}</td>
                      <td>{f.job}</td>
                      <td style={{ textAlign: "center" }}>{f.age}</td>
                      <td>—</td>
                    </tr>
                  ))}
              </tbody>
            </table>

            {/* 緊急連絡先 SECTION */}
            <div className="nit-section-header">
              <span>緊急連絡先 ( Emergency Contact )</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: "normal",
                  color: "#666",
                }}
              >
                更新：2025/04/07 bt_51_03
              </span>
            </div>
            <table className="nit-table">
              <tbody>
                <tr>
                  <th style={{ width: "12%" }}>氏名 ( Name )</th>
                  <td style={{ width: "38%" }}>
                    <div style={{ fontSize: "9px", color: "#666" }}>
                      シバザキ サキコ
                    </div>
                    <div>柴崎 紗喜子</div>
                  </td>
                  <th style={{ width: "15%" }}>
                    保証人との関係 ( Guarantor Relation )
                  </th>
                  <td style={{ width: "15%" }}>—</td>
                  <th style={{ width: "10%" }}>電話番号 ( Telephone )</th>
                  <td style={{ width: "10%" }}>048-592-4631</td>
                </tr>
                <tr>
                  <th></th>
                  <td></td>
                  <th>学生との関係 ( Student Relation )</th>
                  <td>祖母</td>
                  <th>携帯電話 ( Mobile Phone )</th>
                  <td>090-8015-3881</td>
                </tr>
              </tbody>
            </table>

            {/* 高校時の活動 SECTION */}
            <div className="nit-section-header">
              <span>高校時の活動 ( High School Activities )</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: "normal",
                  color: "#666",
                }}
              >
                更新：2025/04/11 bt_52_05_2
              </span>
            </div>
            <table className="nit-table">
              <tbody>
                <tr>
                  <th style={{ width: "12%" }}>高校 ( High School )</th>
                  <td style={{ width: "38%" }}>
                    {student.highSchool?.name || "埼玉県 公立 越ヶ谷"}
                  </td>
                  <th style={{ width: "12%" }}>担任1年 ( 1st Year Teacher )</th>
                  <td style={{ width: "13%" }}>吉木</td>
                  <th style={{ width: "12%" }}>担任2年 ( 2nd Year Teacher )</th>
                  <td style={{ width: "13%" }}>吉木</td>
                </tr>
                <tr>
                  <th>卒業区分 ( Graduation Type )</th>
                  <td>定時 2025/03卒業</td>
                  <th>担任3年 ( 3rd Year Teacher )</th>
                  <td>久保田</td>
                  <th>親しい先生 ( Favorite Teacher )</th>
                  <td>久保田</td>
                </tr>
              </tbody>
            </table>

            {/*
             * ============================================================
             * KNOWN SCOPE GAP — R27 (受付票 / Learning Support Reception
             * Slip) is NOT implemented anywhere on this screen.
             *
             * This screen (and the counseling-note register block below it)
             * implements only R24-style free-text counseling notes (date +
             * handler + note, insert-only). R24 and R27 are two structurally
             * separate Cognos reports/tables that never cross-reference each
             * other (t_008_student_counselhist vs.
             * t_008_learning_support_reception) — R27 is a fully distinct,
             * structured reception-slip flow with:
             *   - 用件 (Task) / 項目 (Item) cascading dropdowns sourced from
             *     a shared composite-key master table (008_TBL_用件項目)
             *   - start time / end time range tracking (with a documented
             *     but broken end-after-start validation formula — the
             *     source's CHK_終了時間 check is a copy-paste artifact that
             *     actually validates an unrelated "symptom" parameter)
             *   - SA-responder free text (enterable only when Responder=SA)
             *   - a file-required flag
             *   - full create/edit/DELETE (R24 is insert-only, no delete)
             *
             * Building R27 correctly is net-new development, not a
             * refinement of this screen — scoped OUT of this pass
             * intentionally because of the size of the lift. Do not treat
             * the absence of 受付票/用件/項目CD/SA対応者/ファイル作成要否
             * fields below as an oversight.
             * See: src/businessRules/learningSupport.js screenBehavior[2]
             * and openQuestions (R24 vs R27 relationship still unconfirmed
             * with the client).
             * ============================================================
             */}

            {/* ADD CONSULTATION HISTORY REGISTER BLOCK */}
            <div className="nit-section-header">
              <span>対応歴登録 ( Register Counseling Record )</span>
              <span style={{ float: "right" }}>
                <Button
                  size="small"
                  type="primary"
                  onClick={handleRegister}
                  style={{
                    background: "#0c4085",
                    borderColor: "var(--color-primary)",
                    height: 22,
                    fontSize: 11,
                    borderRadius: 0,
                  }}
                >
                  登録 ( Register )
                </Button>
              </span>
            </div>
            <Form
              form={consultationForm}
              layout="vertical"
              initialValues={{ receiptDate: dayjs(), handler: "山田" }}
            >
              <table className="nit-table">
                <thead>
                  <tr style={{ background: "#eaeaea" }}>
                    <th style={{ textAlign: "center", width: "20%" }}>
                      日付 ( Date )
                    </th>
                    <th style={{ textAlign: "center", width: "20%" }}>
                      担当者 ( Handler )
                    </th>
                    <th style={{ textAlign: "center" }}>
                      対応内容 ( Response Details )
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ textAlign: "center" }}>
                      <Form.Item name="receiptDate" style={{ marginBottom: 0 }}>
                        <DatePicker
                          format="YYYY/MM/DD"
                          style={{ width: "100%" }}
                        />
                      </Form.Item>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      {/* R24 field rules ("Handler / Responder (担当者), R24"):
                          labeled "optional" in the UI-field spec table, but
                          the backend CHK_担当者入力 validation formula flags
                          an empty value as an error — i.e. it is functionally
                          mandatory for saving a note. Enforced here as
                          required so a note can't be saved without a handler. */}
                      <Form.Item
                        name="handler"
                        style={{ marginBottom: 0 }}
                        rules={[{ required: true, message: "担当者を選択してください。" }]}
                      >
                        <Select style={{ width: "100%" }}>
                          {HANDLER_OPTIONS.map((opt) => (
                            <Option key={opt} value={opt}>
                              {opt}
                            </Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </td>
                    <td>
                      <Form.Item name="notes" style={{ marginBottom: 0 }}>
                        <Input.TextArea
                          rows={2}
                          placeholder="対応内容（最大2400文字）を入力"
                          style={{
                            width: "100%",
                            fontSize: 11,
                            borderRadius: 0,
                          }}
                        />
                      </Form.Item>
                    </td>
                  </tr>
                </tbody>
              </table>
            </Form>

            {/* CONSULTATION HISTORY LIST SECTION */}
            <div className="nit-section-header">
              <span>対応歴一覧 ( Counseling History List )</span>
            </div>
            <table className="nit-table">
              <thead>
                <tr style={{ background: "#eaeaea" }}>
                  <th style={{ textAlign: "center", width: "15%" }}>
                    対応日付 ( Response Date )
                  </th>
                  <th style={{ textAlign: "center", width: "10%" }}>
                    曜日 ( Day )
                  </th>
                  <th style={{ textAlign: "center", width: "15%" }}>
                    担当者 ( Handler )
                  </th>
                  <th style={{ textAlign: "left" }}>
                    対応内容 ( Response Details )
                  </th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ textAlign: "center", color: "#666" }}
                    >
                      対応履歴はありません。
                    </td>
                  </tr>
                ) : (
                  records.map((r) => (
                    <tr key={r.id}>
                      <td
                        style={{
                          textAlign: "center",
                          color: "#003580",
                          textDecoration: "underline",
                          cursor: "pointer",
                        }}
                      >
                        {r.receiptDate}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        {getWeekday(r.receiptDate)}
                      </td>
                      <td style={{ textAlign: "center" }}>{r.handler}</td>
                      <td style={{ whiteSpace: "pre-wrap" }}>{r.notes}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
