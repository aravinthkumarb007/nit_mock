import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Breadcrumb, Menu, Typography, Tag, Empty, Divider, List, Space, Result, Button } from 'antd';
import {
  DesktopOutlined,
  FormOutlined,
  DownOutlined,
  ImportOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ApartmentOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { moduleNav } from '../../moduleNav';
import { getModuleRules } from '../../businessRules';
import { CONFIDENCE_META, PRIORITY_META } from '../../businessRules/schema';

const { Title, Text, Paragraph } = Typography;

function ConfidenceTag({ confidence }) {
  const meta = CONFIDENCE_META[confidence] || CONFIDENCE_META.unknown;
  return (
    <Tag color={meta.color} style={{ marginLeft: 8 }}>
      {meta.icon} {meta.label}
    </Tag>
  );
}

function EvidenceLine({ evidence }) {
  if (!evidence) return null;
  return (
    <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 2 }}>
      Evidence: {evidence}
    </Text>
  );
}

const CATEGORY_DEFS = [
  {
    key: 'screenBehavior',
    label: 'Screen Behavior',
    icon: <DesktopOutlined />,
    render: (items) => (
      <List
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <div>
              <Text>{item.text}</Text>
              <ConfidenceTag confidence={item.confidence} />
              <EvidenceLine evidence={item.evidence} />
            </div>
          </List.Item>
        )}
      />
    ),
  },
  {
    key: 'fieldRules',
    label: 'Field Rules',
    icon: <FormOutlined />,
    render: (items) => (
      <List
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <div>
              <Text strong>{item.field}</Text>
              <ConfidenceTag confidence={item.confidence} />
              <Paragraph style={{ margin: '4px 0 0' }}>{item.rule}</Paragraph>
              <EvidenceLine evidence={item.evidence} />
            </div>
          </List.Item>
        )}
      />
    ),
  },
  {
    key: 'dropdownRules',
    label: 'Dropdown Rules',
    icon: <DownOutlined />,
    render: (items) => (
      <List
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <div>
              <Text strong>{item.field}</Text>
              <ConfidenceTag confidence={item.confidence} />
              <Paragraph style={{ margin: '4px 0 0' }}>
                <Text type="secondary">Source: </Text>
                {item.source}
              </Paragraph>
              <Paragraph style={{ margin: 0 }}>{item.rule}</Paragraph>
              <EvidenceLine evidence={item.evidence} />
            </div>
          </List.Item>
        )}
      />
    ),
  },
  {
    key: 'importExportRules',
    label: 'Import / Export Rules',
    icon: <ImportOutlined />,
    render: (items) => (
      <List
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <div>
              <Text>{item.text}</Text>
              <ConfidenceTag confidence={item.confidence} />
              <EvidenceLine evidence={item.evidence} />
            </div>
          </List.Item>
        )}
      />
    ),
  },
  {
    key: 'validationRules',
    label: 'Validation Rules',
    icon: <CheckCircleOutlined />,
    render: (items) => (
      <List
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <div>
              <Text strong>{item.field}</Text>
              <ConfidenceTag confidence={item.confidence} />
              <Paragraph style={{ margin: '4px 0 0' }}>{item.rule}</Paragraph>
              <EvidenceLine evidence={item.evidence} />
            </div>
          </List.Item>
        )}
      />
    ),
  },
  {
    key: 'errorConfirmationRules',
    label: 'Error / Confirmation Rules',
    icon: <WarningOutlined />,
    render: (items) => (
      <List
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <div>
              <Text strong>Trigger: </Text>
              <Text>{item.trigger}</Text>
              <ConfidenceTag confidence={item.confidence} />
              <Paragraph style={{ margin: '4px 0 0' }}>{item.message}</Paragraph>
              <EvidenceLine evidence={item.evidence} />
            </div>
          </List.Item>
        )}
      />
    ),
  },
  {
    key: 'relatedData',
    label: 'Related Data / Dependencies',
    icon: <ApartmentOutlined />,
    render: (items) => (
      <List
        dataSource={items}
        renderItem={(item) => (
          <List.Item>
            <div>
              <Text strong code>
                {item.table}
              </Text>
              <ConfidenceTag confidence={item.confidence} />
              <Paragraph style={{ margin: '4px 0 0' }}>{item.note}</Paragraph>
            </div>
          </List.Item>
        )}
      />
    ),
  },
];

