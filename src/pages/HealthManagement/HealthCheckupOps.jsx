import React, { useState, useEffect } from "react";
import {
  Tabs,
  Form,
  InputNumber,
  Button,
  Table,
  DatePicker,
  Upload,
  message,
  Typography,
  Row,
  Col,
  Space,
  Select,
  Card,
  Modal,
  Tag,
  Progress,
} from "antd";
import {
  InboxOutlined,
  PrinterOutlined,
  SearchOutlined,
  SaveOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { mockDb } from "../../services/mockData";
import { useLanguage } from "../../i18n";
import PageHeader from "../StudentInfo/components/PageHeader";
import dayjs from "dayjs";

const { Text, Paragraph } = Typography;
const { Dragger } = Upload;

/*
 * ================================================================
 * OPEN SCOPE CONFLICT — needs client resolution before this screen's
 * functionality is treated as confirmed in-scope.
 *
 * Module 3 screenBehavior: all four tabs on this screen (CSV bulk import,
 * same-day examinee list, recheck extraction, judgment-criteria editor) map
 * directly to rows in NITAS_Screen_List.xlsx that are explicitly marked
 * "Not included in the migration" (OOS). This is a confirmed conflict
 * between what's built here and the documented migration scope — NOT an
 * inference. Do not remove this functionality on the strength of this
 * comment alone (it may still be wanted by the client); the conflict just
 * needs to be resolved (expand documented scope to match, or descope the
 * build to match) before relying on either the code or the scope doc.
 *
 * Separately, and even if the scope conflict above resolves in favor of
 * keeping this screen: tab 04 ("Judgment Criteria Modification" below)
 * implements a drastically simplified GLOBAL threshold model (one BMI
 * range, one BP threshold pair, one vision minimum, applied to every
 * student). The real system's judgment table is a 141-column,
 * PER-FISCAL-YEAR, GENDER-DIFFERENTIATED table — thresholds differ by year
 * and by student gender, not a single global constant. This mock's model is
 * a simplification of that, not an alternate-but-equivalent implementation.
 * Documenting this here rather than attempting the full per-year/
 * per-gender table, which is a much larger lift than this pass covers.
 *
 * See src/businessRules/healthManagement.js -> 'checkup-ops' screen
 * (screenBehavior + openQuestions) for full sourcing.
 * ================================================================
 */
export default function HealthCheckupOps() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("import");

  // --- 1. State for Judgment Criteria ---
  // Simplified global-threshold model — see file-top scope-conflict comment
  // block. Real system: 141-column, per-fiscal-year, gender-differentiated
  // judgment table, not one global constant per metric.
  const [criteria, setCriteria] = useState(() => {
    const saved = localStorage.getItem("nitas_health_criteria");
    return saved
      ? JSON.parse(saved)
      : {
          bmiMin: 18.5,
          bmiMax: 25.0,
          bpSystolicMax: 130,
          bpDiastolicMax: 85,
          visionMin: 1.0,
        };
  });

  const handleSaveCriteria = (values) => {
    localStorage.setItem("nitas_health_criteria", JSON.stringify(values));
    setCriteria(values);
    message.success("Judgment criteria updated successfully. (判定基準を更新しました。)");
  };

  // --- 2. State for CSV Bulk Import ---
  const [importLog, setImportLog] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleCsvUpload = (file) => {
    setUploading(true);
    setUploadProgress(10);
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setUploading(false);
          setImportLog([
            {
              key: "1",
              row: 2,
              studentId: "20261001",
              status: "Success (成功)",
              details: "Height: 172.5cm, Weight: 68.2kg, BMI: 22.9. Imported successfully.",
            },
            {
              key: "2",
              row: 3,
              studentId: "20261002",
              status: "Success (成功)",
              details: "Height: 160.0cm, Weight: 52.1kg, BMI: 20.4. Imported successfully.",
            },
            {
              key: "3",
              row: 4,
              studentId: "20261003",
              status: "Warning (警告)",
              details: "Height: 182.0cm, Weight: 98.5kg. BMI: 29.7 (Obese/要再検). Added to re-examination queue.",
            },
            {
              key: "4",
              row: 5,
              studentId: "99999999",
              status: "Error (エラー)",
              details: "Student ID does not exist in GAKUEN database (CARATDATA.M_STUDENT).",
            },
          ]);
          message.success("CSV check-up file parsed successfully. (CSVファイルを取り込みました。)");
          return 100;
        }
        return prev + 30;
      });
    }, 300);
    return false; // Prevent automatic upload
  };

  // --- 3. State for Same-Day Examinees ---
  const [checkupDate, setCheckupDate] = useState(dayjs("2026-08-06"));
  const [sameDayExaminees, setSameDayExaminees] = useState([]);

  useEffect(() => {
    // Generate mock same day list based on the date
    const dateStr = checkupDate ? checkupDate.format("YYYY-MM-DD") : "2026-08-06";
    const students = mockDb.getStudents();
    const list = students.map((s, idx) => {
      const isUrgent = idx % 3 === 0;
      return {
        key: s.id,
        id: s.id,
        name: `${s.lastName} ${s.firstName}`,
        kana: `${s.lastNameKana} ${s.firstNameKana}`,
        department: s.departmentCd === "M" ? "Mechanical (機械)" : s.departmentCd === "E" ? "Electrical (電気)" : "Information (情報)",
        checkupTime: `${dateStr} 09:${String(15 + idx * 5).padStart(2, "0")}`,
        status: isUrgent ? "Recheck Needed (要再検)" : "Normal (正常)",
      };
    });
    setSameDayExaminees(list);
  }, [checkupDate]);

  // --- 4. State for Re-Examination Extraction ---
  const [recheckCategory, setRecheckCategory] = useState("all");
  const [recheckList, setRecheckList] = useState([]);

  useEffect(() => {
    const students = mockDb.getStudents();
    const records = mockDb.getHealthRecords ? mockDb.getHealthRecords() : [];
    
    // Filter students whose simulated parameters violate the judgment criteria thresholds
    const list = students
      .map((s) => {
        // Find health record or generate mock parameters
        let bmiVal = 22.0;
        let sysBp = 120;
        let diaBp = 80;
        let rVision = 1.2;
        let lVision = 1.2;

        if (s.id === "20261001") { bmiVal = 28.5; sysBp = 138; diaBp = 88; }
        if (s.id === "20261002") { bmiVal = 17.2; rVision = 0.5; lVision = 0.6; }
        if (s.id === "20261003") { sysBp = 142; diaBp = 92; }

        const bmiFailed = bmiVal < criteria.bmiMin || bmiVal > criteria.bmiMax;
        const bpFailed = sysBp > criteria.bpSystolicMax || diaBp > criteria.bpDiastolicMax;
        const visionFailed = rVision < criteria.visionMin || lVision < criteria.visionMin;

        let recheckReasons = [];
        if (bmiFailed) recheckReasons.push(`BMI: ${bmiVal.toFixed(1)}`);
        if (bpFailed) recheckReasons.push(`BP: ${sysBp}/${diaBp}`);
        if (visionFailed) recheckReasons.push(`Vision (視力): R${rVision}/L${lVision}`);

        return {
          key: s.id,
          id: s.id,
          name: `${s.lastName} ${s.firstName}`,
          department: s.departmentCd === "M" ? "Mechanical (機械)" : s.departmentCd === "E" ? "Electrical (電気)" : "Information (情報)",
          grade: `${s.grade} Year`,
          bmi: bmiVal,
          bp: `${sysBp}/${diaBp}`,
          vision: `R${rVision}/L${lVision}`,
          recheckReasons,
        };
      })
      .filter((item) => {
        if (item.recheckReasons.length === 0) return false;
        if (recheckCategory === "all") return true;
        if (recheckCategory === "bmi") return item.recheckReasons.some(r => r.includes("BMI"));
        if (recheckCategory === "bp") return item.recheckReasons.some(r => r.includes("BP"));
        if (recheckCategory === "vision") return item.recheckReasons.some(r => r.includes("Vision"));
        return true;
      });

    setRecheckList(list);
  }, [criteria, recheckCategory]);

  // --- 5. State for Bulk Printing & PDF Overlay ---
  const [selectedExaminees, setSelectedExaminees] = useState([]);
  const [printModalVisible, setPrintModalVisible] = useState(false);
  const [printDocType, setPrintDocType] = useState("");

  const triggerBulkPrint = (docType) => {
    if (selectedExaminees.length === 0) {
      message.warning("Please select at least one student record to print. (印刷するレコードを選択してください。)");
      return;
    }
    setPrintDocType(docType);
    setPrintModalVisible(true);
  };

  return (
    <div>
      <PageHeader
        title="Health Check-up Operations (健康診断業務)"
        subtitle="Manage same-day examinees, perform bulk csv imports, extract re-examination lists, print notifications, and adjust diagnostic thresholds."
      />

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        style={{ marginTop: 16 }}
        items={[
          {
            key: "import",
            label: "01 – Day of Checkup & CSV Bulk Import (当日受診・CSV一括取込)",
            children: (
              <Row gutter={24}>
                <Col span={10}>
                  <Card title="CSV Bulk Importer (健診データCSV一括取込)" size="small">
                    <Paragraph type="secondary" style={{ fontSize: 13 }}>
                      Drag and drop the official health checkup CSV file to import diagnostic logs directly into the PostgreSQL CARAT database.
                    </Paragraph>
                    <Dragger
                      name="file"
                      multiple={false}
                      beforeUpload={handleCsvUpload}
                      showUploadList={false}
                      disabled={uploading}
                    >
                      <p className="ant-upload-drag-icon">
                        <InboxOutlined style={{ color: "var(--color-primary)" }} />
                      </p>
                      <p className="ant-upload-text">Click or drag file to this area to upload</p>
                      <p className="ant-upload-hint">Supports CSV format check-up logs matchingCaratData table specs</p>
                    </Dragger>
                    {uploading && (
                      <div style={{ marginTop: 16 }}>
                        <Text type="secondary">Parsing CSV columns...</Text>
                        <Progress percent={uploadProgress} strokeColor="var(--color-primary)" size="small" />
                      </div>
                    )}
                  </Card>
                </Col>

                <Col span={14}>
                  <Card title="CSV Process Logs (処理ログ)" size="small">
                    <Table
                      dataSource={importLog}
                      pagination={false}
                      size="small"
                      columns={[
                        { title: "Row (行)", dataIndex: "row", width: 80 },
                        { title: "Student ID (学籍番号)", dataIndex: "studentId", width: 120 },
                        {
                          title: "Status (ステータス)",
                          dataIndex: "status",
                          width: 140,
                          render: (status) => {
                            let color = "green";
                            if (status.includes("Error")) color = "red";
                            if (status.includes("Warning")) color = "orange";
                            return <Tag color={color}>{status}</Tag>;
                          },
                        },
                        { title: "Details (詳細)", dataIndex: "details" },
                      ]}
                      locale={{ emptyText: "No CSV files processed yet. (処理済みのCSVファイルはありません。)" }}
                    />
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: "sameday",
            label: "02 – Same-day Examinee List (当日受診者抽出)",
            children: (
              <Card title="Same-day Examinee List extraction (当日受診者抽出)" size="small">
                <Space style={{ marginBottom: 16 }}>
                  <Text strong>Target Date (対象年月日):</Text>
                  <DatePicker value={checkupDate} onChange={setCheckupDate} allowClear={false} />
                </Space>
                <Table
                  dataSource={sameDayExaminees}
                  size="small"
                  pagination={{ pageSize: 10 }}
                  columns={[
                    { title: "Student ID (学籍番号)", dataIndex: "id", width: 120 },
                    { title: "Name (氏名)", dataIndex: "name", width: 150 },
                    { title: "Kana (フリガナ)", dataIndex: "kana", width: 180 },
                    { title: "Department (学科)", dataIndex: "department", width: 160 },
                    { title: "Check-up Time (受診日時)", dataIndex: "checkupTime", width: 180 },
                    {
                      title: "Result Rank (総合判定)",
                      dataIndex: "status",
                      render: (status) => (
                        <Tag color={status.includes("Recheck") ? "volcano" : "green"}>{status}</Tag>
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: "recheck",
            label: "03 – Recheck Extraction by Test (検査項目別再検査抽出)",
            children: (
              <Card title="Recheck Extraction Dashboard (再検査抽出)" size="small">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <Space>
                    <Text strong>Test Category (検査項目区分):</Text>
                    <Select value={recheckCategory} onChange={setRecheckCategory} style={{ width: 220 }}>
                      <Select.Option value="all">All Anomalies (すべて)</Select.Option>
                      <Select.Option value="bmi">BMI Threshold (肥満・低体重)</Select.Option>
                      <Select.Option value="bp">Blood Pressure (血圧)</Select.Option>
                      <Select.Option value="vision">Vision / Visual Acuity (視力)</Select.Option>
                    </Select>
                  </Space>
                  <Space>
                    <Button
                      type="primary"
                      icon={<PrinterOutlined />}
                      onClick={() => triggerBulkPrint("recheck")}
                    >
                      Bulk Output Re-examination Notice (再検査通知書一括出力)
                    </Button>
                    <Button
                      icon={<PrinterOutlined />}
                      onClick={() => triggerBulkPrint("results")}
                    >
                      Bulk Print Notification of Results (結果通知書一括出力)
                    </Button>
                  </Space>
                </div>
                <Table
                  dataSource={recheckList}
                  size="small"
                  rowSelection={{
                    selectedRowKeys: selectedExaminees,
                    onChange: setSelectedExaminees,
                  }}
                  columns={[
                    { title: "Student ID (学籍番号)", dataIndex: "id", width: 120 },
                    { title: "Name (氏名)", dataIndex: "name", width: 150 },
                    { title: "Department (学科)", dataIndex: "department", width: 160 },
                    { title: "Grade (学年)", dataIndex: "grade", width: 100 },
                    { title: "BMI", dataIndex: "bmi", width: 100 },
                    { title: "Blood Pressure (血圧)", dataIndex: "bp", width: 120 },
                    { title: "Vision (視力)", dataIndex: "vision", width: 120 },
                    {
                      title: "Extracted Reasons (再検査項目)",
                      dataIndex: "recheckReasons",
                      render: (reasons) => (
                        <Space>
                          {reasons.map((r, i) => <Tag color="red" key={i}>{r}</Tag>)}
                        </Space>
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: "criteria",
            label: "04 – Judgment Criteria Modification (判定基準修正)",
            children: (
              <Card title="Diagnostic Judgment Criteria Setting (判定基準修正)" size="small">
                <Paragraph type="secondary">
                  Configure numerical ranges below. Modifying these limits will instantly refresh student health evaluations and filter lists.
                </Paragraph>
                <Form
                  layout="vertical"
                  initialValues={criteria}
                  onFinish={handleSaveCriteria}
                  style={{ maxWidth: 600, marginTop: 16 }}
                >
                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item
                        label="Min Normal BMI (低体重境界BMI)"
                        name="bmiMin"
                        rules={[{ required: true }]}
                      >
                        <InputNumber min={10} max={30} step={0.1} style={{ width: "100%" }} />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        label="Max Normal BMI (肥満境界BMI)"
                        name="bmiMax"
                        rules={[{ required: true }]}
                      >
                        <InputNumber min={15} max={40} step={0.1} style={{ width: "100%" }} />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item
                        label="Max Normal Systolic BP (血圧上上限 mmHg)"
                        name="bpSystolicMax"
                        rules={[{ required: true }]}
                      >
                        <InputNumber min={80} max={200} style={{ width: "100%" }} />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        label="Max Normal Diastolic BP (血圧下上限 mmHg)"
                        name="bpDiastolicMax"
                        rules={[{ required: true }]}
                      >
                        <InputNumber min={50} max={120} style={{ width: "100%" }} />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item
                        label="Min Normal Vision (視力低境界)"
                        name="visionMin"
                        rules={[{ required: true }]}
                      >
                        <InputNumber min={0.1} max={2.0} step={0.1} style={{ width: "100%" }} />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item style={{ marginTop: 16 }}>
                    <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                      Save Parameters (判定基準を保存)
                    </Button>
                  </Form.Item>
                </Form>
              </Card>
            ),
          },
        ]}
      />

      {/* Bulk Print Preview Overlay Modal */}
      <Modal
        title={printDocType === "recheck" ? "Bulk Re-examination Notice Print Queue" : "Bulk Result Notification Print Queue"}
        open={printModalVisible}
        onCancel={() => setPrintModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setPrintModalVisible(false)}>Close</Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={() => {
              message.success(`Print spooler initialized. Spooling ${selectedExaminees.length} PDF pages...`);
              setPrintModalVisible(false);
            }}
          >
            Spool PDFs to Printer (印刷開始)
          </Button>,
        ]}
        width={720}
      >
        <div style={{ padding: 12, background: "#fafafa", border: "1px solid #ddd", borderRadius: 4, maxHeight: 400, overflowY: "auto" }}>
          <Text strong>Selected student count: {selectedExaminees.length} records</Text>
          <div style={{ marginTop: 16 }}>
            {selectedExaminees.map((key) => {
              const student = sameDayExaminees.find((s) => s.id === key) || recheckList.find((s) => s.id === key);
              return (
                <div key={key} style={{ padding: "8px 12px", background: "#fff", border: "1px solid #e8e8e8", marginBottom: 8, borderRadius: 4 }}>
                  <Row justify="space-between">
                    <Col><Text strong>{student ? student.name : `ID: ${key}`}</Text></Col>
                    <Col><Text type="secondary">{key}</Text></Col>
                  </Row>
                  <div style={{ marginTop: 4, borderTop: "1px dashed #eee", paddingTop: 4, fontSize: 11 }}>
                    {printDocType === "recheck" ? (
                      <Text type="danger">※ Requesting diagnostic re-test for high BP/BMI thresholds.</Text>
                    ) : (
                      <Text type="success">※ Diagnostic summary results complete.</Text>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>
    </div>
  );
}
