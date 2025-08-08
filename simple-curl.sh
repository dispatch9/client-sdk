#!/bin/bash

# Simple one-liner curl example to get clients
# Load API key from .env file
source .env 2>/dev/null || echo "Warning: .env file not found"

echo "🌐 Simple cURL Example - Get Clients"
echo "====================================="
echo ""
echo "Command:"
echo "curl -H 'X-API-Key: $DISPATCH9_API_KEY' http://localhost:3001/v1/clients"
echo ""
echo "Response:"
echo "---------"

curl -s -H "X-API-Key: $DISPATCH9_API_KEY" http://localhost:3001/v1/clients | python3 -m json.tool 