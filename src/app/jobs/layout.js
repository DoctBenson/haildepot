import DashboardLayout from '../dashboard/layout';

// Jobs pages share the dashboard shell (sidebar and top bar), so there is
// always a way back to the rest of the app.
export default function JobsLayout({ children }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
