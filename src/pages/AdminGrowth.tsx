import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

type GrowthStats = {
  total_users: number;
  signups: number;
  activated: number;
  with_3_memories: number;
  referred: number;
  paying: number;
  by_source: { source: string; signups: number; activated: number }[];
  by_day: { day: string; signups: number }[];
};

const RANGES = [7, 30, 90];

export default function AdminGrowth() {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<GrowthStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    supabase.rpc('admin_growth_stats', { _days: days }).then(({ data, error }) => {
      if (error) setError(error.message);
      else setStats(data as unknown as GrowthStats);
      setLoading(false);
    });
  }, [days]);

  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
  const maxDay = Math.max(1, ...(stats?.by_day ?? []).map((d) => d.signups));

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Growth</h1>
            <p className="text-sm text-muted-foreground">Where sign-ups come from and how many start saving memories.</p>
          </div>
          <div className="flex gap-2">
            {RANGES.map((r) => (
              <Button key={r} size="sm" variant={r === days ? 'default' : 'outline'} onClick={() => setDays(r)}>
                {r} days
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        ) : error || !stats ? (
          <p className="text-destructive text-sm">{error ?? 'No data'}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: 'All users', value: stats.total_users },
                { label: `Sign-ups (${days} days)`, value: stats.signups },
                { label: 'Saved a memory', value: `${stats.activated} (${pct(stats.activated, stats.signups)})` },
                { label: 'Saved 3 or more', value: `${stats.with_3_memories} (${pct(stats.with_3_memories, stats.signups)})` },
                { label: 'Joined by invite', value: stats.referred },
                { label: 'Paying now', value: stats.paying },
              ].map((s) => (
                <Card key={s.label}>
                  <CardContent className="p-5">
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-bold mt-1">{s.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">By source</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.by_source.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No sign-ups in this period yet.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground border-b border-border">
                        <th className="py-2">Source</th>
                        <th className="py-2 text-right">Sign-ups</th>
                        <th className="py-2 text-right">Saved a memory</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.by_source.map((r) => (
                        <tr key={r.source} className="border-b border-border/50">
                          <td className="py-2">{r.source}</td>
                          <td className="py-2 text-right">{r.signups}</td>
                          <td className="py-2 text-right">
                            {r.activated} ({pct(r.activated, r.signups)})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <p className="text-xs text-muted-foreground mt-3">
                  Tag links you share with ?utm_source=whatsapp (or facebook, tiktok, linkedin) so they show here.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Sign-ups per day</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.by_day.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No sign-ups in this period yet.</p>
                ) : (
                  <div className="space-y-1">
                    {stats.by_day.map((d) => (
                      <div key={d.day} className="flex items-center gap-3 text-sm">
                        <span className="w-24 text-muted-foreground">{d.day}</span>
                        <div className="flex-1 bg-muted rounded h-3">
                          <div className="bg-primary h-3 rounded" style={{ width: `${(d.signups / maxDay) * 100}%` }} />
                        </div>
                        <span className="w-8 text-right">{d.signups}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
