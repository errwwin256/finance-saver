import { createBrowserRouter } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import DashboardPage from "../features/dashboard/DashboardPage.jsx";
import TransactionsPage from "../features/transactions/TransactionsPage.jsx";
import GoalsPage from "../features/goals/GoalsPage.jsx";
import SettingsPage from "../features/settings/SettingsPage.jsx";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "transactions", element: <TransactionsPage /> },
      { path: "goals", element: <GoalsPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
