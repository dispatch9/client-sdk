require('dotenv').config();
const Dispatch9Client = require('../src/client');

/**
 * Basic Usage Example
 * Demonstrates the 4 core operations:
 * 1. Create Client
 * 2. Get Clients
 * 3. Create Order
 * 4. Update Order
 */
async function basicUsageExample() {
  console.log('🚀 Dispatch9 SDK - Basic Usage Example\n');

  try {
    // Initialize the SDK
    const dispatch9 = new Dispatch9Client({
      apiKey: process.env.DISPATCH9_API_KEY,
      baseURL: process.env.DISPATCH9_BASE_URL || 'https://api.dispatch9.com',
      debug: true // Enable debug logging
    });

    console.log('✅ SDK initialized successfully\n');

    // ==========================================
    // 1. CREATE CLIENT
    // ==========================================
    
    console.log('📋 Step 1: Creating a new client...');
    
    const newClient = await dispatch9.createClient({
      name: 'Demo Restaurant',
      email: 'demo@restaurant.com',
      businessType: 'restaurant',
      websiteURL: 'https://www.demorestaurant.com',
      taxId: '12-3456789',
      orderSettings: {
        autoAccept: false,
        maxOrdersPerHour: 30,
        preparationTime: 20,
        deliveryRadius: 12.5
      },
      permissions: {
        createOrders: true,
        viewOrders: true,
        modify: false,
        delete: false
      }
    });

    console.log(`✅ Client created successfully!`);
    console.log(`   ID: ${newClient.id}`);
    console.log(`   Name: ${newClient.name}`);
    console.log(`   Email: ${newClient.email}\n`);

    // ==========================================
    // 2. GET CLIENTS
    // ==========================================
    
    console.log('📋 Step 2: Retrieving clients...');
    
    const clients = await dispatch9.getClients({
      businessType: 'restaurant',
      status: 'active',
      limit: 10
    });

    console.log(`✅ Retrieved ${clients.results.length} clients`);
    console.log(`   Total: ${clients.totalResults}`);
    console.log(`   Page: ${clients.page} of ${clients.totalPages}\n`);

    // ==========================================
    // 3. CREATE ORDER
    // ==========================================
    
    console.log('📋 Step 3: Creating a new order...');
    console.log('   Note: In production, you would first create addresses like this:');
    console.log('   POST /v1/addresses with {street, city, state, country} → returns {id}');
    console.log('   Then use the returned address IDs in the order');
    
    const newOrder = await dispatch9.createOrder({
      orderTotal: 45.99,
      client: newClient.id,
      orderCurrency: 'USD',
      hasGoods: true,
      priority: 3,
      items: [
        {
          SKU: 'BURGER001',
          itemName: 'Classic Burger',
          price: 15.99,
          quantity: 2,
          category: 'Main Course',
          description: 'Beef patty with lettuce, tomato, and cheese',
          weight: 0.5,
          weightUnit: 'kg'
        },
        {
          SKU: 'FRIES001',
          itemName: 'French Fries',
          price: 7.99,
          quantity: 2,
          category: 'Side',
          description: 'Crispy golden fries',
          weight: 0.3,
          weightUnit: 'kg'
        }
      ],
      specialInstructions: 'Please keep food hot during delivery',
      customerNotes: 'Customer prefers contactless delivery',
      requiredProof: {
        signature: false,
        photo: true
      }
    });

    console.log(`✅ Order created successfully!`);
    console.log(`   ID: ${newOrder.id}`);
    console.log(`   Total: $${newOrder.orderTotal}`);
    console.log(`   Status: ${newOrder.status}`);
    console.log(`   Items: ${newOrder.items.length} items\n`);

    // ==========================================
    // 4. UPDATE ORDER
    // ==========================================
    
    console.log('📋 Step 4: Updating the order...');
    
    const updatedOrder = await dispatch9.updateOrder(newOrder.id, {
      status: 'confirmed',
      priority: 7,
      specialInstructions: 'URGENT: Customer called - needs delivery ASAP',
      statusNotes: 'Priority increased due to customer request',
      items: [
        {
          SKU: 'BURGER001',
          itemName: 'Classic Burger (Extra Sauce)',
          price: 17.99, // Price updated
          quantity: 2,
          category: 'Main Course',
          description: 'Beef patty with lettuce, tomato, cheese, and extra sauce',
          weight: 0.5,
          weightUnit: 'kg',
          notes: 'Customer requested extra sauce'
        },
        {
          SKU: 'FRIES001',
          itemName: 'French Fries',
          price: 7.99,
          quantity: 2,
          category: 'Side',
          description: 'Crispy golden fries',
          weight: 0.3,
          weightUnit: 'kg'
        },
        {
          SKU: 'DRINK001',
          itemName: 'Soft Drink',
          price: 2.99,
          quantity: 2,
          category: 'Beverage',
          description: 'Cold soft drink',
          weight: 0.5,
          weightUnit: 'kg'
        }
      ]
    });

    console.log(`✅ Order updated successfully!`);
    console.log(`   ID: ${updatedOrder.id}`);
    console.log(`   Status: ${updatedOrder.status}`);
    console.log(`   Priority: ${updatedOrder.priority}`);
    console.log(`   Items: ${updatedOrder.items.length} items`);
    console.log(`   Special Instructions: ${updatedOrder.specialInstructions}\n`);

    console.log('🎉 Basic usage example completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`   ✓ Created client: ${newClient.name}`);
    console.log(`   ✓ Retrieved ${clients.results.length} clients`);
    console.log(`   ✓ Created order: $${newOrder.orderTotal} (${newOrder.status})`);
    console.log(`   ✓ Updated order: ${updatedOrder.status} (priority: ${updatedOrder.priority})`);

  } catch (error) {
    console.error('❌ Error in basic usage example:', error.message);
    
    // Provide helpful troubleshooting information
    if (error.message.includes('Authentication failed')) {
      console.error('\n🔧 Troubleshooting:');
      console.error('   • Check your DISPATCH9_API_KEY in the .env file');
      console.error('   • Ensure the API key is valid and not expired');
    } else if (error.message.includes('Access forbidden')) {
      console.error('\n🔧 Troubleshooting:');
      console.error('   • Your API key may not have the required permissions');
      console.error('   • Required permissions: orders.create, orders.update, clients.create, clients.read');
    } else if (error.message.includes('No response from server')) {
      console.error('\n🔧 Troubleshooting:');
      console.error('   • Check your internet connection');
      console.error('   • Verify the DISPATCH9_BASE_URL is correct');
      console.error('   • Ensure the Dispatch9 server is running');
    }
    
    process.exit(1);
  }
}

// Run the example
if (require.main === module) {
  basicUsageExample();
}

module.exports = basicUsageExample; 