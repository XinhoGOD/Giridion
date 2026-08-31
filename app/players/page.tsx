import { Shell } from "@/components/shell";
import { PlayersExplorer } from "@/components/players-explorer";
import { getDashboardData } from "@/lib/data";

export default async function PlayersPage() { return <Shell active="players" title="Player explorer"><PlayersExplorer players={(await getDashboardData(2000)).players}/></Shell>; }
