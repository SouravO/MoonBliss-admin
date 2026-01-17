import { supabase } from '@/lib/supabase';
import { Order } from '@/utils/shiprocket-api';

// Define the type for the database record
export interface DbOrder {
  id: number; // This will be the Supabase row ID
  shiprocket_id: number; // The original ShipRocket order ID
  channel_id: number;
  channel_order_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address: string;
  customer_address_2: string;
  customer_city: string;
  customer_state: string;
  customer_pincode: string;
  customer_country: string;
  status: string;
  status_code: number;
  total: number;
  tax: number;
  created_at: string;
  updated_at: string;
  payment_method: string;
  is_cod: boolean;
  products: Array<any>; // Using any for now to match the complex product structure
  shipments: Array<any>; // Using any for now to match the complex shipment structure
  synced_at: string; // Timestamp when it was synced
}

/**
 * Save orders to Supabase database
 */
export async function saveOrdersToDatabase(orders: any[]): Promise<void> {
  try {
    // Filter out orders that don't have a valid ID
    const validOrders = orders.filter(order => order.id);

    if (validOrders.length !== orders.length) {
      console.warn(`Filtered out ${orders.length - validOrders.length} orders with missing IDs`);
    }

    if (validOrders.length === 0) {
      console.log('No valid orders to save');
      return;
    }

    // Prepare the data for insertion using exact ShipRocket field names
    const ordersToInsert = validOrders.map(order => ({
      shiprocket_id: order.id,
      channel_id: order.channel_id || null,
      channel_order_id: order.channel_order_id || null,
      customer_name: order.customer_name || '',
      customer_email: order.customer_email || '',
      customer_phone: order.customer_phone || '',
      customer_address: order.customer_address || '',
      customer_address_2: order.customer_address_2 || '',
      customer_city: order.customer_city || '',
      customer_state: order.customer_state || '',
      customer_pincode: order.customer_pincode || '',
      customer_country: order.customer_country || '',
      status: order.status || '',
      status_code: order.status_code || null,
      total: parseFloat(order.total) || 0,
      tax: parseFloat(order.tax) || 0,
      created_at: parseShipRocketDate(order.created_at),
      updated_at: parseShipRocketDate(order.updated_at),
      payment_method: order.payment_method || '',
      is_cod: order.cod === 1 || order.payment_method?.toLowerCase().includes('cod') || false,
      products: order.products || [],
      shipments: order.shipments || [],
      synced_at: new Date().toISOString()
    }));

    // Clear existing orders before inserting new ones to avoid conflicts
    // (This is optional - you might want to keep historical data)
    // await supabase.from('orders').delete().match({});

    // Insert the orders into the 'orders' table
    const { error } = await supabase
      .from('orders')
      .insert(ordersToInsert)
      .select();

    if (error) {
      console.error('Error saving orders to database:', error);
      // Check if it's a duplicate key error
      if (error.code === '23505') { // PostgreSQL unique violation code
        console.log('Duplicate key detected, attempting to update instead...');
        // If it's a duplicate key error, we'll try to update the records
        // For now, let's just warn the user
        throw new Error(`Duplicate order IDs detected. Please clear the database first or use update functionality: ${error.message}`);
      }
      throw new Error(`Failed to save orders to database: ${error.message}`);
    }

    console.log(`Successfully saved ${ordersToInsert.length} orders to database`);
  } catch (error) {
    console.error('Error in saveOrdersToDatabase:', error);
    throw error;
  }
}

/**
 * Parse ShipRocket date format to ISO string
 */
function parseShipRocketDate(dateStr: string): string {
  if (!dateStr) return new Date().toISOString();

  // ShipRocket date format: "DD MMM YYYY, HH:MM A" or similar
  // Example: "17 Jan 2026, 03:32 PM"
  try {
    // Try to parse the date string
    const parsedDate = new Date(dateStr);
    if (isNaN(parsedDate.getTime())) {
      // If parsing fails, return current date
      return new Date().toISOString();
    }
    return parsedDate.toISOString();
  } catch (e) {
    console.warn('Could not parse date:', dateStr, e);
    return new Date().toISOString();
  }
}

/**
 * Fetch orders from Supabase database
 */
export async function fetchOrdersFromDatabase(): Promise<DbOrder[]> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false }); // Order by creation date, newest first

    if (error) {
      console.error('Error fetching orders from database:', error);
      throw new Error(`Failed to fetch orders from database: ${error.message}`);
    }

    // Map the database fields to the DbOrder interface
    const mappedOrders = data?.map(row => ({
      id: row.id,
      shiprocket_id: row.shiprocket_id,
      channel_id: row.channel_id,
      channel_order_id: row.channel_order_id,
      customer_name: row.customer_name,
      customer_email: row.customer_email,
      customer_phone: row.customer_phone,
      customer_address: row.customer_address,
      customer_address_2: row.customer_address_2,
      customer_city: row.customer_city,
      customer_state: row.customer_state,
      customer_pincode: row.customer_pincode,
      customer_country: row.customer_country,
      status: row.status,
      status_code: row.status_code,
      total: row.total,
      tax: row.tax,
      created_at: row.created_at,
      updated_at: row.updated_at,
      payment_method: row.payment_method,
      is_cod: row.is_cod,
      products: row.products,
      shipments: row.shipments,
      synced_at: row.synced_at
    })) || [];

    return mappedOrders;
  } catch (error) {
    console.error('Error in fetchOrdersFromDatabase:', error);
    throw error;
  }
}

/**
 * Sync orders from ShipRocket to Supabase database
 */
export async function syncOrdersWithDatabase(token: string): Promise<DbOrder[]> {
  try {
    // Fetch orders from ShipRocket API
    const shiprocketOrders = await import('@/utils/shiprocket-api').then(mod => mod.fetchOrdersRaw(token));

    console.log(`Fetched ${shiprocketOrders.length} orders from ShipRocket API`);

    // Save orders to database
    await saveOrdersToDatabase(shiprocketOrders);

    // Return the saved orders from database
    return await fetchOrdersFromDatabase();
  } catch (error) {
    console.error('Error in syncOrdersWithDatabase:', error);
    throw error;
  }
}

/**
 * Delete all orders from the database (for cleanup purposes)
 */
export async function clearOrdersFromDatabase(): Promise<void> {
  try {
    const { error } = await supabase
      .from('orders')
      .delete()
      .match({}); // Delete all records

    if (error) {
      console.error('Error clearing orders from database:', error);
      throw new Error(`Failed to clear orders from database: ${error.message}`);
    }

    console.log('Successfully cleared all orders from database');
  } catch (error) {
    console.error('Error in clearOrdersFromDatabase:', error);
    throw error;
  }
}