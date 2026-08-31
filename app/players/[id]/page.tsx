import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { PlayerDetail } from "@/components/player-detail";
import { getDashboardData } from "@/lib/data";

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; const player = (await getDashboardData()).players.find((item) => item.id === id); if (!player) notFound(); return <Shell active="players" title="Player detail"><PlayerDetail player={player}/></Shell>; }
