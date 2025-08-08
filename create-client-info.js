require('dotenv').config();
const Dispatch9Client = require('./src/client');

async function checkClientCreationPermission() {
  console.log('👤 Dispatch9 SDK - Client Creation Information\n');

  try {
    // Initialize the SDK client
    const dispatch9 = new Dispatch9Client({
      apiKey: process.env.DISPATCH9_API_KEY,
      baseURL: process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'
    });

    console.log('🔄 Connecting to Dispatch9 API...');
    console.log(`   API Endpoint: ${process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'}`);
    console.log(`   API Key: ${process.env.DISPATCH9_API_KEY ? process.env.DISPATCH9_API_KEY.substring(0, 15) + '...' : 'Not set'}\n`);

    // Test client creation with minimal data to check permission
    console.log('🔍 Checking client creation permissions...');
    
    const testClientData = {
      name: 'Permission Test Client',
      email: 'test@permission-check.com'
    };

    try {
      await dispatch9.createClient(testClientData);
      console.log('✅ SUCCESS: Your API key has client creation permissions!\n');
      
      console.log('🎉 You can create clients using this API key.');
      console.log('   Use the create-client.js script to create clients programmatically.');
      
    } catch (error) {
      if (error.message && error.message.includes('Insufficient permissions')) {
        console.log('⚠️  PERMISSION LIMITATION: API keys cannot create clients\n');
        
        console.log('📋 Why API Keys Cannot Create Clients:');
        console.log('   • Client creation is a high-privilege operation');
        console.log('   • It affects billing and organizational structure');
        console.log('   • Reserved for authenticated users with proper roles\n');
        
        console.log('🔧 Alternative Ways to Create Clients:\n');
        
        console.log('1. 🖥️  **Web Dashboard**');
        console.log('   • Log into your Dispatch9 dashboard');
        console.log('   • Navigate to Clients section');
        console.log('   • Click "Add New Client"');
        console.log('   • Fill in client details and save\n');
        
        console.log('2. 🔑 **User Authentication (JWT)**');
        console.log('   • Use username/password authentication instead of API key');
        console.log('   • Authenticate as a user with admin/manager role');
        console.log('   • Use the JWT token for client creation\n');
        
        console.log('3. 📞 **Contact Administrator**');
        console.log('   • Ask your organization administrator');
        console.log('   • Request client creation through proper channels');
        console.log('   • Or request elevated API key permissions\n');
        
        console.log('✅ **What Your API Key CAN Do:**');
        console.log('   ✓ Read existing clients (clients.read)');
        console.log('   ✓ Create orders (orders.create)');
        console.log('   ✓ Read orders (orders.read)');
        console.log('   ✓ Update orders (orders.update)');
        console.log('   ✓ Read workers (workers.read)');
        console.log('   ✓ And many other read/update operations\n');
        
        console.log('📚 **Recommended Workflow:**');
        console.log('   1. Create clients via web dashboard or admin user');
        console.log('   2. Use API key to create orders for existing clients');
        console.log('   3. Use API key for order management and tracking');
        console.log('   4. Use API key for reading client data\n');
        
        console.log('🔍 **Sample Code for Working with Existing Clients:**');
        console.log(`
const dispatch9 = new Dispatch9Client({
  apiKey: '${process.env.DISPATCH9_API_KEY ? process.env.DISPATCH9_API_KEY.substring(0, 15) + '...' : 'your-api-key'}',
  baseURL: '${process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'}'
});

// Get all clients (this works!)
const clients = await dispatch9.getClients();
console.log('Clients:', clients);

// Create order for existing client (this works!)
const order = await dispatch9.createOrder({
  client: 'client-id-here',
  items: [{ name: 'Package', quantity: 1 }],
  pickupAddress: 'pickup-address-id',
  deliveryAddress: 'delivery-address-id'
});
`);
        
      } else {
        throw error; // Re-throw if it's not a permission error
      }
    }

  } catch (error) {
    if (error.message && error.message.includes('Insufficient permissions')) {
      // Already handled above
      return;
    }
    
    console.error('❌ Error checking permissions:');
    
    if (error.response) {
      console.error(`   HTTP ${error.response.status}: ${error.response.statusText}`);
      if (error.response.data) {
        console.error(`   Details: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    } else if (error.code === 'ECONNREFUSED') {
      console.error('   Connection refused - is the backend server running?');
      console.error(`   Check if server is running at: ${process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'}`);
    } else {
      console.error(`   ${error.message}`);
    }
    
    console.error('\n🔧 Troubleshooting:');
    console.error('   1. Ensure your .env file has the correct DISPATCH9_API_KEY');
    console.error('   2. Verify the backend server is running');
    console.error('   3. Check your network connection');
  }
}

// Run the script
if (require.main === module) {
  checkClientCreationPermission();
}

module.exports = checkClientCreationPermission; 