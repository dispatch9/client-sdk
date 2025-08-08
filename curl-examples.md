# Dispatch9 API - cURL Examples

This document provides cURL examples for interacting with the Dispatch9 API using API key authentication.

## Prerequisites

Make sure you have:
- A valid API key (format: `dk_xxxxx.xxxxxxxxx`)
- The backend server running (default: `http://localhost:3001`)

## Authentication

All API requests require the `X-API-Key` header:

```bash
-H "X-API-Key: your-api-key-here"
```

## Client Management

### Get All Clients

```bash
curl -X GET 'http://localhost:3001/v1/clients' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d' \
  -H 'Content-Type: application/json'
```

### Get Clients with Pagination

```bash
curl -X GET 'http://localhost:3001/v1/clients?page=1&limit=5' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d'
```

### Get Clients with Filtering

```bash
# Get only active clients
curl -X GET 'http://localhost:3001/v1/clients?isActive=true' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d'

# Filter by business type
curl -X GET 'http://localhost:3001/v1/clients?businessType=retail' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d'
```

### Get Specific Client by ID

```bash
curl -X GET 'http://localhost:3001/v1/clients/6894ec68fcf7a63146c9363f' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d'
```

### Create a New Client

```bash
curl -X POST 'http://localhost:3001/v1/clients' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d' \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "New Test Client",
    "email": "newclient@example.com",
    "businessType": "retail",
    "websiteURL": "https://www.newclient.com",
    "taxId": "12-3456789",
    "webhookURL": "https://www.newclient.com/webhooks/dispatch9",
    "apiConfig": {
      "enabled": true,
      "rateLimit": 1000
    },
    "orderSettings": {
      "autoAccept": false,
      "autoAssign": false,
      "maxOrdersPerHour": 25,
      "preparationTime": 20,
      "deliveryRadius": 15.0
    },
    "permissions": {
      "modify": false,
      "delete": false,
      "createOrders": true,
      "viewOrders": true
    }
  }'
```

### Update a Client

```bash
curl -X PATCH 'http://localhost:3001/v1/clients/6894ec68fcf7a63146c9363f' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d' \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Updated Client Name",
    "websiteURL": "https://www.updated-website.com"
  }'
```

## Order Management

### Get All Orders

```bash
curl -X GET 'http://localhost:3001/v1/orders' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d'
```

### Create a New Order

```bash
curl -X POST 'http://localhost:3001/v1/orders' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d' \
  -H 'Content-Type: application/json' \
  -d '{
    "client": "6894ec68fcf7a63146c9363f",
    "items": [
      {
        "name": "Package Delivery",
        "quantity": 1,
        "weight": 2.5,
        "value": 50.00
      }
    ],
    "pickupAddress": "pickup-address-id-here",
    "deliveryAddress": "delivery-address-id-here",
    "orderTotal": 50.00,
    "deliveryFee": 5.00,
    "specialInstructions": "Handle with care"
  }'
```

## Worker Management

### Get All Workers

```bash
curl -X GET 'http://localhost:3001/v1/workers' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d'
```

## Error Handling

### Common HTTP Status Codes

- **200**: Success
- **401**: Unauthorized (invalid API key)
- **403**: Forbidden (insufficient permissions)
- **404**: Not found
- **400**: Bad request (invalid data)
- **500**: Internal server error

### Example Error Response

```json
{
  "code": 403,
  "message": "Insufficient permissions",
  "stack": "Error: Insufficient permissions..."
}
```

## Tips

1. **Always include Content-Type**: Use `-H 'Content-Type: application/json'` for POST/PATCH requests
2. **Pretty print JSON**: Pipe responses through `| python3 -m json.tool` or `| jq`
3. **Save to file**: Add `> response.json` to save responses
4. **Include response headers**: Add `-i` flag to see response headers
5. **Verbose output**: Add `-v` flag for detailed request/response info

## Example with Pretty Printing

```bash
curl -X GET 'http://localhost:3001/v1/clients' \
  -H 'X-API-Key: dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d' \
  | python3 -m json.tool
```

## Environment Variables

You can use environment variables to avoid hardcoding values:

```bash
# Set environment variables
export DISPATCH9_API_KEY="dk_5tzy5jw65d3.h30nzikzrs6gc6bak56d"
export DISPATCH9_BASE_URL="http://localhost:3001"

# Use in curl commands
curl -X GET "$DISPATCH9_BASE_URL/v1/clients" \
  -H "X-API-Key: $DISPATCH9_API_KEY"
```

## Automation Script

For automated testing, use the provided `curl-get-clients.sh` script:

```bash
# Make executable and run
chmod +x curl-get-clients.sh
./curl-get-clients.sh
```

This script automatically loads your `.env` file and provides detailed output with error handling. 