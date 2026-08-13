import React, { useState, useEffect } from "react";
import {
  Card,
  Table,
  Space,
  Button,
  Upload,
  Typography,
  Input,
  Form,
  message,
  Progress,
  Tabs,
  Badge,
  Tag,
  Row,
  Col,
  Alert,
} from "antd";
import {
  UploadOutlined,
  PlayCircleOutlined,
  SearchOutlined,
  ClearOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import { mockDb } from "../services/mockData";
import { useLanguage } from "../i18n";
import PageHeader from "./StudentInfo/components/PageHeader";
import SectionCard from "./StudentInfo/components/SectionCard";

const { Text, Paragraph } = Typography;
const { Dragger } = Upload;

export default function Candidates() {
  const { t } = useLanguage();
  const [candidates, setCandidates] = useState([]);
  const [filteredCandidates, setFilteredCandidates] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [importLog, setImportLog] = useState([]);

  const [searchForm] = Form.useForm();

  useEffect(() => {
    const list = mockDb.getCandidates();
    setCandidates(list);
    setFilteredCandidates(list);
  }, []);

  const handleSearch = (values) => {
    const list = mockDb.getCandidates().filter((c) => {
      const matchNo = !values.examNo || c.examNo.includes(values.examNo);
      const matchName =
        !values.name ||
        `${c.lastName}${c.firstName}`
          .toLowerCase()
          .includes(values.name.toLowerCase());
      return matchNo && matchName;
    });
    setFilteredCandidates(list);
  };

  const doCsvUpload = () => {
    setIsUploading(true);
    setUploadPercent(0);
    setImportLog([]);

    const interval = setInterval(() => {
      setUploadPercent((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          const mockNew = {
            examNo: "2026004",
            studentClassCd: 1,
            lastName: "Nyushi",
            firstName: "Saburo",
            departmentCd: "I",
            status: "Passed",
            surveyCompleted: true,
          };
          mockDb.saveCandidate(mockNew);

          setCandidates(mockDb.getCandidates());
          setFilteredCandidates(mockDb.getCandidates());
          setImportLog([
            {
              status: "success",
              msg: t("cand_logRowSuccess"),
            },
            {
              status: "warning",
              msg: t("cand_logRowWarning"),
            },
          ]);
          message.success(t("cand_csvImportSuccess"));
          return 100;
        }
        return prev + 25;
      });
    }, 400);
  };

  const handleCsvUpload = () => {
    doCsvUpload();
    return false; // Prevent automatic post upload
  };

  const doPromoteCandidates = () => {
    message.loading({ content: t("cand_promotionRunning"), key: "promote_op" });
    setTimeout(() => {
      const activeCandidates = candidates.filter((c) => c.surveyCompleted);
      activeCandidates.forEach((c) => {
        const studentId = `2026${c.examNo.slice(3)}`;
        const newStudent = {
          id: studentId,
          studentClassCd: c.studentClassCd,
          lastName: c.lastName,
          firstName: c.firstName,
          lastNameKana: "SINNYU",
          firstNameKana: "TARO",
          genderCd: "1",
          birthDate: "2007-04-01",
          departmentCd: c.departmentCd,
          grade: 1,
          statusCd: "active",
          address: {
            postalCode: "3458501",
            prefecture: "Saitama",
            city: "Minamisaitama-gun Miyashiro-machi",
            street: "Gakugendai 4-1",
            phone: "0480-00-0000",
          },
        };
        mockDb.saveStudent(newStudent);
      });
      message.success({
        content: t("cand_promotionSuccess", { count: activeCandidates.length }),
        key: "promote_op",
        duration: 3,
      });
    }, 1500);
  };

  const columns = [
    {
      title: t("cand_colExamNo"),
      dataIndex: "examNo",
      key: "examNo",
      width: 140,
    },
    {
      title: t("cand_colFullName"),
      key: "name",
      width: 180,
      render: (_, r) => `${r.firstName} ${r.lastName}`,
    },
    {
      title: t("cand_colDepartment"),
      dataIndex: "departmentCd",
      key: "departmentCd",
      width: 120,
      render: (dept) => (dept === "M" ? t("cand_deptMechanical") : dept === "E" ? t("cand_deptElectrical") : t("cand_deptInformation")),
    },
    {
      title: t("cand_colStatus"),
      dataIndex: "status",
      key: "status",
      width: 130,
      render: (st) => <Tag color="green">{st}</Tag>,
    },
    {
      title: t("cand_colSurveyStatus"),
      dataIndex: "surveyCompleted",
      key: "surveyCompleted",
      render: (comp) => (
        <Badge
          status={comp ? "success" : "warning"}
          text={comp ? t("cand_submitted") : t("cand_pending")}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t("cand_title")}
        subtitle={t("cand_subtitle")}
      />

      <Tabs
        defaultActiveKey="list"
        style={{ marginTop: 16 }}
        items={[
          {
            key: "list",
            label: t("cand_tabRoster"),
            children: (
              <div>
                <Card style={{ marginBottom: 16, background: "#fafafa" }} size="small">
                  <Form form={searchForm} onFinish={handleSearch} layout="inline">
                    <Form.Item name="examNo" label={t("cand_examNo")}>
                      <Input placeholder="e.g. 2026001" style={{ width: 180 }} />
                    </Form.Item>
                    <Form.Item name="name" label={t("cand_candidateName")}>
                      <Input placeholder="Name" style={{ width: 180 }} />
                    </Form.Item>
                    <Form.Item>
                      <Space>
                        <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                          {t("search")}
                        </Button>
                        <Button
                          onClick={() => {
                            searchForm.resetFields();
                            setFilteredCandidates(candidates);
                          }}
                          icon={<ClearOutlined />}
                        >
                          {t("reset")}
                        </Button>
                      </Space>
                    </Form.Item>
                  </Form>
                </Card>

                <Alert
                  message={t("cand_adminActionTitle")}
                  description={t("cand_adminActionDesc")}
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                  action={
                    <Button
                      type="primary"
                      icon={<PlayCircleOutlined />}
                      onClick={doPromoteCandidates}
                    >
                      {t("cand_runPromotion")}
                    </Button>
                  }
                />

                <Table
                  columns={columns}
                  dataSource={filteredCandidates}
                  rowKey="examNo"
                  size="small"
                  bordered
                  locale={{ emptyText: t("noResults") }}
                />
              </div>
            ),
          },
          {
            key: "import",
            label: t("cand_tabImport"),
            children: (
              <Row gutter={24}>
                <Col span={11}>
                  <SectionCard title={t("cand_uploadTitle")}>
                    <Paragraph type="secondary">
                      {t("cand_uploadHint")}
                    </Paragraph>
                    <Dragger
                      accept=".csv"
                      beforeUpload={handleCsvUpload}
                      showUploadList={false}
                      disabled={isUploading}
                    >
                      <p className="ant-upload-drag-icon">
                        <InboxOutlined style={{ color: "var(--color-primary)" }} />
                      </p>
                      <p className="ant-upload-text">{t("cand_dragText")}</p>
                      <p className="ant-upload-hint">{t("cand_dragSubHint")}</p>
                    </Dragger>

                    {isUploading && (
                      <div style={{ marginTop: 16 }}>
                        <Text type="secondary">{t("cand_processingRows")}</Text>
                        <Progress percent={uploadPercent} status="active" strokeColor="var(--color-primary)" />
                      </div>
                    )}
                  </SectionCard>
                </Col>

                <Col span={13}>
                  <SectionCard title={t("cand_logsTitle")}>
                    {importLog.length === 0 ? (
                      <Text type="secondary">{t("cand_noLogs")}</Text>
                    ) : (
                      <div
                        style={{
                          maxHeight: 280,
                          overflowY: "auto",
                          background: "#f8f9fa",
                          padding: 16,
                          borderRadius: 4,
                          fontFamily: "monospace",
                          fontSize: 12,
                          border: "1px solid #e9ecef",
                        }}
                      >
                        {importLog.map((log, idx) => (
                          <div
                            key={idx}
                            style={{
                              color: log.status === "success" ? "#2b8a3e" : "#e03131",
                              marginBottom: 8,
                            }}
                          >
                            {log.msg}
                          </div>
                        ))}
                      </div>
                    )}
                  </SectionCard>
                </Col>
              </Row>
            ),
          },
        ]}
      />
    </div>
  );
}
