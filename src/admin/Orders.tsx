import { useState, useEffect } from 'react';
import { orderService } from '@/firebase/services';
import type { Order } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Search, Filter, Eye, Package, Truck, CheckCircle, XCircle } from 'lucide-react';

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<Order['status'] | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const allOrders = await orderService.getAll();
        setOrders(allOrders);
        setFilteredOrders(allOrders);
      } catch (error) {
        console.error('Error fetching orders:', error);
        toast.error('Failed to load orders');
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();

    // Subscribe to real-time updates
    const unsubscribe = orderService.subscribeToAll((updatedOrders) => {
      setOrders(updatedOrders);
      applyFilters(updatedOrders, searchQuery, statusFilter);
    });

    return () => unsubscribe();
  }, []);

  const applyFilters = (ordersList: Order[], query: string, status: string) => {
    let filtered = ordersList;

    if (query) {
      filtered = filtered.filter(order =>
        order.userName.toLowerCase().includes(query.toLowerCase()) ||
        order.id.toLowerCase().includes(query.toLowerCase())
      );
    }

    if (status !== 'all') {
      filtered = filtered.filter(order => order.status === status);
    }

    setFilteredOrders(filtered);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    applyFilters(orders, query, statusFilter);
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status as Order['status'] | 'all');
    applyFilters(orders, searchQuery, status);
  };

  const handleUpdateStatus = async (orderId: string, newStatus: Order['status']) => {
    try {
      await orderService.updateStatus(orderId, newStatus);
      toast.success(`Order status updated to ${newStatus.replace('_', ' ')}`);
    } catch (error) {
      toast.error('Failed to update order status');
    }
  };

  const getStatusColor = (status: Order['status']) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      in_transit: 'bg-purple-100 text-purple-800',
      ready_for_pickup: 'bg-emerald-100 text-emerald-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPaymentStatusColor = (status: Order['paymentStatus']) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      refunded: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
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
        <h1 className="text-2xl font-bold">Orders</h1>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span>Total: {orders.length}</span>
          <span>|</span>
          <span>Pending: {orders.filter(o => o.status === 'pending').length}</span>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search orders..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={handleStatusFilter}>
              <SelectTrigger className="w-40">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="in_transit">In Transit</SelectItem>
                <SelectItem value="ready_for_pickup">Ready for Pickup</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Order ID</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Customer</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Items</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Total</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Payment</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-500">
                      No orders found
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium">#{order.id.slice(-8).toUpperCase()}</td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium">{order.userName}</p>
                          <p className="text-sm text-gray-500">{order.userEmail}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {order.createdAt?.toDate().toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">{order.items.length}</td>
                      <td className="py-3 px-4 font-bold">${order.total.toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                            {order.paymentMethod === 'cash_on_delivery' ? 'COD' : 'Online'}
                          </Badge>
                          <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                            {order.paymentStatus}
                          </Badge>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge className={getStatusColor(order.status)}>
                          {order.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => setSelectedOrder(order)}>
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Order Details #{order.id.slice(-8).toUpperCase()}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-sm text-gray-500">Customer</p>
                                    <p className="font-medium">{order.userName}</p>
                                    <p className="text-sm">{order.userEmail}</p>
                                    <p className="text-sm">{order.userPhone}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Order Date</p>
                                    <p>{order.createdAt?.toDate().toLocaleString()}</p>
                                    <p className="text-sm text-gray-500 mt-2">Pickup Date</p>
                                    <p>{order.pickupDate?.toDate().toLocaleDateString()}</p>
                                  </div>
                                </div>

                                <div>
                                  <p className="text-sm text-gray-500 mb-2">Items</p>
                                  <div className="border rounded-lg">
                                    {order.items.map((item, idx) => (
                                      <div key={idx} className="flex justify-between p-3 border-b last:border-0">
                                        <div className="flex items-center gap-3">
                                          <img src={item.image} alt={item.name} className="w-10 h-10 object-cover rounded" />
                                          <div>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                                          </div>
                                        </div>
                                        <p className="font-medium">${(item.price * item.quantity).toFixed(2)}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <div className="flex justify-between items-center pt-4 border-t">
                                  <div>
                                    <p className="text-sm text-gray-500">Total</p>
                                    <p className="text-2xl font-bold text-emerald-600">${order.total.toFixed(2)}</p>
                                  </div>
                                  <div className="flex gap-2">
                                    {order.status !== 'completed' && order.status !== 'cancelled' && (
                                      <>
                                        <Button
                                          size="sm"
                                          onClick={() => handleUpdateStatus(order.id, 'processing')}
                                          disabled={order.status === 'processing'}
                                        >
                                          <Package className="w-4 h-4 mr-1" />
                                          Process
                                        </Button>
                                        <Button
                                          size="sm"
                                          onClick={() => handleUpdateStatus(order.id, 'in_transit')}
                                          disabled={order.status === 'in_transit'}
                                        >
                                          <Truck className="w-4 h-4 mr-1" />
                                          Ship
                                        </Button>
                                        <Button
                                          size="sm"
                                          onClick={() => handleUpdateStatus(order.id, 'ready_for_pickup')}
                                          disabled={order.status === 'ready_for_pickup'}
                                        >
                                          <CheckCircle className="w-4 h-4 mr-1" />
                                          Ready
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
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
