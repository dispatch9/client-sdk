require('dotenv').config();
const Dispatch9Client = require('./src/client');

async function createClient() {
  console.log('👤 Dispatch9 SDK - Create New Client\n');

  try {
    // Initialize the SDK client
    const dispatch9 = new Dispatch9Client({
      apiKey: process.env.DISPATCH9_API_KEY,
      baseURL: process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'
    });

    console.log('🔄 Connecting to Dispatch9 API...');
    console.log(`   API Endpoint: ${process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'}`);
    console.log(`   API Key: ${process.env.DISPATCH9_API_KEY ? process.env.DISPATCH9_API_KEY.substring(0, 15) + '...' : 'Not set'}\n`);

    // Sample client data - you can modify this or make it dynamic
    const clientData = {
      name: 'Acme Corporation',
      email: 'john.doe@example.com',
      businessType: 'retail',
      websiteURL: 'https://www.acmecorp.com',
      logoURL: 'https://www.acmecorp.com/logo.png',
      taxId: '12-3456789',
      webhookURL: 'https://www.acmecorp.com/webhooks/dispatch9',
      apiConfig: {
        enabled: true,
        rateLimit: 1000
      },
      integrations: [
        {
          platform: 'shopify',
          enabled: true,
          config: {
            storeUrl: 'acme-corp.myshopify.com',
            apiVersion: '2023-10'
          },
          webhookSecret: 'whsec_test123',
          syncOrders: true
        }
      ],
      orderSettings: {
        autoAccept: true,
        autoAssign: false,
        maxOrdersPerHour: 50,
        preparationTime: 15,
        deliveryRadius: 10.0
      },
      permissions: {
        modify: false,
        delete: false,
        createOrders: true,
        viewOrders: true
      },
      authentication: {
        enablePortalAccess: false,
        phone: '+1-555-123-4567',
        password: '',
        firstName: 'John',
        lastName: 'Doe',
        businessName: 'Acme Corporation'
      }
    };

    console.log('📝 Client Data to Create:');
    console.log(`   🏢 Name: ${clientData.name}`);
    console.log(`   📧 Email: ${clientData.email}`);
    console.log(`   🏬 Business Type: ${clientData.businessType}`);
    console.log(`   🌐 Website: ${clientData.websiteURL}`);
    console.log(`   🆔 Tax ID: ${clientData.taxId}`);
    console.log(`   🔗 Webhook: ${clientData.webhookURL}`);
    console.log(`   🔌 Integrations: ${clientData.integrations.length} configured`);
    console.log(`   ⚙️  Order Settings: Auto-accept ${clientData.orderSettings.autoAccept ? 'enabled' : 'disabled'}`);
    console.log(`   🔐 Portal Access: ${clientData.authentication.enablePortalAccess ? 'enabled' : 'disabled'}\n`);

    // Create the client
    console.log('🚀 Creating client...');
    const response = await dispatch9.createClient(clientData);
    
    console.log('✅ Client created successfully!\n');
    
    // Display the created client details
    const client = response.client || response;
    console.log('🎉 New Client Details:');
    console.log(`   🆔 Client ID: ${client._id || client.id}`);
    console.log(`   🏢 Name: ${client.name}`);
    console.log(`   📧 Email: ${client.email}`);
    console.log(`   🏬 Business Type: ${client.businessType || 'Not specified'}`);
    console.log(`   🌐 Website: ${client.websiteURL || 'Not provided'}`);
    console.log(`   🆔 Tax ID: ${client.taxId || 'Not provided'}`);
    console.log(`   ✅ Status: ${client.isActive !== false ? 'Active' : 'Inactive'}`);
    console.log(`   📅 Created: ${client.createdAt ? new Date(client.createdAt).toLocaleString() : 'Just now'}`);
    
    if (client.integrations && client.integrations.length > 0) {
      console.log(`   🔌 Integrations:`);
      client.integrations.forEach((integration, index) => {
        console.log(`      ${index + 1}. ${integration.platform}: ${integration.enabled ? 'enabled' : 'disabled'}`);
      });
    }
    
    if (client.orderSettings) {
      console.log(`   ⚙️  Order Settings:`);
      console.log(`      Auto-accept: ${client.orderSettings.autoAccept ? 'Yes' : 'No'}`);
      console.log(`      Max orders/hour: ${client.orderSettings.maxOrdersPerHour || 'Not set'}`);
    }
    
    if (client.authentication) {
      console.log(`   🔐 Authentication:`);
      console.log(`      Portal access: ${client.authentication.enablePortalAccess ? 'enabled' : 'disabled'}`);
      console.log(`      Contact: ${client.authentication.firstName} ${client.authentication.lastName}`);
    }

    console.log('\n✨ Client creation completed successfully!');
    console.log('\n💡 Next Steps:');
    console.log('   • Use the get-all-clients.js script to view all clients');
    console.log('   • Create orders for this client using the orders API');
    console.log('   • Update client information as needed');

  } catch (error) {
    console.error('❌ Error creating client:');
    
    if (error.response) {
      console.error(`   HTTP ${error.response.status}: ${error.response.statusText}`);
      if (error.response.data) {
        const errorData = error.response.data;
        console.error(`   Details: ${errorData.message || JSON.stringify(errorData, null, 2)}`);
        
        // Handle specific error cases
        if (error.response.status === 400) {
          console.error('\n🔍 Common Issues for 400 Bad Request:');
          console.error('   • Missing required fields (email, firstName, lastName)');
          console.error('   • Invalid email format');
          console.error('   • Duplicate email address');
          console.error('   • Invalid phone number format');
        } else if (error.response.status === 403) {
          console.error('\n🔍 Permission Issue:');
          console.error('   • Your API key may not have "clients.create" permission');
          console.error('   • Contact your administrator to update API key permissions');
        } else if (error.response.status === 409) {
          console.error('\n🔍 Conflict:');
          console.error('   • A client with this email may already exist');
          console.error('   • Try using a different email address');
        }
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
    console.error('   3. Check that your API key has "clients.create" permission');
    console.error('   4. Confirm the client data format is correct');
    console.error('   5. Make sure the email address is unique');
    
    process.exit(1);
  }
}

// Function to create a client with custom data
async function createClientWithData(customData) {
  console.log('👤 Dispatch9 SDK - Create Custom Client\n');

  try {
    const dispatch9 = new Dispatch9Client({
      apiKey: process.env.DISPATCH9_API_KEY,
      baseURL: process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'
    });

    console.log('🚀 Creating custom client...');
    const response = await dispatch9.createClient(customData);
    
    console.log('✅ Custom client created successfully!');
    console.log(`   🆔 Client ID: ${response._id || response.id}`);
    console.log(`   🏢 Name: ${response.name}`);
    console.log(`   📧 Email: ${response.email}`);
    
    return response;
  } catch (error) {
    console.error('❌ Error creating custom client:', error.message);
    throw error;
  }
}

// Run the script
if (require.main === module) {
  createClient();
}

module.exports = { createClient, createClientWithData }; 