'use client';

import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';
import ProtectedLayout from './protected-layout';
import Link from 'next/link';
import { syncOrdersWithDatabase, fetchOrdersFromDatabase } from '../services/orderService';

// Define the order type
interface Order {
  id: number;
  channel_order_id: string;
  customer_name: string;
  status: string;
  created_at: string;
  total: string;
  customer_email: string;
  customer_phone: string;
  products: Array<any>; // Using any to match the complex product structure from ShipRocket
}

export default function Home() {
  const { logout, shiprocketCredentials } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
  });

  const syncOrders = async () => {
    setLoading(true);
    try {
      // Get the JWT token from localStorage
      const token = localStorage.getItem('shiprocketToken');

      if (!token) {
        throw new Error('No authentication token found');
      }

      console.log('Syncing orders with token:', token.substring(0, 10) + '...'); // Log first 10 chars for debugging

      // Sync orders from ShipRocket to database and get updated list
      const syncedOrders = await syncOrdersWithDatabase(token);
      console.log('Synced orders from database:', syncedOrders); // Debug log

      // Convert DbOrder to Order for display
      const displayOrders = syncedOrders.map(dbOrder => ({
        id: dbOrder.shiprocket_id,
        channel_order_id: dbOrder.channel_order_id,
        customer_name: dbOrder.customer_name,
        status: dbOrder.status,
        created_at: dbOrder.created_at,
        total: dbOrder.total?.toString() || '0',
        customer_email: dbOrder.customer_email,
        customer_phone: dbOrder.customer_phone,
        products: dbOrder.products || []
      }));

      setOrders(displayOrders);

      // Calculate stats
      const total = displayOrders.length;
      const completed = displayOrders.filter(order => order.status.toLowerCase().includes('delivered') || order.status.toLowerCase().includes('completed')).length;
      const pending = displayOrders.filter(order =>
        order.status.toLowerCase().includes('pending') ||
        order.status.toLowerCase().includes('processing') ||
        order.status.toLowerCase().includes('new')
      ).length;

      console.log(`Stats - Total: ${total}, Completed: ${completed}, Pending: ${pending}`); // Debug log

      setStats({
        total,
        completed,
        pending
      });
    } catch (error: any) {
      console.error('Error syncing orders:', error);
      alert(`Failed to sync orders: ${error.message || 'Please try again.'}`);
    } finally {
      setLoading(false);
    }
  };

  // Load orders from database on initial page load
  useEffect(() => {
    const loadOrders = async () => {
      setLoading(true);
      try {
        // Try to load orders from the database
        const dbOrders = await fetchOrdersFromDatabase();

        // Convert DbOrder to Order for display
        const displayOrders = dbOrders.map(dbOrder => ({
          id: dbOrder.shiprocket_id,
          channel_order_id: dbOrder.channel_order_id,
          customer_name: dbOrder.customer_name,
          status: dbOrder.status,
          created_at: dbOrder.created_at,
          total: dbOrder.total?.toString() || '0',
          customer_email: dbOrder.customer_email,
          customer_phone: dbOrder.customer_phone,
          products: dbOrder.products || []
        }));

        setOrders(displayOrders);

        // Calculate stats
        const total = displayOrders.length;
        const completed = displayOrders.filter(order => order.status.toLowerCase().includes('delivered') || order.status.toLowerCase().includes('completed')).length;
        const pending = displayOrders.filter(order =>
          order.status.toLowerCase().includes('pending') ||
          order.status.toLowerCase().includes('processing') ||
          order.status.toLowerCase().includes('new')
        ).length;

        setStats({
          total,
          completed,
          pending
        });
      } catch (error) {
        console.error('Error loading orders from database:', error);
        // If loading from DB fails, we'll still have an empty list
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  return (
    <ProtectedLayout>
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black p-4">
        <main className="w-full max-w-6xl bg-white dark:bg-zinc-900 rounded-2xl shadow-xl p-8">
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Welcome, {shiprocketCredentials.email || 'Admin'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={syncOrders}
                disabled={loading}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
              >
                {loading ? 'Syncing...' : 'Sync Orders'}
              </button>
              <button
                onClick={async () => await logout()}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                Logout
              </button>
            </div>
          </header>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">ShipRocket Credentials</h2>
            <div className="bg-gray-50 dark:bg-zinc-800 rounded-lg p-4">
              <p className="text-gray-700 dark:text-gray-300"><span className="font-medium">Email:</span> {shiprocketCredentials.email}</p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">Orders Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
                <h3 className="text-lg font-medium text-blue-800 dark:text-blue-200">Total Orders</h3>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">{stats.total}</p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 border border-green-200 dark:border-green-800">
                <h3 className="text-lg font-medium text-green-800 dark:text-green-200">Completed</h3>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">{stats.completed}</p>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-6 border border-yellow-200 dark:border-yellow-800">
                <h3 className="text-lg font-medium text-yellow-800 dark:text-yellow-200">Pending</h3>
                <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400 mt-2">{stats.pending}</p>
              </div>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">Recent Orders</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-zinc-800">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Order ID
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Customer
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-zinc-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {orders.length > 0 ? (
                    orders.map((order) => (
                      <tr key={order.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          {order.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {order.customer_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            order.status.toLowerCase().includes('delivered') || order.status.toLowerCase().includes('completed')
                              ? 'bg-green-100 text-green-800 dark:bg-green-800/30 dark:text-green-400'
                              : order.status.toLowerCase().includes('pending') || order.status.toLowerCase().includes('processing') || order.status.toLowerCase().includes('new')
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800/30 dark:text-yellow-400'
                                : 'bg-blue-100 text-blue-800 dark:bg-blue-800/30 dark:text-blue-400'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {order.created_at}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          ₹{order.total}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 text-center">
                        No orders found. Click "Sync Orders" to fetch data from ShipRocket.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </ProtectedLayout>
  );
}