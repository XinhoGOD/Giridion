import { Shell } from "@/components/shell";
import { Dashboard } from "@/components/dashboard";
import { getDashboardData } from "@/lib/data";

export default async function DashboardPage() { return <Shell active="dashboard" title="Dashboard"><Dashboard data={await getDashboardData(2000)}/></Shell>; }
