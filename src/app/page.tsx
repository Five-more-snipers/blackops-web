import Link from "next/link";
import {
  ArrowRight,
  Crosshair,
  Database,
  Flag,
  Layers,
  Shield,
  Users,
  Wrench,
} from "lucide-react";
import { getDashboardData } from "@/lib/queries";

export const revalidate = 120;

export default async function OverviewPage() {
  const data = await getDashboardData();

  const stats = [
    {
      label: "Personnel",
      value: data.personnel.length,
      href: "/personnel",
      icon: Users,
      accent: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    },
    {
      label: "Factions",
      value: data.factions.length,
      href: "/factions",
      icon: Shield,
      accent: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
    },
    {
      label: "Sub-Groups",
      value: data.subGroups.length,
      href: "/factions",
      icon: Layers,
      accent: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    },
    {
      label: "Weapons",
      value: data.weapons.length,
      href: "/arsenal",
      icon: Crosshair,
      accent: "text-rose-400 border-rose-500/30 bg-rose-500/10",
    },
    {
      label: "Gadgets",
      value: data.gadgets.length,
      href: "/arsenal",
      icon: Wrench,
      accent: "text-violet-400 border-violet-500/30 bg-violet-500/10",
    },
    {
      label: "Master Records",
      value:
        data.countries.length +
        data.manufacturers.length +
        data.rankLevels.length +
        data.classTypes.length +
        data.factionGroups.length,
      href: "/reference",
      icon: Database,
      accent: "text-zinc-300 border-zinc-700 bg-zinc-800/50",
    },
  ];

  const recentPersonnel = data.personnel.slice(0, 6);
  const subGroupCounts = new Map<string, number>();
  for (const p of data.personnel) {
    if (p.sub_group_code) {
      subGroupCounts.set(
        p.sub_group_code,
        (subGroupCounts.get(p.sub_group_code) ?? 0) + 1
      );
    }
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800/90 bg-[#111216] p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            LIVE SUPABASE CONNECTED
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
            Blackops Tactical Registry
          </h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            Panel ringan untuk meninjau dan menguji CRUD seluruh 10 tabel
            database Blackops (personnel, arsenal, fraksi, dan master data)
            dengan caching ISR 120 detik agar hemat kuota Free Tier.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/personnel"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            Kelola Personnel
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/arsenal"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            Lihat Arsenal
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-xl border border-zinc-800/80 bg-[#111216] p-4 transition hover:border-zinc-700 hover:bg-zinc-900/70"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">
                  {stat.label}
                </span>
                <span className={`rounded-md border p-1.5 ${stat.accent}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-zinc-100">
                {stat.value}
              </div>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Recent Personnel Dossiers
            </h2>
            <Link
              href="/personnel"
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
            >
              Semua ({data.personnel.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {recentPersonnel.map((person) => {
              const primary = person.sub_group?.primary_color ?? "#f59e0b";
              const secondary = person.sub_group?.secondary_color ?? "#27272a";
              return (
                <div
                  key={person.code}
                  className="overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111216]"
                >
                  <div className="flex h-1 w-full">
                    <div className="flex-1" style={{ backgroundColor: primary }} />
                    <div
                      className="flex-1"
                      style={{ backgroundColor: secondary }}
                    />
                  </div>
                  <div className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-zinc-100">
                          {person.full_name}
                        </div>
                        <div className="font-mono text-xs text-zinc-400">
                          {person.code}
                          {person.nickname ? ` • "${person.nickname}"` : ""}
                        </div>
                      </div>
                      {person.class_type && (
                        <span className="shrink-0 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                          {person.class_type.name}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-400">
                      {person.faction && (
                        <span className="rounded bg-zinc-900 px-2 py-0.5">
                          {person.faction.name}
                        </span>
                      )}
                      {person.sub_group && (
                        <span className="rounded bg-zinc-900 px-2 py-0.5 text-zinc-200">
                          {person.sub_group.name}
                        </span>
                      )}
                    </div>

                    <div className="truncate font-mono text-[11px] text-zinc-500">
                      {person.weapon_1?.name ?? "No Primary"} •{" "}
                      {person.gadget_1?.name ?? "No Gadget"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Sub-Group Insignia ({data.subGroups.length})
            </h2>
            <Link
              href="/factions"
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
            >
              Hierarchy
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2 rounded-xl border border-zinc-800/90 bg-[#111216] p-3">
            {data.subGroups.map((sg) => {
              const count = subGroupCounts.get(sg.code) ?? 0;
              return (
                <div
                  key={sg.code}
                  className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800/60 bg-zinc-950/60 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-5 w-5 shrink-0 overflow-hidden rounded border border-zinc-700">
                      <span
                        className="h-full w-1/2"
                        style={{ backgroundColor: sg.primary_color }}
                      />
                      <span
                        className="h-full w-1/2"
                        style={{ backgroundColor: sg.secondary_color }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-zinc-200">
                        {sg.name}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-500">
                        {sg.code} • {sg.primary_color} / {sg.secondary_color}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-zinc-400">
                    {count} ops
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-[#111216] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
              <Flag className="h-3.5 w-3.5 text-amber-400" />
              Ringkasan Referensi
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-zinc-400">
              <div>Countries: {data.countries.length}</div>
              <div>Manufacturers: {data.manufacturers.length}</div>
              <div>Groups: {data.factionGroups.length}</div>
              <div>Ranks: {data.rankLevels.length}</div>
              <div>Classes: {data.classTypes.length}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
