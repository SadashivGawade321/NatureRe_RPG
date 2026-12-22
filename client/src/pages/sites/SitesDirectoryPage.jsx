import React, { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { MapPin, Trees, ArrowRight, AlertTriangle, CheckCircle2, Wallet } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { formatINR } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

export default function SitesDirectoryPage() {
  const { user } = useAuth();
  const { searchQuery } = useOutletContext() || {};
  const [searchParams] = useSearchParams();
  const [sites, setSites] = useState([]);
  const [cityFilter, setCityFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch('/sites')
      .then((res) => setSites(res.sites || []))
      .catch((err) => setError(err.message || 'Unable to load sites.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading Green Corridor sites..." />;
  if (error) {
    return <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">{error}</div>;
  }

  const query = (searchParams.get('q') || searchQuery || '').toLowerCase().trim();
  const filtered = sites.filter((site) => {
    if (cityFilter !== 'ALL' && site.city !== cityFilter) return false;
    if (!query) return true;
    return (
      site.name.toLowerCase().includes(query) ||
      site.city.toLowerCase().includes(query) ||
      site.stage.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">Green Corridor Sites Directory</h1>
          <p className="text-xs text-ink-muted mt-1">
            {user?.role === ROLES.PARTNER
              ? 'Showing only sites mapped to your funding organisation.'
              : user?.role === ROLES.SITE_STAFF
              ? 'Showing sites assigned to your field profile.'
              : 'All six urban green corridor sites across Mumbai and Pune.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'Mumbai', 'Pune'].map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setCityFilter(city)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                cityFilter === city
                  ? 'bg-forest text-white border-forest'
                  : 'bg-surface text-ink-muted border-line hover:text-ink'
              }`}
            >
              {city === 'ALL' ? 'All Cities' : city}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Trees}
            title="No matching sites"
            description="Adjust your city filter or search term to view permitted sites."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((site) => (
            <Card key={site.id} className="flex flex-col justify-between overflow-hidden" noPadding>
              <div>
                {site.coverImage && (
                  <div className="relative h-36 bg-forest-light">
                    <img
                      src={site.coverImage}
                      alt={site.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3">
                      <Badge variant="forest">
                        <MapPin className="w-3 h-3" />
                        {site.city}
                      </Badge>
                    </div>
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/55 text-white text-[10px] font-mono">
                      {site.code}
                    </span>
                  </div>
                )}
                <div className="p-5 space-y-3">
                  {!site.coverImage && (
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="forest">
                        <MapPin className="w-3 h-3" />
                        {site.city}
                      </Badge>
                      <span className="text-xs font-mono text-ink-muted">{site.code}</span>
                    </div>
                  )}

                <div>
                  <h2 className="text-base font-bold text-ink">{site.name}</h2>
                  <p className="text-xs font-medium text-leaf mt-0.5">{site.stage}</p>
                  <p className="text-xs text-ink-muted mt-2 leading-relaxed">{site.description}</p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-canvas border border-line">
                    <p className="text-[11px] text-ink-muted">Completed</p>
                    <p className="text-sm font-bold text-ink flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-leaf" />
                      {site.taskStats.completed}/{site.taskStats.total}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-canvas border border-line">
                    <p className="text-[11px] text-ink-muted">Overdue</p>
                    <p className="text-sm font-bold text-ink flex items-center gap-1 mt-0.5">
                      <AlertTriangle
                        className={`w-3.5 h-3.5 ${
                          site.taskStats.overdue > 0 ? 'text-red-600' : 'text-ink-muted'
                        }`}
                      />
                      {site.taskStats.overdue}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-canvas border border-line">
                    <p className="text-[11px] text-ink-muted">Issues</p>
                    <p className="text-sm font-bold text-ink mt-0.5">{site.openIssuesCount}</p>
                  </div>
                </div>

                {site.budgetSummary && (
                  <div className="p-2.5 rounded-lg bg-forest-light/60 border border-forest/15 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-forest font-medium">
                      <Wallet className="w-3.5 h-3.5" />
                      FY 26-27 Budget
                    </span>
                    <span className="font-semibold text-ink">
                      {formatINR(site.budgetSummary.spentSoFar)} / {formatINR(site.budgetSummary.annualBudget)}
                    </span>
                  </div>
                )}

                {site.partners?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {site.partners.map((p) => (
                      <Badge key={p.id} variant="neutral">
                        {p.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="px-5 pb-4 pt-3 border-t border-line flex items-center justify-between">
                <span className="text-[11px] text-ink-muted">
                  {site.coordinates?.configured
                    ? 'Coordinates configured'
                    : 'Coordinates not configured'}
                </span>
                <Link
                  to={`/sites/${site.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
                >
                  <span>Open Site Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
