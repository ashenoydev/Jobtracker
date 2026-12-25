import { Avatar } from './Avatar';
import type { Job } from '../types/job';
import { PROFILES } from '../config/profiles';
import { statusColors, statusLabels } from '../config/theme';

interface MetricsDashboardProps {
  jobs: Job[];
}

export function MetricsDashboard({ jobs }: MetricsDashboardProps) {
  const adithyaProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'adithya')!;
  const uzairProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'uzair')!;

  const ALLOWED_STATUSES = ['saved', 'applied', 'not_applied', 'interview', 'selected'];

  const countByStatus = (person: 'adithya' | 'uzair') => {
    const counts = {
      saved: 0,
      applied: 0,
      not_applied: 0,
      interview: 0,
      selected: 0,
      not_selected: 0,
    };
    jobs.forEach((job) => {
      const st = job.progress?.[person]?.status || 'saved';
      counts[st] = (counts[st] || 0) + 1;
    });
    return counts;
  };

  const adithyaStats = countByStatus('adithya');
  const uzairStats = countByStatus('uzair');

  // Total applications = Saved + Applied + Not Interested (not_applied) + In process (interview) + Selected
  const adithyaTotal =
    adithyaStats.saved +
    adithyaStats.applied +
    adithyaStats.not_applied +
    adithyaStats.interview +
    adithyaStats.selected;

  const uzairTotal =
    uzairStats.saved +
    uzairStats.applied +
    uzairStats.not_applied +
    uzairStats.interview +
    uzairStats.selected;

  const totalActiveJobs = jobs.filter((job) => {
    const a = job.progress?.adithya?.status || 'saved';
    const u = job.progress?.uzair?.status || 'saved';
    return ALLOWED_STATUSES.includes(a) || ALLOWED_STATUSES.includes(u);
  }).length;

  const statusKeys = ['saved', 'applied', 'interview', 'selected', 'not_applied'] as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Top Level Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '18px',
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--color-surface)',
            padding: '24px',
            borderRadius: '18px',
            border: '2px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--color-text-secondary)' }}>
            TOTAL APPLICATIONS
          </span>
          <span style={{ fontSize: '48px', fontWeight: 900, color: 'var(--color-primary)', lineHeight: 1 }}>
            {totalActiveJobs}
          </span>
          <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Adithya: {adithyaTotal} | Uzair: {uzairTotal}
          </span>
        </div>

        <div
          style={{
            backgroundColor: 'var(--color-surface)',
            padding: '24px',
            borderRadius: '18px',
            border: '2px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--color-text-secondary)' }}>
            IN PROCESS
          </span>
          <span style={{ fontSize: '48px', fontWeight: 900, color: '#EAB308', lineHeight: 1 }}>
            {adithyaStats.interview + uzairStats.interview}
          </span>
          <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Adithya: {adithyaStats.interview} | Uzair: {uzairStats.interview}
          </span>
        </div>

        <div
          style={{
            backgroundColor: 'var(--color-surface)',
            padding: '24px',
            borderRadius: '18px',
            border: '2px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--color-text-secondary)' }}>
            OFFERS / SELECTED
          </span>
          <span style={{ fontSize: '48px', fontWeight: 900, color: '#8B5CF6', lineHeight: 1 }}>
            {adithyaStats.selected + uzairStats.selected}
          </span>
          <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Adithya: {adithyaStats.selected} | Uzair: {uzairStats.selected}
          </span>
        </div>
      </div>

      {/* Side-by-side Visual Funnel Breakdown */}
      <div className="dashboard-grid-2col" style={{ gap: '20px' }}>
        {/* Adithya's Funnel */}
        <div
          style={{
            backgroundColor: 'var(--color-surface)',
            padding: '20px',
            borderRadius: '20px',
            border: '2px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <Avatar
              name="Adithya"
              src={adithyaProfile.avatar}
              size="card"
              customPx={64}
              ringWidth={4}
              ringColor={adithyaProfile.accentColor}
            />
            <div>
              <h3 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                Adithya's Pipeline ({adithyaTotal})
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {statusKeys.map((k) => {
              const count = adithyaStats[k];
              const pct = adithyaTotal > 0 ? Math.round((count / adithyaTotal) * 100) : 0;
              const color = statusColors[k];
              const label = statusLabels[k];

              return (
                <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 800 }}>
                    <span style={{ color: 'var(--color-text)' }}>{label}</span>
                    <span style={{ color: 'var(--color-text-secondary)' }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div
                    style={{
                      height: '14px',
                      borderRadius: '7px',
                      backgroundColor: 'var(--color-background)',
                      overflow: 'hidden',
                      width: '100%',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        backgroundColor: color,
                        borderRadius: '7px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Uzair's Funnel */}
        <div
          style={{
            backgroundColor: 'var(--color-surface)',
            padding: '20px',
            borderRadius: '20px',
            border: '2px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <Avatar
              name="Uzair"
              src={uzairProfile.avatar}
              size="card"
              customPx={64}
              ringWidth={4}
              ringColor={uzairProfile.accentColor}
            />
            <div>
              <h3 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                Uzair's Pipeline ({uzairTotal})
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {statusKeys.map((k) => {
              const count = uzairStats[k];
              const pct = uzairTotal > 0 ? Math.round((count / uzairTotal) * 100) : 0;
              const color = statusColors[k];
              const label = statusLabels[k];

              return (
                <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 800 }}>
                    <span style={{ color: 'var(--color-text)' }}>{label}</span>
                    <span style={{ color: 'var(--color-text-secondary)' }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div
                    style={{
                      height: '14px',
                      borderRadius: '7px',
                      backgroundColor: 'var(--color-background)',
                      overflow: 'hidden',
                      width: '100%',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        backgroundColor: color,
                        borderRadius: '7px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
