// app/api/shiprocket/route.ts

import { NextRequest, NextResponse } from 'next/server';

// API route to fetch orders from ShipRocket
export async function GET(request: NextRequest) {
  try {
    // Retrieve JWT token from headers
    const token = request.headers.get('authorization')?.replace('Bearer ', '') ||
                  request.headers.get('x-auth-token');

    if (!token) {
      return NextResponse.json(
        { error: 'Missing authentication token' },
        { status: 401 }
      );
    }

    // In a real implementation, you would make a request to ShipRocket API with the token
    // For now, we'll return mock data
    const mockOrders = [
      {
        id: 1,
        order_id: 'ORD-001',
        customer_name: 'John Doe',
        status: 'Delivered',
        date: '2023-05-15',
      },
      {
        id: 2,
        order_id: 'ORD-002',
        customer_name: 'Jane Smith',
        status: 'Processing',
        date: '2023-05-16',
      },
      {
        id: 3,
        order_id: 'ORD-003',
        customer_name: 'Bob Johnson',
        status: 'Shipped',
        date: '2023-05-17',
      },
    ];

    return NextResponse.json(mockOrders);
  } catch (error) {
    console.error('Error fetching orders from ShipRocket:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders from ShipRocket' },
      { status: 500 }
    );
  }
}

// POST route to authenticate and get token
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // In a real implementation, you would authenticate with ShipRocket API
    // For now, we'll return a mock success response
    // The actual authentication happens in the AuthContext
    return NextResponse.json({
      success: true,
      message: 'Authentication successful',
      token: 'mock-token-for-demo'
    });
  } catch (error) {
    console.error('Error authenticating with ShipRocket:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}