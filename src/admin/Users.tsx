import { useState, useEffect } from 'react';
import { userService } from '@/firebase/services';
import type { User } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Search, UserX, UserCheck, Eye, ShoppingBag, DollarSign } from 'lucide-react';

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const allUsers = await userService.getAll();
      setUsers(allUsers);
      setFilteredUsers(allUsers);
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const filtered = users.filter(user =>
      user.name.toLowerCase().includes(query.toLowerCase()) ||
      user.email.toLowerCase().includes(query.toLowerCase()) ||
      user.phone.includes(query)
    );
    setFilteredUsers(filtered);
  };

  const handleSuspend = async (userId: string) => {
    try {
      await userService.suspend(userId);
      toast.success('User suspended');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to suspend user');
    }
  };

  const handleReactivate = async (userId: string) => {
    try {
      await userService.reactivate(userId);
      toast.success('User reactivated');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to reactivate user');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded w-48 animate-pulse"></div>
        <div className="h-64 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Users</h1>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>Total: {users.length}</span>
          <span>|</span>
          <span>Active: {users.filter(u => !u.isSuspended).length}</span>
          <span>|</span>
          <span>Suspended: {users.filter(u => u.isSuspended).length}</span>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search users by name, email, or phone..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">User</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Contact</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Orders</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Total Spent</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      No users found
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                            <span className="font-semibold text-emerald-600">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-sm text-gray-500">
                              Joined {user.createdAt?.toDate().toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-sm">{user.email}</p>
                        <p className="text-sm text-gray-500">{user.phone}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          <ShoppingBag className="w-4 h-4 text-gray-400" />
                          {user.ordersCount}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4 text-gray-400" />
                          {user.totalSpend.toFixed(2)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge className={user.isSuspended ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>
                          {user.isSuspended ? 'Suspended' : 'Active'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => setSelectedUser(user)}>
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>User Details</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                                    <span className="text-2xl font-semibold text-emerald-600">
                                      {user.name.charAt(0).toUpperCase()}
                                    </span>
                                  </div>
                                  <div>
                                    <h3 className="font-semibold text-lg">{user.name}</h3>
                                    <p className="text-gray-500">{user.email}</p>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                                  <div>
                                    <p className="text-sm text-gray-500">Phone</p>
                                    <p>{user.phone}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Member Since</p>
                                    <p>{user.createdAt?.toDate().toLocaleDateString()}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Total Orders</p>
                                    <p className="font-semibold">{user.ordersCount}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Total Spent</p>
                                    <p className="font-semibold text-emerald-600">${user.totalSpend.toFixed(2)}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Last Activity</p>
                                    <p>{user.lastActivity?.toDate().toLocaleDateString()}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Status</p>
                                    <Badge className={user.isSuspended ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>
                                      {user.isSuspended ? 'Suspended' : 'Active'}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                          {user.isSuspended ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReactivate(user.id)}
                            >
                              <UserCheck className="w-4 h-4 mr-1" />
                              Reactivate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleSuspend(user.id)}
                            >
                              <UserX className="w-4 h-4 mr-1" />
                              Suspend
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
