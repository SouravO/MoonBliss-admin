// utils/shiprocket-api.ts

// Base URL for ShipRocket API
const SHIPROCKET_BASE_URL = 'https://apiv2.shiprocket.in/v1/external';

// Interface for ShipRocket credentials
export interface ShipRocketCredentials {
  email: string;
  password: string;
}

// Interface for order data
export interface Order {
  id: number;
  channel_order_id: string;
  customer_name: string;
  status: string;
  created_at: string;
  total: string;
  customer_email: string;
  customer_phone: string;
  products: Array<{
    name: string;
    quantity: number;
    price: string;
  }>;
}

/**
 * Authenticate with ShipRocket API and get token
 */
export async function authenticateShipRocket(credentials: ShipRocketCredentials): Promise<string> {
  try {
    const response = await fetch(`${SHIPROCKET_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password,
      }),
    });

    if (!response.ok) {
      throw new Error(`Authentication failed: ${response.status}`);
    }

    const data = await response.json();
    return data.token;
  } catch (error) {
    console.error('Error authenticating with ShipRocket:', error);
    throw error;
  }
}

/**
 * Make an authenticated API call to ShipRocket
 */
async function makeAuthenticatedRequest(endpoint: string, token: string, options: RequestInit = {}) {
  try {
    const response = await fetch(`${SHIPROCKET_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text(); // Get error response text
      throw new Error(`API request failed: ${response.status} - ${errorText}`);
    }

    return response.json();
  } catch (error) {
    console.error(`Error making request to ${endpoint}:`, error);
    throw error;
  }
}

/**
 * Fetch orders from ShipRocket API
 */
export async function fetchOrders(token: string): Promise<Order[]> {
  try {
    const response = await makeAuthenticatedRequest('/orders', token);

    console.log('Raw API response:', response); // Debug log

    // The response structure from ShipRocket might wrap the orders in a 'data' property
    // or return them directly as an array
    let ordersData = response;

    // Check if the response has a 'data' property containing the orders
    if (response.data && Array.isArray(response.data)) {
      ordersData = response.data;
    }
    // Or if it has an 'orders' property
    else if (response.orders && Array.isArray(response.orders)) {
      ordersData = response.orders;
    }
    // Or if it's already an array
    else if (!Array.isArray(response)) {
      // If it's a single order object, wrap it in an array
      ordersData = [response];
    } else {
      ordersData = response;
    }

    if (!Array.isArray(ordersData)) {
      console.error('Unexpected response format from ShipRocket API:', response);
      throw new Error('Invalid response format from ShipRocket API');
    }

    // Map the orders to our Order interface
    const orders = ordersData.map((order: any) => ({
      id: order.id,
      channel_order_id: order.channel_order_id || order.order_id || order.id,
      customer_name: order.customer_name || 'N/A',
      status: order.status || 'Unknown',
      created_at: order.created_at || order.updated_at || 'N/A',
      total: order.total || '0',
      customer_email: order.customer_email || 'N/A',
      customer_phone: order.customer_phone || 'N/A',
      products: order.products?.map((product: any) => ({
        name: product.name || product.title || 'N/A',
        quantity: product.quantity || product.qty || 1,
        price: product.price || product.selling_price || '0'
      })) || []
    }));

    console.log('Mapped orders:', orders); // Debug log

    return orders;
  } catch (error) {
    console.error('Error fetching orders from ShipRocket:', error);
    throw error;
  }
}

/**
 * Fetch raw orders from ShipRocket API (for database storage)
 */
export async function fetchOrdersRaw(token: string): Promise<any[]> {
  try {
    const response = await makeAuthenticatedRequest('/orders', token);

    console.log('Raw API response for DB:', response); // Debug log

    // The response structure from ShipRocket might wrap the orders in a 'data' property
    // or return them directly as an array
    let ordersData = response;

    // Check if the response has a 'data' property containing the orders
    if (response.data && Array.isArray(response.data)) {
      ordersData = response.data;
    }
    // Or if it has an 'orders' property
    else if (response.orders && Array.isArray(response.orders)) {
      ordersData = response.orders;
    }
    // Or if it's already an array
    else if (!Array.isArray(response)) {
      // If it's a single order object, wrap it in an array
      ordersData = [response];
    } else {
      ordersData = response;
    }

    if (!Array.isArray(ordersData)) {
      console.error('Unexpected response format from ShipRocket API:', response);
      throw new Error('Invalid response format from ShipRocket API');
    }

    console.log('Raw orders for DB:', ordersData); // Debug log

    return ordersData;
  } catch (error) {
    console.error('Error fetching raw orders from ShipRocket:', error);
    throw error;
  }
}

/**
 * Get user profile from ShipRocket API
 */
export async function getUserProfile(token: string) {
  try {
    return await makeAuthenticatedRequest('/courier/account', token);
  } catch (error) {
    console.error('Error fetching user profile from ShipRocket:', error);
    throw error;
  }
}