import React from 'react';
import { Card, Col, Row, Typography, Tag, Empty } from 'antd';
import { RightOutlined, BookOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { moduleNav } from '../../moduleNav';
import { businessRulesByModule } from '../../businessRules';

const { Title, Paragraph, Text } = Typography;

// Landing page for Business Rules: one card per module (mirroring the same
// module boundaries used throughout the 7 Project Understanding Reports),
// each showing how many screens are documented and how many open client
// questions remain. Clicking a card drills into that module's full rule set.
export default function BusinessRulesModuleList() {
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <Title level={2} style={{ marginBottom: 4 }}>
        <BookOutlined style={{ marginRight: 8 }} />
        Business Rules
      </Title>
      <Paragraph type="secondary" style={{ marginBottom: 24, maxWidth: 720 }}>
        Select a module below to see exactly how and why its screens behave the way they do —
        screen behavior, field rules, dropdown sourcing, import/export logic, validation rules,
        error and confirmation messages, and related-data dependencies. Every rule here is sourced
        directly from the project's Cognos design documents, database schema, and screen-verification
        materials — nothing is generic or assumed, and unresolved gaps are labeled as open questions
        rather than guessed at.
      </Paragraph>
      <Row gutter={[16, 16]}>
        {moduleNav.map((mod) => {
          const data = businessRulesByModule[mod.key];
          const screenCount = data?.screens?.length ?? 0;
          const openQuestionCount =
            data?.screens?.reduce((sum, s) => sum + (s.openQuestions?.length ?? 0), 0) ?? 0;
          const criticalCount =
            data?.screens?.reduce(
              (sum, s) => sum + (s.openQuestions?.filter((q) => q.priority === 'critical').length ?? 0),
              0
            ) ?? 0;

          return (
            <Col xs={24} sm={12} lg={8} key={mod.key}>
              <Card
                hoverable={!!data}
                onClick={() => data && navigate(`/business-rules/${mod.key}`)}
                style={{ height: '100%', opacity: data ? 1 : 0.55 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <Text strong style={{ fontSize: 16 }}>
                      {mod.label}
                    </Text>
                    <div>
                      <Text type="secondary">{mod.labelJp}</Text>
                    </div>
                  </div>
                  {data && <RightOutlined style={{ color: '#bfbfbf' }} />}
                </div>
                <div style={{ marginTop: 12 }}>
                  {data ? (
                    <>
                      <Tag>{screenCount} screen{screenCount === 1 ? '' : 's'} documented</Tag>
                      {openQuestionCount > 0 && (
                        <Tag color={criticalCount > 0 ? 'red' : 'orange'}>
                          {openQuestionCount} open question{openQuestionCount === 1 ? '' : 's'}
                          {criticalCount > 0 ? ` (${criticalCount} critical)` : ''}
                        </Tag>
                      )}
                    </>
                  ) : (
                    <Tag>Not yet documented</Tag>
                  )}
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>
      {moduleNav.every((m) => !businessRulesByModule[m.key]) && (
        <Empty description="No modules documented yet" style={{ marginTop: 48 }} />
      )}
    </div>
  );
}
