import React, { useCallback, useEffect, useState } from 'react';
import { Filter, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import { apiFetch } from '../../services/api';
import { getOfflineCache, saveOfflineCache } from '../../services/offlineDb';
import LoadingState from '../../components/common/LoadingState';
import Badge from '../../components/common/Badge';
import TopManagementDashboard from './TopManagementDashboard';
import TeamDashboard from './TeamDashboard';
import SiteStaffDashboard from './SiteStaffDashboard';
import PartnerDashboard from './PartnerDashboard';

export default function OverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    city: 'ALL',
    siteId: 'ALL',
    projectId: 'ALL',
    financialYear: 'FY 26-27',
    fundingRoute: 'ALL',
    dateFrom: '',
    dateTo: '',
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams(filters);
      const res = await apiFetch(`/dashboard?${params.toString()}`);
      setData(res);
      await saveOfflineCache(`dashboard:${user?.id}:${params.toString()}`, res);
    } catch (err) {
      const cached = await getOfflineCache(`dashboard:${user?.id}:${new URLSearchParams(filters).toString()}`);
      if (cached?.value) {
        setData(cached.value);
      } else {
        setError(err.message || 'Unable to load dashboard data.');
      }
    } finally {
      setLoading(false);
    }
  }, [filters, user?.id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return <LoadingState label="Calculating role dashboard from application records..." />;
  }

  if (error && !data) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
        {error}
      </div>
    );
  }

  const filterSites =
    filters.city === 'ALL'
      ? data?.filterOptions?.sites || []
      : (data?.filterOptions?.sites || []).filter((s) => s.city === filters.city);

  const filterProjects =
    filters.siteId === 'ALL'
      ? data?.filterOptions?.projects || []
      : (data?.filterOptions?.projects || []).filter((p) => p.siteId === filters.siteId);

  return (
    <div className="space-y-6">
      {/* Page Header & Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-ink">
              {user?.role === ROLES.PARTNER
                ? 'Partner & Donor Portal'
                : user?.role === ROLES.SITE_STAFF
                ? 'Field Staff Workspace'
                : user?.role === ROLES.TEAM
                ? 'Operations Command Overview'
                : 'Executive Management Overview'}
            </h1>
            <Badge variant="forest">{user?.roleLabel}</Badge>
            {user?.role === ROLES.TOP_MANAGEMENT && <Badge variant="neutral">View Only</Badge>}
            {user?.role === ROLES.PARTNER && (
              <Badge variant="info">
                Restricted to {data?.roleContext?.permittedSiteCount || 0} Funded Site(s)
              </Badge>
            )}
          </div>
          <p className="text-xs text-ink-muted mt-1">
            All metrics below are dynamically calculated from persisted project, task, field, and
            budget records.
          </p>
        </div>

        {/* Dynamic Dashboard Filters */}
        <div className="flex flex-wrap items-center gap-2 bg-surface border border-line rounded-xl p-2">
          <div className="flex items-center gap-1.5 px-2 text-xs font-medium text-ink-muted">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {user?.role !== ROLES.SITE_STAFF && (
            <select
              aria-label="Filter by City"
              value={filters.city}
              onChange={(e) =>
                setFilters((f) => ({ ...f, city: e.target.value, siteId: 'ALL', projectId: 'ALL' }))
              }
              className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-forest"
            >
              <option value="ALL">All Cities</option>
              {(data?.filterOptions?.cities || []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter by Site"
            value={filters.siteId}
            onChange={(e) => setFilters((f) => ({ ...f, siteId: e.target.value, projectId: 'ALL' }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5 w-full sm:w-auto sm:max-w-[190px] focus:outline-none focus:border-forest"
          >
            <option value="ALL">All Permitted Sites</option>
            {filterSites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Project"
            value={filters.projectId}
            onChange={(e) => setFilters((f) => ({ ...f, projectId: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5 w-full sm:w-auto sm:max-w-[190px] focus:outline-none focus:border-forest"
          >
            <option value="ALL">All Projects</option>
            {filterProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {user?.role !== ROLES.SITE_STAFF && (
            <select
              aria-label="Filter by Funding Route"
              value={filters.fundingRoute}
              onChange={(e) => setFilters((f) => ({ ...f, fundingRoute: e.target.value }))}
              className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-forest"
            >
              <option value="ALL">All Funding Routes</option>
              <option value="Direct">Direct</option>
              <option value="Through Partnership">Through Partnership</option>
            </select>
          )}

          <input
            type="date"
            aria-label="Filter From Date"
            value={filters.dateFrom}
            onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2 py-1.5 flex-1 sm:flex-none focus:outline-none focus:border-forest"
          />
          <input
            type="date"
            aria-label="Filter To Date"
            value={filters.dateTo}
            onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2 py-1.5 flex-1 sm:flex-none focus:outline-none focus:border-forest"
          />

          <button
            type="button"
            onClick={loadDashboard}
            className="p-1.5 rounded-lg border border-line hover:bg-canvas text-ink-muted hover:text-forest"
            title="Refresh metrics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Role-Specific Dashboard View */}
      {user?.role === ROLES.TOP_MANAGEMENT && <TopManagementDashboard data={data} />}
      {user?.role === ROLES.TEAM && <TeamDashboard data={data} onRefresh={loadDashboard} />}
      {user?.role === ROLES.SITE_STAFF && <SiteStaffDashboard data={data} />}
      {user?.role === ROLES.PARTNER && <PartnerDashboard data={data} />}
    </div>
  );
}
