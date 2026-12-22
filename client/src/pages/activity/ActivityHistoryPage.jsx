import React, { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { formatDateTime } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

export default function ActivityHistoryPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/system/audit-logs')
      .then((res) => setLogs(res.logs || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading immutable audit trail..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-ink">Activity History &amp; Audit Logs</h1>
        <p className="text-xs text-ink-muted mt-1">
          Every login, site configuration update, partner mapping, and operational change records
          who made it and when.
        </p>
      </div>

      <Card noPadding>
        {logs.length === 0 ? (
          <EmptyState icon={History} title="No audit logs yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-canvas border-b border-line text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Record</th>
                  <th className="px-4 py-3">Site</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-3 text-ink-muted whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink">{log.userName}</td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{log.userRole}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-forest">{log.action}</td>
                    <td className="px-4 py-3">
                      {log.recordType} ({log.recordId})
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{log.siteId || 'Global'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
