import { useState, useEffect } from 'react';
import { auditLogService } from '@/firebase/services';
import type { AuditLog } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  ClipboardList, 
  Search, 
  Download, 
  User, 
  ShoppingCart, 
  DollarSign,
  Package,
  Settings
} from 'lucide-react';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await auditLogService.getAll();
        setLogs(data);
        setFilteredLogs(data);
      } catch (error) {
        console.error('Error fetching audit logs:', error);
        toast.error('Failed to load audit logs');
      } finally {
        setIsLoading(false);
      }
    };

    fetchLogs();
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const filtered = logs.filter(log =>
      log.adminName.toLowerCase().includes(query.toLowerCase()) ||
      log.action.toLowerCase().includes(query.toLowerCase()) ||
      log.entityType.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredLogs(filtered);
  };

  const handleExport = () => {
    toast.info('Export feature coming soon');
  };

  const getActionIcon = (entityType: string) => {
    switch (entityType) {
      case 'order': return ShoppingCart;
      case 'product': return Package;
      case 'payment': return DollarSign;
      case 'settings': return Settings;
      default: return ClipboardList;
    }
  };

  const getActionColor = (action: string) => {
    if (action.includes('CREATE')) return 'bg-green-100 text-green-800';
    if (action.includes('UPDATE')) return 'bg-blue-100 text-blue-800';
    if (action.includes('DELETE')) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  // Sample logs for demo
  const sampleLogs: AuditLog[] = [
    {
      id: '1',
      adminId: 'admin1',
      adminName: 'Admin User',
      action: 'ORDER_STATUS_UPDATE',
      entityType: 'order',
      entityId: 'order123',
      details: { from: 'pending', to: 'processing' },
      timestamp: { toDate: () => new Date(Date.now() - 1000 * 60 * 30) } as any
    },
    {
      id: '2',
      adminId: 'admin1',
      adminName: 'Admin User',
      action: 'PRODUCT_CREATE',
      entityType: 'product',
      entityId: 'prod456',
      details: { name: 'New Product' },
      timestamp: { toDate: () => new Date(Date.now() - 1000 * 60 * 60) } as any
    },
    {
      id: '3',
      adminId: 'admin1',
      adminName: 'Admin User',
      action: 'USER_SUSPEND',
      entityType: 'user',
      entityId: 'user789',
      details: { reason: 'Violation of terms' },
      timestamp: { toDate: () => new Date(Date.now() - 1000 * 60 * 120) } as any
    },
    {
      id: '4',
      adminId: 'admin1',
      adminName: 'Admin User',
      action: 'SETTINGS_UPDATE',
      entityType: 'settings',
      entityId: 'settings1',
      details: { field: 'deliveryFee', value: 5.99 },
      timestamp: { toDate: () => new Date(Date.now() - 1000 * 60 * 180) } as any
    },
  ];

  const displayLogs = logs.length > 0 ? filteredLogs : sampleLogs;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded w-48 animate-pulse"></div>
        <div className="h-96 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ClipboardList className="w-6 h-6" />
          Audit Logs
        </h1>
        <Button variant="outline" onClick={handleExport}>
          <Download className="w-4 h-4 mr-2" />
          Export Logs
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search logs by admin, action, or entity type..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Logs Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Timestamp</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Admin</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Action</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Entity</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Details</th>
                </tr>
              </thead>
              <tbody>
                {displayLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      No audit logs found
                    </td>
                  </tr>
                ) : (
                  displayLogs.map((log) => {
                    const Icon = getActionIcon(log.entityType);
                    return (
                      <tr key={log.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm text-gray-500">
                          {log.timestamp?.toDate().toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                              <User className="w-4 h-4 text-emerald-600" />
                            </div>
                            <span>{log.adminName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge className={getActionColor(log.action)}>
                            {log.action}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4 text-gray-400" />
                            <span className="capitalize">{log.entityType}</span>
                            <span className="text-gray-400">#{log.entityId.slice(-6)}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Info */}
      <div className="bg-blue-50 p-4 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> Audit logs track all administrative actions for accountability and compliance purposes. 
          Logs are retained for 90 days.
        </p>
      </div>
    </div>
  );
}