function OpenQuestions({ items }) {
  if (!items?.length) return null;
  return (
    <div style={{ marginTop: 32 }}>
      <Title level={4}>
        <QuestionCircleOutlined /> Open Questions for the Client
      </Title>
      <List
        dataSource={[...items].sort((a, b) => {
          const order = { critical: 0, important: 1, clarification: 2 };
          return order[a.priority] - order[b.priority];
        })}
        renderItem={(q) => {
          const meta = PRIORITY_META[q.priority] || PRIORITY_META.clarification;
          return (
            <List.Item>
              <div>
                <Tag color={meta.color}>
                  {meta.icon} {meta.label}
                </Tag>
                <Text>{q.text}</Text>
                <EvidenceLine evidence={q.evidence} />
              </div>
            </List.Item>
          );
        }}
      />
    </div>
  );
}

// Module detail: a left-hand screen selector (only shown when a module has
// more than one documented screen) plus the seven rule categories the client
// asked for, rendered as collapsible-free plain sections so everything is
// scannable in one scroll rather than hidden behind extra clicks.
export default function BusinessRulesModuleDetail() {
  const { moduleKey } = useParams();
  const navigate = useNavigate();
  const moduleMeta = moduleNav.find((m) => m.key === moduleKey);
  const data = getModuleRules(moduleKey);
  const [screenKey, setScreenKey] = useState(data?.screens?.[0]?.key);

  const screen = useMemo(
    () => data?.screens?.find((s) => s.key === screenKey) || data?.screens?.[0],
    [data, screenKey]
  );

  if (!moduleMeta) {
    return (
      <Result
        status="404"
        title="Module not found"
        extra={
          <Button type="primary" onClick={() => navigate('/business-rules')}>
            Back to Business Rules
          </Button>
        }
      />
    );
  }

  if (!data) {
    return (
      <Result
        status="info"
        title={`${moduleMeta.label} has not been documented yet`}
        subTitle="Business rules for this module have not been derived from the project materials yet."
        extra={
          <Button type="primary" onClick={() => navigate('/business-rules')}>
            Back to Business Rules
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <Breadcrumb
        items={[
          { title: <a onClick={() => navigate('/business-rules')}>Business Rules</a> },
          { title: moduleMeta.label },
        ]}
        style={{ marginBottom: 16 }}
      />
      <Title level={2} style={{ marginBottom: 0 }}>
        {moduleMeta.label}
      </Title>
      <Text type="secondary">
        {moduleMeta.labelJp} · Source: {data.sourceReport}
      </Text>

      <div style={{ display: 'flex', gap: 24, marginTop: 24, alignItems: 'flex-start' }}>
        {data.screens.length > 1 && (
          <Menu
            mode="inline"
            style={{ width: 300, flexShrink: 0 }}
            selectedKeys={[screen?.key]}
            onClick={({ key }) => setScreenKey(key)}
            items={data.screens.map((s) => ({ key: s.key, label: s.label }))}
          />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          {screen ? (
            <>
              <Title level={3} style={{ marginTop: 0 }}>
                {screen.label}
              </Title>
              <Text type="secondary">Cognos source: {screen.cognosDoc}</Text>
              {CATEGORY_DEFS.map((cat) => {
                const items = screen[cat.key];
                return (
                  <div key={cat.key} style={{ marginTop: 24 }}>
                    <Title level={4} style={{ marginBottom: 4 }}>
                      {cat.icon} <span style={{ marginLeft: 6 }}>{cat.label}</span>
                    </Title>
                    <Divider style={{ margin: '8px 0 0' }} />
                    {items && items.length > 0 ? (
                      cat.render(items)
                    ) : (
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="No specific rules documented for this category on this screen."
                        style={{ margin: '12px 0' }}
                      />
                    )}
                  </div>
                );
              })}
              <OpenQuestions items={screen.openQuestions} />
            </>
          ) : (
            <Empty description="No screens documented for this module yet." />
          )}
        </div>
      </div>
    </div>
  );
}
