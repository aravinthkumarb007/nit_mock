import React, { useMemo, useState } from 'react';
import { Layout, Menu, Select, theme } from 'antd';
import {
  UserOutlined,
  ReadOutlined,
  MedicineBoxOutlined,
  GoldOutlined,
  TeamOutlined,
  MailOutlined,
  IdcardOutlined,
  BookOutlined,
  GlobalOutlined,
} from '@ant-design/icons';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { moduleNav } from './moduleNav';
import { useLanguage } from './i18n';

const { Header, Sider, Content } = Layout;

const moduleIcons = {
  'student-info': <UserOutlined />,
  'learning-support': <ReadOutlined />,
  'health-management': <MedicineBoxOutlined />,
  scholarships: <GoldOutlined />,
  clubs: <TeamOutlined />,
  correspondence: <MailOutlined />,
  alumni: <IdcardOutlined />,
};

// Resolves a moduleNav module/screen label for the active locale: Japanese
// uses the literal labelJp string, English (and any locale without its own
// dedicated field) resolves labelKey through the i18n dictionary so English
// copy changes stay centralized in i18n.jsx rather than duplicated here.
function resolveNavLabel(entry, locale, t) {
  if (locale === 'ja' && entry.labelJp) return entry.labelJp;
  if (entry.labelKey) return t(entry.labelKey);
  return entry.label;
}

// Root nav shell: a persistent sidebar built from moduleNav (the same data
// the Business Rules page's module list reads from), plus a top-level link
// into /business-rules so every screen is one click away from "why does
// this behave this way" documentation for the module the user is on, and a
// language switcher so the whole app (menus, submenus, and every page's own
// text via useLanguage()/t()) can be viewed in English or Japanese.
export default function AppLayout() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const { locale, setLocale, t } = useLanguage();
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  const menuItems = useMemo(
    () =>
      moduleNav.map((mod) => ({
        key: mod.key,
        icon: moduleIcons[mod.key],
        label:
          mod.screens.length > 1 ? (
            <span>{resolveNavLabel(mod, locale, t)}</span>
          ) : (
            <Link to={mod.screens[0].path}>{resolveNavLabel(mod, locale, t)}</Link>
          ),
        children:
          mod.screens.length > 1
            ? mod.screens.map((s) => ({
                key: s.path,
                label: <Link to={s.path}>{resolveNavLabel(s, locale, t)}</Link>,
              }))
            : undefined,
      })),
    [locale, t]
  );

  const selectedKeys = useMemo(() => {
    const flat = moduleNav.flatMap((m) => m.screens.map((s) => s.path));
    const match = flat
      .filter((p) => location.pathname.startsWith(p))
      .sort((a, b) => b.length - a.length)[0];
    return match ? [match] : [];
  }, [location.pathname]);

  const openKeys = useMemo(() => {
    const mod = moduleNav.find((m) => m.screens.some((s) => location.pathname.startsWith(s.path)));
    return mod ? [mod.key] : [];
  }, [location.pathname]);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed} width={248}>
        <div
          style={{
            height: 48,
            margin: 12,
            color: '#fff',
            fontWeight: 700,
            fontSize: collapsed ? 16 : 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
          }}
        >
          {collapsed ? 'N' : 'NITAS'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={menuItems}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingInline: 24,
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <span style={{ fontWeight: 600 }}>{t('appTitle')}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {/* Language switcher: kept visually consistent with the existing
                Business Rules link (same icon+text pattern) per the
                requirement to follow the project's existing UI/UX rather
                than introduce a new visual style. aria-label / title make
                the control's purpose clear regardless of the active
                language, since the label itself switches with locale. */}
            <Select
              value={locale}
              onChange={setLocale}
              size="middle"
              variant="borderless"
              suffixIcon={<GlobalOutlined />}
              aria-label={t('languageLabel')}
              style={{ minWidth: 118, fontWeight: 500 }}
              options={[
                { value: 'en', label: 'EN — English' },
                { value: 'ja', label: '日本語 (JA)' },
              ]}
            />
            <Link
              to="/business-rules"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 500,
              }}
            >
              <BookOutlined /> {t('businessRules')}
            </Link>
          </div>
        </Header>
        <Content style={{ margin: 24 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
