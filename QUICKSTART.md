# Quick Start Guide

Get up and running with the Dispatch9 SDK in 5 minutes!

## 🚀 Installation

```bash
npm install @dispatch9/client-sdk
```

## 🔑 Get Your API Key

1. Go to [Dispatch9 Dashboard](https://app.dispatch9.com/settings/api-keys)
2. Click "Create New API Key"
3. Choose permissions (start with "Read-Only SDK Access" for testing)
4. Copy the generated key

## 💻 First API Call

```javascript
const { Dispatch9Client } = require('@dispatch9/client-sdk');

const client = new Dispatch9Client({
  apiKey: 'dk_your_api_key_here',
  baseURL: 'http://localhost:3001' // Use your backend URL
});

async function quickTest() {
  try {
    // Test connection
    const account = await client.ping();
    console.log('✅ Connected to:', account.organization.name);
    
    // Get orders
    const orders = await client.getOrders({ limit: 5 });
    console.log(`📦 Found ${orders.totalResults} orders`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

quickTest();
```

## 🎯 Common Use Cases

### Create a Client

```javascript
const newClient = await client.createClient({
  name: 'My Business',
  email: 'contact@mybusiness.com',
  businessType: 'retail'
});

console.log('Created client:', newClient.id);
```

### Create a Delivery Order

```javascript
// Easy way - creates addresses automatically
const orderResult = await client.createDeliveryOrder({
  client: newClient.id, // Use the client we just created
  orderTotal: 29.99,
  pickupAddress: {
    street: '123 Main St',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94105',
    country: 'US',
    name: 'Store Location'
  },
  deliveryAddress: {
    street: '456 Oak Ave',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94107',
    country: 'US',
    name: 'Customer Home'
  },
  items: [
    {
      SKU: 'PROD-001',
      itemName: 'Sample Product',
      price: 29.99,
      quantity: 1,
      weight: 0.5
    }
  ],
  specialInstructions: 'Handle with care'
});

console.log('Created order:', orderResult.order.id);
console.log('Pickup at:', orderResult.pickupAddress.street);
console.log('Deliver to:', orderResult.deliveryAddress.street);
```

### Track an Order

```javascript
const tracking = await client.trackOrder('order-id-here');
console.log('Order status:', tracking.status);
```

### Get Analytics

```javascript
const stats = await client.getAnalytics({
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-01-31')
});

console.log('Monthly orders:', stats.summary.totalOrders);
```

## 🔧 Environment Setup

Create a `.env` file:

```env
DISPATCH9_API_KEY=dk_your_api_key_here
DISPATCH9_BASE_URL=http://localhost:3001
```

Then use it:

```javascript
require('dotenv').config();

const client = new Dispatch9Client({
  apiKey: process.env.DISPATCH9_API_KEY,
  baseURL: process.env.DISPATCH9_BASE_URL
});
```

## 🎉 You're Ready!

That's it! You're now ready to integrate Dispatch9 into your application.

### Next Steps

- Check out the [full examples](./examples/)
- Read the [complete API documentation](./README.md)
- Join our [community Discord](https://discord.gg/dispatch9) for support

### Need Help?

- 📧 Email: support@dispatch9.com
- 📖 Docs: https://docs.dispatch9.com
- 🐛 Issues: https://github.com/dispatch9/client-sdk/issues 