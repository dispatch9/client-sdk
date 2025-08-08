#!/bin/bash

# Load environment variables (ignore comments and empty lines)
if [ -f .env ]; then
    export $(grep -v '^#' .env | grep -v '^$' | xargs)
fi

echo "🌐 Dispatch9 API - Get Clients with cURL"
echo "======================================"
echo ""

# Check if API key is set
if [ -z "$DISPATCH9_API_KEY" ]; then
    echo "❌ Error: DISPATCH9_API_KEY not found in .env file"
    echo "   Please ensure your .env file contains:"
    echo "   DISPATCH9_API_KEY=your-api-key-here"
    echo "   DISPATCH9_BASE_URL=http://localhost:3001"
    exit 1
fi

# Set default base URL if not provided
BASE_URL=${DISPATCH9_BASE_URL:-http://localhost:3001}

echo "🔧 Configuration:"
echo "   API Endpoint: $BASE_URL"
echo "   API Key: ${DISPATCH9_API_KEY:0:15}..."
echo ""

echo "📋 cURL Command:"
echo "==============="
echo "curl -X GET \\"
echo "  '$BASE_URL/v1/clients' \\"
echo "  -H 'X-API-Key: $DISPATCH9_API_KEY' \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -H 'Accept: application/json'"
echo ""

echo "🚀 Executing API Call..."
echo "========================"

# Execute the curl command
response=$(curl -s -w "\nHTTP_STATUS:%{http_code}" \
  -X GET \
  "$BASE_URL/v1/clients" \
  -H "X-API-Key: $DISPATCH9_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json")

# Extract HTTP status and body
http_status=$(echo "$response" | grep "HTTP_STATUS:" | cut -d: -f2)
body=$(echo "$response" | sed '/HTTP_STATUS:/d')

echo "📊 Response:"
echo "============"
echo "HTTP Status: $http_status"
echo ""

if [ "$http_status" = "200" ]; then
    echo "✅ Success! Clients retrieved successfully."
    echo ""
    echo "📄 Response Body:"
    echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
    
    # Parse and display summary
    echo ""
    echo "📈 Summary:"
    client_count=$(echo "$body" | python3 -c "import sys, json; data=json.load(sys.stdin); print(len(data.get('results', [])))" 2>/dev/null || echo "Unable to parse")
    echo "   Total Clients: $client_count"
    
elif [ "$http_status" = "401" ]; then
    echo "❌ Authentication failed (401 Unauthorized)"
    echo "   Check your API key in the .env file"
    echo ""
    echo "Response Body:"
    echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
    
elif [ "$http_status" = "403" ]; then
    echo "❌ Access forbidden (403 Forbidden)"
    echo "   Your API key may not have 'clients.read' permission"
    echo ""
    echo "Response Body:"
    echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
    
elif [ "$http_status" = "000" ]; then
    echo "❌ Connection failed"
    echo "   Is the backend server running at $BASE_URL?"
    echo "   Check your network connection"
    
else
    echo "❌ Request failed with HTTP status: $http_status"
    echo ""
    echo "Response Body:"
    echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
fi

echo ""
echo "🔗 Additional cURL Examples:"
echo "============================"
echo ""
echo "# Get clients with pagination"
echo "curl -X GET '$BASE_URL/v1/clients?page=1&limit=10' \\"
echo "  -H 'X-API-Key: $DISPATCH9_API_KEY'"
echo ""
echo "# Get clients with filtering"
echo "curl -X GET '$BASE_URL/v1/clients?isActive=true' \\"
echo "  -H 'X-API-Key: $DISPATCH9_API_KEY'"
echo ""
echo "# Get specific client by ID"
echo "curl -X GET '$BASE_URL/v1/clients/{client-id}' \\"
echo "  -H 'X-API-Key: $DISPATCH9_API_KEY'"
echo ""
echo "# Create a new client"
echo "curl -X POST '$BASE_URL/v1/clients' \\"
echo "  -H 'X-API-Key: $DISPATCH9_API_KEY' \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{"
echo "    \"name\": \"Test Client\","
echo "    \"email\": \"test@example.com\","
echo "    \"businessType\": \"retail\""
echo "  }'"
echo ""
echo "✨ cURL example completed!" 