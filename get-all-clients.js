require('dotenv').config();
const Dispatch9Client = require('./src/client');

async function getAllClients() {
  console.log('📋 Dispatch9 SDK - Get All Clients\n');

  try {
    // Initialize the SDK client
    const dispatch9 = new Dispatch9Client({
      apiKey: process.env.DISPATCH9_API_KEY,
      baseURL: process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'
    });

    console.log('🔄 Connecting to Dispatch9 API...');
    console.log(`   API Endpoint: ${process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'}`);
    console.log(`   API Key: ${process.env.DISPATCH9_API_KEY ? process.env.DISPATCH9_API_KEY.substring(0, 15) + '...' : 'Not set'}\n`);

    // Get all clients
    console.log('📞 Fetching all clients...');
    const response = await dispatch9.getClients();
    
    console.log('✅ Successfully retrieved clients!\n');
    
    // Display results
    if (response.results && response.results.length > 0) {
      console.log(`📊 Found ${response.results.length} client(s):\n`);
      
      response.results.forEach((client, index) => {
        console.log(`${index + 1}. Client Details:`);
        console.log(`   📧 Email: ${client.email || 'N/A'}`);
        console.log(`   👤 Name: ${client.firstName || 'N/A'} ${client.lastName || 'N/A'}`);
        console.log(`   🏢 Company: ${client.companyName || 'N/A'}`);
        console.log(`   📱 Phone: ${client.phoneNumber || 'N/A'}`);
        console.log(`   🆔 Client ID: ${client._id}`);
        console.log(`   📅 Created: ${client.createdAt ? new Date(client.createdAt).toLocaleDateString() : 'N/A'}`);
        console.log(`   ✅ Active: ${client.isActive !== false ? 'Yes' : 'No'}`);
        
        if (client.addresses && client.addresses.length > 0) {
          console.log(`   🏠 Addresses (${client.addresses.length}):`);
          client.addresses.forEach((address, addrIndex) => {
            console.log(`      ${addrIndex + 1}. ${address.street || ''} ${address.city || ''} ${address.state || ''} ${address.zipCode || ''}`);
          });
        }
        
        console.log(); // Empty line between clients
      });
      
      // Summary
      console.log('📈 Summary:');
      console.log(`   Total Clients: ${response.results.length}`);
      console.log(`   Active Clients: ${response.results.filter(c => c.isActive !== false).length}`);
      console.log(`   Clients with Addresses: ${response.results.filter(c => c.addresses && c.addresses.length > 0).length}`);
      
    } else {
      console.log('📭 No clients found in your organization.');
      console.log('   This could mean:');
      console.log('   • No clients have been created yet');
      console.log('   • Your API key doesn\'t have access to client data');
      console.log('   • You\'re connected to the wrong database/organization');
    }

    console.log('\n✨ Client retrieval completed successfully!');

  } catch (error) {
    console.error('❌ Error retrieving clients:');
    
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
    console.error('   3. Check that your API key has "clients.read" permission');
    console.error('   4. Confirm you\'re connecting to the correct API endpoint');
    
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  getAllClients();
}

module.exports = getAllClients; 