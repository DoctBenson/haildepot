'use client';

import Topbar from '../topbar/Topbar';

export default function DashboardPage({ title, children }) {
  return (
    <>
      <Topbar title={title} />
      <div className="dashboard-page-content">{children}</div>
    </>
  );
}
