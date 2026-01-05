const axios = require('axios');

/**
 * Dispatch9 API Client
 * Official Node.js SDK for Dispatch9 API
 * 
 * Core Operations:
 * - Create Orders
 * - Update Orders  
 * - Create Clients
 * - Update Clients
 */
class Dispatch9Client {
  /**
   * Create a new Dispatch9 client instance
   * @param {Object} config - Configuration object
   * @param {string} config.apiKey - Your API key (required)
   * @param {string} [config.baseURL='https://api.dispatch9.com'] - Base API URL
   * @param {number} [config.timeout=30000] - Request timeout in milliseconds
   * @param {Object} [config.headers] - Additional headers to send with requests
   * @param {boolean} [config.debug=false] - Enable debug logging
   */
  constructor(config) {
    if (!config || !config.apiKey) {
      throw new Error('API key is required. Get one from your Dispatch9 dashboard.');
    }

    this.config = {
      baseURL: 'https://api.dispatch9.com',
      timeout: 30000,
      debug: false,
      ...config
    };

    // Create axios instance
    this.http = axios.create({
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.config.apiKey,
        'User-Agent': 'Dispatch9-NodeSDK/1.0.0',
        ...this.config.headers
      }
    });

    // Add request interceptor for logging
    this.http.interceptors.request.use(
      (config) => {
        if (this.config.debug) {
          console.log(`[D9 SDK] ${config.method.toUpperCase()} ${config.url}`);
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor for error handling
    this.http.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response) {
          // Server responded with error status
          const { status, data } = error.response;
          const message = data?.message || `HTTP ${status} Error`;
          
          switch (status) {
            case 401:
              throw new Error(`Authentication failed: ${message}. Check your API key.`);
            case 403:
              throw new Error(`Access forbidden: ${message}. Check your permissions.`);
            case 404:
              throw new Error(`Resource not found: ${message}`);
            case 429:
              throw new Error(`Rate limit exceeded: ${message}. Please slow down your requests.`);
            default:
              throw new Error(`API Error (${status}): ${message}`);
          }
        } else if (error.request) {
          // Request was made but no response received
          throw new Error('No response from server. Check your internet connection.');
        } else {
          // Something else happened
          throw new Error(`Request failed: ${error.message}`);
        }
      }
    );
  }

  /**
   * Make a GET request
   * @private
   */
  async _get(endpoint, params = {}) {
    const response = await this.http.get(endpoint, { params });
    return response.data;
  }

  /**
   * Make a POST request
   * @private
   */
  async _post(endpoint, data = {}) {
    const response = await this.http.post(endpoint, data);
    return response.data;
  }

  /**
   * Make a PATCH request
   * @private
   */
  async _patch(endpoint, data = {}) {
    const response = await this.http.patch(endpoint, data);
    return response.data;
  }

  // ==========================================
  // ORDER MANAGEMENT
  // ==========================================

  /**
   * Create a new order
   * @param {Object} orderData - Order data
   * 
   * REQUIRED FIELDS:
   * @param {number} orderData.orderTotal - Total order amount (required, min: 0)
   * @param {string} orderData.client - Client ID (required, must be valid ObjectId)
   * 
   * OPTIONAL FIELDS:
   * @param {string} [orderData.orderNumber] - Custom order number
   * @param {string} [orderData.orderCurrency='USD'] - Order currency
   * @param {boolean} [orderData.isPaid=false] - Payment status
   * @param {boolean} [orderData.hasTransportables=false] - Order contains transportables (items/people)
   * @param {boolean} [orderData.hasServices=false] - Order contains services
   * @param {number} [orderData.priority=0] - Order priority (0-10)
   * @param {boolean} [orderData.autoAssign=false] - Auto-assign to workers
   * @param {string} [orderData.manualAssignWorker] - Worker ID for manual assignment (ObjectId)
   * @param {string} [orderData.status='created'] - Order status (created, assigned, in_progress, completed, failed, partially_completed)
   * @param {number} [orderData.completeAfter=0] - Earliest completion timestamp
   * @param {number} [orderData.completeBefore=0] - Latest completion timestamp
   * @param {string} [orderData.pickupLocation] - Pickup address ID (ObjectId - must be created first via address API)
   * @param {string} [orderData.deliveryLocation] - Delivery address ID (ObjectId - must be created first via address API)
   * @param {string} [orderData.serviceLocation] - Service address ID (ObjectId - must be created first via address API, required if hasServices=true)
   * @param {string} [orderData.specialInstructions] - Special delivery instructions
   * @param {string} [orderData.customerNotes] - Customer notes
   * @param {Object} [orderData.metadata] - Additional metadata
   * @param {boolean} [orderData.isRecurring=false] - Is this a recurring order
   * @param {Object} [orderData.recurringSettings] - Recurring settings (required if isRecurring=true)
   * @param {Object} [orderData.requiredProof] - Proof of delivery requirements
   * @param {boolean} [orderData.requiredProof.signature=false] - Require signature
   * @param {boolean} [orderData.requiredProof.photo=false] - Require photo
   * 
   * CONDITIONAL REQUIRED FIELDS:
   * @param {Array} [orderData.transportables] - Transportables array (required if hasTransportables=true)
   * @param {Array} [orderData.services] - Services array (required if hasServices=true)  
   * 
   * TRANSPORTABLE SCHEMA (when hasTransportables=true):
   * @param {string} orderData.transportables[].inventoryItem - Inventory item ID (required, must be valid ObjectId)
   * @param {number} [orderData.transportables[].quantity=1] - Quantity (min: 1)
   * @param {number} [orderData.transportables[].customPrice] - Override price for this specific order (optional)
   * @param {string} [orderData.transportables[].specialInstructions] - Special instructions for this transportable
   * @param {string} [orderData.transportables[].notes] - Additional notes for this transportable
   * 
   * SERVICE SCHEMA (when hasServices=true):
   * @param {string} orderData.services[].inventoryItem - Inventory service ID (required, must be valid ObjectId)
   * @param {number} [orderData.services[].quantity=1] - Quantity of the service
   * @param {number} [orderData.services[].customPrice] - Override default price for this service
   * @param {string} [orderData.services[].specialInstructions] - Special instructions for this service
   * @param {string} [orderData.services[].notes] - Additional notes about the service
   * 
   * @returns {Promise<Object>} Created order
   */
  async createOrder(orderData) {
    // Validate required fields
    if (!orderData) throw new Error('Order data is required');
    if (typeof orderData.orderTotal === 'undefined' || orderData.orderTotal < 0) {
      throw new Error('orderTotal is required and must be >= 0');
    }
    if (!orderData.client) throw new Error('client ID is required');
    
    // Align with backend: order must have content (transportables or services)
    if (!orderData.hasTransportables && !orderData.hasServices) {
      throw new Error('Order must have at least transportables or services');
    }

    // Validate conditional requirements
    if (orderData.hasTransportables && (!orderData.transportables || !Array.isArray(orderData.transportables) || orderData.transportables.length === 0)) {
      throw new Error('transportables array is required when hasTransportables=true');
    }
    if (orderData.hasServices && (!orderData.services || !Array.isArray(orderData.services) || orderData.services.length === 0)) {
      throw new Error('services array is required when hasServices=true');
    }
    if (orderData.hasServices && !orderData.serviceLocation) {
      throw new Error('serviceLocation is required when hasServices=true');
    }
    // When only transportables are present, require either pickup or delivery location
    if (orderData.hasTransportables && !orderData.hasServices) {
      if (!orderData.pickupLocation && !orderData.deliveryLocation) {
        throw new Error('Either pickupLocation or deliveryLocation is required when hasTransportables=true');
      }
    }
    if (orderData.isRecurring && !orderData.recurringSettings) {
      throw new Error('recurringSettings is required when isRecurring=true');
    }
    
    // Validate transportables if provided
    if (orderData.transportables && Array.isArray(orderData.transportables)) {
      orderData.transportables.forEach((transportable, index) => {
        if (!transportable.inventoryItem) throw new Error(`transportables[${index}].inventoryItem is required`);
        if (!/^[0-9a-fA-F]{24}$/.test(transportable.inventoryItem)) {
          throw new Error(`transportables[${index}].inventoryItem must be a valid ObjectId (24 character hex string)`);
        }
        if (transportable.quantity !== undefined && (transportable.quantity < 1 || !Number.isInteger(transportable.quantity))) {
          throw new Error(`transportables[${index}].quantity must be a positive integer`);
        }
        if (transportable.customPrice !== undefined && transportable.customPrice < 0) {
          throw new Error(`transportables[${index}].customPrice must be >= 0`);
        }
      });
    }
    
    // Validate services if provided
    if (orderData.services && Array.isArray(orderData.services)) {
      orderData.services.forEach((service, index) => {
        if (!service.inventoryItem) throw new Error(`services[${index}].inventoryItem is required`);
        if (!/^[0-9a-fA-F]{24}$/.test(service.inventoryItem)) {
          throw new Error(`services[${index}].inventoryItem must be a valid ObjectId (24 character hex string)`);
        }
        if (service.quantity !== undefined && (service.quantity < 1 || !Number.isInteger(service.quantity))) {
          throw new Error(`services[${index}].quantity must be a positive integer`);
        }
        if (service.customPrice !== undefined && service.customPrice < 0) {
          throw new Error(`services[${index}].customPrice must be >= 0`);
        }
      });
    }
    
    return this._post('/v1/orders', orderData);
  }

  /**
   * Update an existing order
   * @param {string} orderId - Order ID (required, must be valid ObjectId)
   * @param {Object} updateData - Data to update (at least one field required)
   * 
   * ALL FIELDS ARE OPTIONAL (but at least one must be provided):
   * @param {string} [updateData.orderNumber] - Custom order number
   * @param {boolean} [updateData.hasTransportables] - Order contains transportables (items/people)
   * @param {boolean} [updateData.hasServices] - Order contains services
   * @param {number} [updateData.priority] - Order priority (0-10)
   * @param {boolean} [updateData.autoAssign] - Auto-assign to workers
   * @param {string} [updateData.status] - Order status (created, confirmed, in_progress, completed, cancelled, partially_completed)
   * @param {Array} [updateData.transportables] - Transportables array (follows same schema as createOrder)
   * @param {Array} [updateData.services] - Services array
   * @param {string} [updateData.pickupLocation] - Pickup address ID (ObjectId - must be created first via address API)
   * @param {string} [updateData.deliveryLocation] - Delivery address ID (ObjectId - must be created first via address API)
   * @param {string} [updateData.serviceLocation] - Service address ID (ObjectId - must be created first via address API)
   * @param {string} [updateData.specialInstructions] - Special delivery instructions
   * @param {string} [updateData.customerNotes] - Customer notes
   * @param {string} [updateData.statusNotes] - Status notes
   * @param {Object} [updateData.metadata] - Additional metadata
   * @param {boolean} [updateData.isRecurring] - Is this a recurring order
   * @param {Object} [updateData.recurringSettings] - Recurring settings
   * 
   * TRANSPORTABLE SCHEMA (when updating transportables):
   * @param {string} updateData.transportables[].inventoryItem - Inventory item ID (required, must be valid ObjectId)
   * @param {number} [updateData.transportables[].quantity=1] - Quantity (min: 1)
   * @param {number} [updateData.transportables[].customPrice] - Override price for this specific order (optional)
   * @param {string} [updateData.transportables[].specialInstructions] - Special instructions for this transportable
   * @param {string} [updateData.transportables[].notes] - Additional notes for this transportable
   * 
   * SERVICE SCHEMA (when updating services):
   * @param {string} updateData.services[].inventoryItem - Inventory service ID (required, must be valid ObjectId)
   * @param {number} [updateData.services[].quantity=1] - Quantity of the service
   * @param {number} [updateData.services[].customPrice] - Override default price for this service
   * @param {string} [updateData.services[].specialInstructions] - Special instructions for this service
   * @param {string} [updateData.services[].notes] - Additional notes about the service
   * 
   * @returns {Promise<Object>} Updated order
   */
  async updateOrder(orderId, updateData) {
    // Validate required parameters
    if (!orderId) throw new Error('orderId is required');
    if (!updateData || Object.keys(updateData).length === 0) {
      throw new Error('updateData is required and must contain at least one field to update');
    }
    
    // Validate priority if provided
    if (typeof updateData.priority !== 'undefined' && (updateData.priority < 0 || updateData.priority > 10)) {
      throw new Error('priority must be between 0 and 10');
    }
    
    // Validate status if provided
    if (updateData.status && !['created', 'confirmed', 'in_progress', 'completed', 'cancelled', 'partially_completed'].includes(updateData.status)) {
      throw new Error('status must be one of: created, confirmed, in_progress, completed, cancelled, partially_completed');
    }
    
    // Validate transportables if provided
    if (updateData.transportables && Array.isArray(updateData.transportables)) {
      updateData.transportables.forEach((transportable, index) => {
        if (!transportable.inventoryItem) throw new Error(`transportables[${index}].inventoryItem is required`);
        if (!/^[0-9a-fA-F]{24}$/.test(transportable.inventoryItem)) {
          throw new Error(`transportables[${index}].inventoryItem must be a valid ObjectId (24 character hex string)`);
        }
        if (transportable.quantity !== undefined && (transportable.quantity < 1 || !Number.isInteger(transportable.quantity))) {
          throw new Error(`transportables[${index}].quantity must be a positive integer`);
        }
        if (transportable.customPrice !== undefined && transportable.customPrice < 0) {
          throw new Error(`transportables[${index}].customPrice must be >= 0`);
        }
      });
    }
    
    // Validate services if provided
    if (updateData.services && Array.isArray(updateData.services)) {
      updateData.services.forEach((service, index) => {
        if (!service.inventoryItem) throw new Error(`services[${index}].inventoryItem is required`);
        if (!/^[0-9a-fA-F]{24}$/.test(service.inventoryItem)) {
          throw new Error(`services[${index}].inventoryItem must be a valid ObjectId (24 character hex string)`);
        }
        if (service.quantity !== undefined && (service.quantity < 1 || !Number.isInteger(service.quantity))) {
          throw new Error(`services[${index}].quantity must be a positive integer`);
        }
        if (service.customPrice !== undefined && service.customPrice < 0) {
          throw new Error(`services[${index}].customPrice must be >= 0`);
        }
      });
    }
    
    return this._patch(`/v1/orders/${orderId}`, updateData);
  }

  /**
   * Get a specific order by ID
   * @param {string} orderId - Order ID (required, must be valid ObjectId)
   * @param {Object} [options={}] - Query options (all optional)
   * @param {string} [options.populate] - Comma-separated list of fields to populate
   *   Available fields: client, pickupLocation, deliveryLocation, serviceLocation, jobs
   * @param {boolean} [options.includeJobs] - Include associated jobs in response
   * 
   * @returns {Promise<Object>} Order details
   * @throws {Error} If orderId is invalid or order not found
   * 
   * @example
   * // Get basic order details
   * const order = await dispatch9.getOrderById('507f1f77bcf86cd799439011');
   * 
   * @example  
   * // Get order with populated client and location details
   * const orderWithDetails = await dispatch9.getOrderById('507f1f77bcf86cd799439011', {
   *   populate: 'client,pickupLocation,deliveryLocation,serviceLocation'
   * });
   * 
   * @example
   * // Get order with associated jobs
   * const orderWithJobs = await dispatch9.getOrderById('507f1f77bcf86cd799439011', {
   *   includeJobs: true
   * });
   */
  async getOrderById(orderId, options = {}) {
    // Validate required fields
    if (!orderId) {
      throw new Error('orderId is required');
    }
    
    if (typeof orderId !== 'string') {
      throw new Error('orderId must be a string');
    }
    
    // Validate ObjectId format (24 character hex string)
    if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
      throw new Error('orderId must be a valid ObjectId (24 character hex string)');
    }
    
    // Build query parameters
    const params = new URLSearchParams();
    
    if (options.populate) {
      if (typeof options.populate !== 'string') {
        throw new Error('populate must be a string');
      }
      params.append('populate', options.populate);
    }
    
    if (options.includeJobs) {
      if (typeof options.includeJobs !== 'boolean') {
        throw new Error('includeJobs must be a boolean');
      }
      params.append('includeJobs', options.includeJobs.toString());
    }
    
    const queryString = params.toString();
    const url = `/v1/orders/${orderId}${queryString ? `?${queryString}` : ''}`;
    
    return this._get(url);
  }

  // ==========================================
  // CLIENT MANAGEMENT
  // ==========================================

  /**
   * Get clients with optional filtering and pagination
   * @param {Object} [options={}] - Query options (all optional)
   * @param {string} [options.name] - Filter by client name
   * @param {string} [options.status] - Filter by status (active, inactive, suspended)
   * @param {string} [options.businessType] - Filter by business type (restaurant, retail, grocery, pharmacy, other)
   * @param {string} [options.sortBy] - Sort field
   * @param {number} [options.limit] - Items per page
   * @param {number} [options.page] - Page number
   * @returns {Promise<Object>} Clients response with pagination
   */
  async getClients(options = {}) {
    return this._get('/v1/clients', options);
  }

  /**
   * Create a new client
   * @param {Object} clientData - Client data
   * 
   * REQUIRED FIELDS:
   * @param {string} clientData.name - Client/business name (required, min: 1 character)
   * @param {string} [clientData.email] - Client email (optional, must be valid email if provided)
   * @param {string} [clientData.phone] - Client phone number (optional, must be valid phone if provided)
   * 
   * NOTE: At least one of email OR phone is required for client creation
   * 
   * OPTIONAL FIELDS:
   * @param {string} [clientData.websiteURL] - Website URL (must be valid URI)
   * @param {string} [clientData.logoURL] - Logo URL (must be valid URI)
   * @param {string} [clientData.businessType] - Business type (restaurant, retail, grocery, pharmacy, other)
   * @param {string} [clientData.taxId] - Tax identification number
   * @param {string} [clientData.address] - Address ID (ObjectId)
   * @param {string} [clientData.webhookURL] - Webhook URL for notifications (must be valid URI)
   * 
   * OPTIONAL OBJECTS:
   * @param {Object} [clientData.apiConfig] - API configuration
   * @param {boolean} [clientData.apiConfig.enabled=true] - Enable API access
   * @param {number} [clientData.apiConfig.rateLimit=1000] - API rate limit (min: 1)
   * 
   * @param {Array} [clientData.integrations] - Third-party integrations
   * @param {string} clientData.integrations[].platform - Platform name (required if integrations provided)
   * @param {boolean} [clientData.integrations[].enabled=false] - Integration enabled
   * @param {Object} [clientData.integrations[].config={}] - Integration configuration
   * @param {string} [clientData.integrations[].webhookSecret] - Webhook secret
   * @param {boolean} [clientData.integrations[].syncOrders=true] - Sync orders
   * 
   * @param {Object} [clientData.orderSettings] - Order settings
   * @param {boolean} [clientData.orderSettings.autoAccept=false] - Auto-accept orders
   * @param {boolean} [clientData.orderSettings.autoAssign=false] - Auto-assign orders to workers
   * @param {number} [clientData.orderSettings.maxOrdersPerHour=50] - Max orders per hour (min: 1)
   * @param {number} [clientData.orderSettings.preparationTime=15] - Preparation time in minutes (min: 1)
   * @param {number} [clientData.orderSettings.deliveryRadius=10] - Delivery radius (min: 0)
   * 
   * @param {Object} [clientData.permissions] - Client permissions
   * @param {boolean} [clientData.permissions.modify=false] - Can modify settings
   * @param {boolean} [clientData.permissions.delete=false] - Can delete data
   * @param {boolean} [clientData.permissions.createOrders=true] - Can create orders
   * @param {boolean} [clientData.permissions.viewOrders=true] - Can view orders
   * 
   * @param {Object} [clientData.authentication] - Authentication settings
   * @param {boolean} clientData.authentication.enablePortalAccess - Enable portal access (required if authentication provided)
   * @param {string} [clientData.authentication.phone] - Phone number for authentication
   * @param {string} [clientData.authentication.password] - Password for authentication
   * @param {string} [clientData.authentication.firstName] - First name
   * @param {string} [clientData.authentication.lastName] - Last name
   * @param {string} [clientData.authentication.businessName] - Business name
   * 
   * @returns {Promise<Object>} Created client
   * 
   * @example
   * // Create client with email
   * const clientWithEmail = await dispatch9.createClient({
   *   name: 'Acme Corporation',
   *   email: 'contact@acmecorp.com',
   *   businessType: 'retail',
   *   websiteURL: 'https://www.acmecorp.com'
   * });
   * 
   * @example
   * // Create client with phone number only
   * const clientWithPhone = await dispatch9.createClient({
   *   name: 'Mobile Business',
   *   phone: '+1234567890',
   *   businessType: 'restaurant'
   * });
   * 
   * @example
   * // Create client with both email and phone
   * const clientWithBoth = await dispatch9.createClient({
   *   name: 'Full Contact Business',
   *   email: 'info@business.com',
   *   phone: '+1234567890',
   *   businessType: 'grocery',
   *   authentication: {
   *     enablePortalAccess: true,
   *     password: 'securePassword123',
   *     firstName: 'John',
   *     lastName: 'Doe'
   *   }
   * });
   */
  async createClient(clientData) {
    // Validate required fields
    if (!clientData) throw new Error('Client data is required');
    if (!clientData.name || clientData.name.trim().length === 0) {
      throw new Error('name is required and must be at least 1 character');
    }
    
    // Validate that at least one of email or phone is provided
    if (!clientData.email && !clientData.phone) {
      throw new Error('Either email or phone number is required');
    }
    
    // Validate email format if provided
    if (clientData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(clientData.email)) {
        throw new Error('email must be a valid email address');
      }
    }
    
    // Validate phone format if provided
    if (clientData.phone) {
      const phoneRegex = /^\+?[1-9]\d{1,14}$/;
      const cleanPhone = clientData.phone.replace(/[\s\-\(\)]/g, '');
      if (!phoneRegex.test(cleanPhone)) {
        throw new Error('phone must be a valid phone number (e.g., +1234567890)');
      }
    }
    
    // Validate business type if provided
    if (clientData.businessType && !['restaurant', 'retail', 'grocery', 'pharmacy', 'other'].includes(clientData.businessType)) {
      throw new Error('businessType must be one of: restaurant, retail, grocery, pharmacy, other');
    }
    
    // Validate URLs if provided
    if (clientData.websiteURL && clientData.websiteURL.trim() && !this._isValidUrl(clientData.websiteURL)) {
      throw new Error('websiteURL must be a valid URI');
    }
    if (clientData.logoURL && clientData.logoURL.trim() && !this._isValidUrl(clientData.logoURL)) {
      throw new Error('logoURL must be a valid URI');
    }
    if (clientData.webhookURL && clientData.webhookURL.trim() && !this._isValidUrl(clientData.webhookURL)) {
      throw new Error('webhookURL must be a valid URI');
    }
    
    // Validate integrations if provided
    if (clientData.integrations && Array.isArray(clientData.integrations)) {
      clientData.integrations.forEach((integration, index) => {
        if (!integration.platform) {
          throw new Error(`integrations[${index}].platform is required`);
        }
      });
    }
    
    // Validate authentication if provided
    if (clientData.authentication && typeof clientData.authentication.enablePortalAccess === 'undefined') {
      throw new Error('authentication.enablePortalAccess is required when authentication is provided');
    }
    
    return this._post('/v1/clients', clientData);
  }

  /**
   * Update an existing client
   * @param {string} clientId - Client ID (required, must be valid ObjectId)
   * @param {Object} updateData - Data to update (at least one field required)
   * 
   * ALL FIELDS ARE OPTIONAL (but at least one must be provided):
   * @param {string} [updateData.name] - Client name (min: 1 character)
   * @param {string} [updateData.email] - Client email (must be valid email)
   * @param {string} [updateData.websiteURL] - Website URL (must be valid URI)
   * @param {string} [updateData.logoURL] - Logo URL (must be valid URI)
   * @param {string} [updateData.status] - Status (active, inactive, suspended)
   * @param {string} [updateData.businessType] - Business type (restaurant, retail, grocery, pharmacy, other)
   * @param {string} [updateData.taxId] - Tax ID
   * @param {string} [updateData.address] - Address ID (ObjectId)
   * @param {string} [updateData.contactName] - Contact name (min: 1 character)
   * @param {string} [updateData.contactPhone] - Contact phone (min: 10 characters)
   * @param {Object} [updateData.timeWindow] - Time window
   * @param {Date} [updateData.timeWindow.start] - Start time
   * @param {Date} [updateData.timeWindow.end] - End time
   * @param {string} [updateData.webhookURL] - Webhook URL (must be valid URI)
   * 
   * @param {Object} [updateData.apiConfig] - API configuration
   * @param {boolean} [updateData.apiConfig.enabled] - Enable API access
   * @param {number} [updateData.apiConfig.rateLimit] - API rate limit (min: 1)
   * 
   * @param {Object} [updateData.permissions] - Client permissions
   * @param {boolean} [updateData.permissions.modify] - Can modify settings
   * @param {boolean} [updateData.permissions.delete] - Can delete data
   * @param {boolean} [updateData.permissions.createOrders] - Can create orders
   * @param {boolean} [updateData.permissions.viewOrders] - Can view orders
   * 
   * @param {Object} [updateData.orderSettings] - Order settings
   * @param {boolean} [updateData.orderSettings.autoAccept] - Auto-accept orders
   * @param {boolean} [updateData.orderSettings.autoAssign] - Auto-assign orders to workers
   * @param {number} [updateData.orderSettings.maxOrdersPerHour] - Max orders per hour (min: 1)
   * @param {number} [updateData.orderSettings.preparationTime] - Preparation time (min: 1)
   * @param {number} [updateData.orderSettings.deliveryRadius] - Delivery radius (min: 0)
   * 
   * @returns {Promise<Object>} Updated client
   */
  async updateClient(clientId, updateData) {
    // Validate required parameters
    if (!clientId) throw new Error('clientId is required');
    if (!updateData || Object.keys(updateData).length === 0) {
      throw new Error('updateData is required and must contain at least one field to update');
    }
    
    // Validate email format if provided
    if (updateData.email && !this._isValidEmail(updateData.email)) {
      throw new Error('email must be a valid email address');
    }
    
    // Validate business type if provided
    if (updateData.businessType && !['restaurant', 'retail', 'grocery', 'pharmacy', 'other'].includes(updateData.businessType)) {
      throw new Error('businessType must be one of: restaurant, retail, grocery, pharmacy, other');
    }
    
    // Validate status if provided
    if (updateData.status && !['active', 'inactive', 'suspended'].includes(updateData.status)) {
      throw new Error('status must be one of: active, inactive, suspended');
    }
    
    // Validate URLs if provided
    if (updateData.websiteURL && updateData.websiteURL.trim() && !this._isValidUrl(updateData.websiteURL)) {
      throw new Error('websiteURL must be a valid URI');
    }
    if (updateData.logoURL && updateData.logoURL.trim() && !this._isValidUrl(updateData.logoURL)) {
      throw new Error('logoURL must be a valid URI');
    }
    if (updateData.webhookURL && updateData.webhookURL.trim() && !this._isValidUrl(updateData.webhookURL)) {
      throw new Error('webhookURL must be a valid URI');
    }
    
    // Validate string length requirements
    if (updateData.name !== undefined && updateData.name.trim().length === 0) {
      throw new Error('name must be at least 1 character');
    }
    if (updateData.contactName !== undefined && updateData.contactName.trim().length === 0) {
      throw new Error('contactName must be at least 1 character');
    }
    if (updateData.contactPhone !== undefined && updateData.contactPhone.trim().length < 10) {
      throw new Error('contactPhone must be at least 10 characters');
    }
    
    // Validate numeric constraints
    if (updateData.apiConfig?.rateLimit !== undefined && updateData.apiConfig.rateLimit < 1) {
      throw new Error('apiConfig.rateLimit must be at least 1');
    }
    if (updateData.orderSettings?.maxOrdersPerHour !== undefined && updateData.orderSettings.maxOrdersPerHour < 1) {
      throw new Error('orderSettings.maxOrdersPerHour must be at least 1');
    }
    if (updateData.orderSettings?.preparationTime !== undefined && updateData.orderSettings.preparationTime < 1) {
      throw new Error('orderSettings.preparationTime must be at least 1');
    }
    if (updateData.orderSettings?.deliveryRadius !== undefined && updateData.orderSettings.deliveryRadius < 0) {
      throw new Error('orderSettings.deliveryRadius must be at least 0');
    }
    
    return this._patch(`/v1/clients/${clientId}`, updateData);
  }

  /**
   * Get a specific client by ID
   * @param {string} clientId - Client ID (required, must be valid ObjectId)
   * @param {Object} [options={}] - Query options (all optional)
   * @param {string} [options.populate] - Comma-separated list of fields to populate
   *   Available fields: addresses, primaryAddress, billingAddress
   * @param {boolean} [options.includeStats] - Include client statistics (order count, total revenue, etc.)
   * 
   * @returns {Promise<Object>} Client details
   * @throws {Error} If clientId is invalid or client not found
   * 
   * @example
   * // Get basic client details
   * const client = await dispatch9.getClientById('507f1f77bcf86cd799439011');
   * 
   * @example
   * // Get client with populated address details
   * const clientWithAddresses = await dispatch9.getClientById('507f1f77bcf86cd799439011', {
   *   populate: 'addresses,primaryAddress,billingAddress'
   * });
   * 
   * @example
   * // Get client with statistics
   * const clientWithStats = await dispatch9.getClientById('507f1f77bcf86cd799439011', {
   *   includeStats: true
   * });
   */
  async getClientById(clientId, options = {}) {
    // Validate required fields
    if (!clientId) {
      throw new Error('clientId is required');
    }
    
    if (typeof clientId !== 'string') {
      throw new Error('clientId must be a string');
    }
    
    // Validate ObjectId format (24 character hex string)
    if (!/^[0-9a-fA-F]{24}$/.test(clientId)) {
      throw new Error('clientId must be a valid ObjectId (24 character hex string)');
    }
    
    // Build query parameters
    const params = new URLSearchParams();
    
    if (options.populate) {
      if (typeof options.populate !== 'string') {
        throw new Error('populate must be a string');
      }
      params.append('populate', options.populate);
    }
    
    if (options.includeStats) {
      if (typeof options.includeStats !== 'boolean') {
        throw new Error('includeStats must be a boolean');
      }
      params.append('includeStats', options.includeStats.toString());
    }
    
    const queryString = params.toString();
    const url = `/v1/clients/${clientId}${queryString ? `?${queryString}` : ''}`;
    
    return this._get(url);
  }

  // ==========================================
  // CLIENT AUTHENTICATION
  // ==========================================

  /**
   * Login client with email or phone number
   * @param {Object} credentials - Login credentials (required)
   * @param {string} credentials.identifier - Email address or phone number (required)
   * @param {string} credentials.password - Client password (required)
   * @param {string} [credentials.providerId] - Provider ID for multi-provider clients (optional)
   * 
   * @returns {Promise<Object>} Login result with tokens and client data
   * @throws {Error} If credentials are invalid or login fails
   * 
   * @example
   * // Login with email
   * const result = await dispatch9.loginClient({
   *   identifier: 'client@example.com',
   *   password: 'securePassword123'
   * });
   * 
   * @example
   * // Login with phone number
   * const result = await dispatch9.loginClient({
   *   identifier: '+1234567890',
   *   password: 'securePassword123'
   * });
   * 
   * @example
   * // Login with provider selection
   * const result = await dispatch9.loginClient({
   *   identifier: 'client@example.com',
   *   password: 'securePassword123',
   *   providerId: '507f1f77bcf86cd799439011'
   * });
   */
  async loginClient(credentials) {
    // Validate required fields
    if (!credentials) {
      throw new Error('credentials object is required');
    }
    
    if (!credentials.identifier) {
      throw new Error('identifier is required');
    }
    
    if (typeof credentials.identifier !== 'string') {
      throw new Error('identifier must be a string');
    }
    
    if (!credentials.password) {
      throw new Error('password is required');
    }
    
    if (typeof credentials.password !== 'string') {
      throw new Error('password must be a string');
    }
    
    if (credentials.providerId && typeof credentials.providerId !== 'string') {
      throw new Error('providerId must be a string');
    }
    
    // Validate identifier format (email or phone)
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(credentials.identifier);
    const isPhone = /^\+?[1-9]\d{1,14}$/.test(credentials.identifier.replace(/[\s\-\(\)]/g, ''));
    
    if (!isEmail && !isPhone) {
      throw new Error('identifier must be a valid email address or phone number');
    }
    
    return this._post('/v1/client-auth/login', {
      identifier: credentials.identifier,
      password: credentials.password,
      ...(credentials.providerId && { providerId: credentials.providerId })
    });
  }

  /**
   * Select provider for multi-provider clients
   * @param {Object} selection - Provider selection data (required)
   * @param {string} selection.clientId - Client ID (required)
   * @param {string} selection.providerId - Provider ID to select (required)
   * 
   * @returns {Promise<Object>} Authentication result with tokens
   * @throws {Error} If selection data is invalid
   * 
   * @example
   * // Select provider after login
   * const result = await dispatch9.selectClientProvider({
   *   clientId: '507f1f77bcf86cd799439011',
   *   providerId: '507f1f77bcf86cd799439012'
   * });
   */
  async selectClientProvider(selection) {
    // Validate required fields
    if (!selection) {
      throw new Error('selection object is required');
    }
    
    if (!selection.clientId) {
      throw new Error('clientId is required');
    }
    
    if (typeof selection.clientId !== 'string') {
      throw new Error('clientId must be a string');
    }
    
    if (!selection.providerId) {
      throw new Error('providerId is required');
    }
    
    if (typeof selection.providerId !== 'string') {
      throw new Error('providerId must be a string');
    }
    
    // Validate ObjectId format for both IDs
    const objectIdRegex = /^[0-9a-fA-F]{24}$/;
    if (!objectIdRegex.test(selection.clientId)) {
      throw new Error('clientId must be a valid ObjectId (24 character hex string)');
    }
    
    if (!objectIdRegex.test(selection.providerId)) {
      throw new Error('providerId must be a valid ObjectId (24 character hex string)');
    }
    
    return this._post('/v1/client-auth/select-provider', {
      clientId: selection.clientId,
      providerId: selection.providerId
    });
  }

  /**
   * Verify client login OTP for first-time login
   * @param {Object} verification - OTP verification data (required)
   * @param {string} verification.clientId - Client ID (required)
   * @param {string} verification.otp - OTP code (required, 6 digits)
   * 
   * @returns {Promise<Object>} Verification result with tokens
   * @throws {Error} If verification data is invalid
   * 
   * @example
   * // Verify OTP for first-time login
   * const result = await dispatch9.verifyClientLoginOTP({
   *   clientId: '507f1f77bcf86cd799439011',
   *   otp: '123456'
   * });
   */
  async verifyClientLoginOTP(verification) {
    // Validate required fields
    if (!verification) {
      throw new Error('verification object is required');
    }
    
    if (!verification.clientId) {
      throw new Error('clientId is required');
    }
    
    if (typeof verification.clientId !== 'string') {
      throw new Error('clientId must be a string');
    }
    
    if (!verification.otp) {
      throw new Error('otp is required');
    }
    
    if (typeof verification.otp !== 'string') {
      throw new Error('otp must be a string');
    }
    
    // Validate ObjectId format
    if (!/^[0-9a-fA-F]{24}$/.test(verification.clientId)) {
      throw new Error('clientId must be a valid ObjectId (24 character hex string)');
    }
    
    // Validate OTP format (6 digits)
    if (!/^\d{6}$/.test(verification.otp)) {
      throw new Error('otp must be a 6-digit number');
    }
    
    return this._post('/v1/client-auth/verify-login-otp', {
      clientId: verification.clientId,
      otp: verification.otp
    });
  }

  /**
   * Get current client profile (requires authentication)
   * @returns {Promise<Object>} Current client profile data
   * @throws {Error} If not authenticated or request fails
   * 
   * @example
   * // Get current client profile
   * const profile = await dispatch9.getClientProfile();
   * console.log(`Welcome ${profile.name}`);
   */
  async getClientProfile() {
    return this._get('/v1/client-auth/profile');
  }

  // ==========================================
  // HELPER METHODS
  // ==========================================

  /**
   * Validate email format
   * @private
   */
  _isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate URL format
   * @private
   */
  _isValidUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  // ==========================================
  // BOOKING / ROUTE / ADDRESS UTILITIES
  // ==========================================

  /**
   * Get business rules for booking/validation
   * @returns {Promise<any>} Business rules payload
   */
  async getBusinessRules() {
    return this._get('/v1/route-assistant/business-rules');
  }

  /**
   * Validate an assignment or booking window against business rules
   * @param {Object} data - Validation payload
   * @returns {Promise<any>} Validation result
   */
  async validateAssignment(data) {
    if (!data || typeof data !== 'object') {
      throw new Error('validation data is required');
    }
    return this._post('/v1/business-rules/validate-assignment', data);
  }

  /**
   * Get OSRM route (duration/distance) through backend proxy
   * @param {[number, number]} fromCoords - [lat, lng]
   * @param {[number, number]} toCoords - [lat, lng]
   * @returns {Promise<{success:boolean,type:string,distance?:number,duration?:number}>}
   */
  async getOSRMRoute(fromCoords, toCoords) {
    if (!Array.isArray(fromCoords) || !Array.isArray(toCoords)) {
      throw new Error('fromCoords and toCoords must be [lat, lng] arrays');
    }
    return this._post('/v1/route-assistant/osrm-route', { fromCoords, toCoords });
  }

  /**
   * Forward geocode an address string
   * @param {Object} params - { address: string } or legacy { query: string }
   * @returns {Promise<any>} Geocode results
   */
  async geocodeForward(params) {
    if (!params || (!params.address && !params.query)) {
      throw new Error('geocodeForward requires { address }');
    }
    const address = params.address || params.query;
    return this._post('/v1/addresses/geocode/forward', { address });
  }

  /**
   * Reverse geocode coordinates
   * @param {Object} params - { lat: number, lng: number }
   * @returns {Promise<any>} Reverse geocode result
   */
  async geocodeReverse(params) {
    if (!params || typeof params.lat !== 'number' || typeof params.lng !== 'number') {
      throw new Error('geocodeReverse requires { lat, lng }');
    }
    const { lat, lng } = params;
    return this._post('/v1/addresses/geocode/reverse', { lat, lng });
  }

  /**
   * Suggest booking slots across workers for a target location and horizon.
   * The caller provides only location, duration and horizon; this method fetches
   * workers and computes candidate slots per worker.
   *
   * @param {Object} params
   * @param {{ lat:number, lng:number } | { query:string }} params.location - Coordinates or a free-text query
   * @param {number} params.durationMinutes - Booking duration in minutes (>= 15)
   * @param {number} [params.horizonDays=1] - Days to search from today (1,2,7,14)
   * @param {number} [params.stepMinutes=15] - Slot stepping granularity (15/30/60)
   * @param {Date|string|number} [params.startDay=new Date()] - Day to start search (defaults to today)
   * @param {number} [params.maxSlotsPerWorker=9] - Cap suggestions per worker across horizon
   * @returns {Promise<Array<{ workerId:string, workerName:string, slots:Array<{ start:string, end:string, travelMinutes:number, travelKm?:number }> }>>}
   */
  async suggestBookingSlots(params) {
    if (!params || !params.location || typeof params.durationMinutes !== 'number') {
      throw new Error('suggestBookingSlots requires { location, durationMinutes }');
    }

    const horizonDays = Math.max(1, Number(params.horizonDays || 1));
    const stepMinutes = Math.max(5, Number(params.stepMinutes || 15));
    const maxSlotsPerWorker = Math.max(1, Number(params.maxSlotsPerWorker || 9));
    const baseDay = this.#ensureDate(params.startDay || new Date());

    // Resolve target coordinates
    let targetLatLng;
    if ('lat' in params.location && 'lng' in params.location) {
      targetLatLng = [params.location.lat, params.location.lng];
    } else if ('query' in params.location && params.location.query) {
      const fwd = await this.geocodeForward({ query: params.location.query });
      const best = fwd?.results?.[0] || fwd?.data?.results?.[0] || fwd?.data?.data?.[0];
      const coords = best?.geometry?.location?.coordinates || best?.location?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        // Most backends store [lng, lat]
        targetLatLng = [coords[1], coords[0]];
      } else if (
        typeof best?.geometry?.location?.lat === 'number' &&
        typeof best?.geometry?.location?.lng === 'number'
      ) {
        // Google Geocoding format
        targetLatLng = [best.geometry.location.lat, best.geometry.location.lng];
      } else if (typeof best?.lat === 'number' && typeof best?.lng === 'number') {
        // Flat lat/lng fallback
        targetLatLng = [best.lat, best.lng];
      } else {
        throw new Error('Could not resolve geocoding coordinates from query');
      }
    } else {
      throw new Error('location must have {lat,lng} or {query}');
    }

    // Fetch workers (internal use; not exposed as public method)
    let workers = [];
    try {
      const res = await this._get('/v1/workers', { limit: 1000 });
      workers = res?.results || res || [];
    } catch (_) {
      workers = [];
    }

    const suggestions = [];
    const [tLat, tLng] = targetLatLng;

    for (let d = 0; d < horizonDays; d++) {
      const day = new Date(baseDay);
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() + d);
      const dayName = this.#getDayName(day);
      const dayStart = new Date(day);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59, 999);

      for (const w of workers) {
        const workerId = w.id || w._id;
        const workerName = `${w.firstName || w.name || ''} ${w.lastName || ''}`.trim() || 'Worker';
        const entry = suggestions.find(s => s.workerId === workerId) || (() => { const e = { workerId, workerName, slots: [] }; suggestions.push(e); return e; })();
        if (entry.slots.length >= maxSlotsPerWorker) continue;

        // Travel time from current worker location to target
        let travelMinutes = 0;
        let travelKm;
        try {
          const coords = w?.location?.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            // backend typically stores [lng, lat]
            const route = await this.getOSRMRoute([coords[1], coords[0]], [tLat, tLng]);
            if (route && (route.duration || route.data?.data?.duration)) {
              const dur = route.duration ?? route.data?.data?.duration;
              const dist = route.distance ?? route.data?.data?.distance;
              travelMinutes = Math.ceil((dur || 0) / 60);
              if (typeof dist === 'number') travelKm = Math.round((dist / 1000) * 10) / 10;
            }
          }
        } catch (_) {}

        // Build busy windows (jobs + breaks) intersecting the day
        const busy = [];
        (w.jobs || []).forEach(job => {
          const jsRaw = job.completeAfter || job.order?.completeAfter;
          const jeRaw = job.completeBefore || job.order?.completeBefore;
          if (!jsRaw || !jeRaw) return;
          const js = this.#ensureDate(jsRaw);
          const je = this.#ensureDate(jeRaw);
          if (js <= dayEnd && je >= dayStart) busy.push({ start: js, end: je });
        });
        (w.preferences?.breakTimes || []).forEach(br => {
          const bs = this.#ensureDate(br.from);
          const be = this.#ensureDate(br.to);
          if (bs <= dayEnd && be >= dayStart) busy.push({ start: bs, end: be });
        });
        busy.sort((a, b) => a.start.getTime() - b.start.getTime());
        const merged = [];
        for (const wv of busy) {
          const last = merged[merged.length - 1];
          if (!last || wv.start > last.end) merged.push({ ...wv });
          else if (wv.end > last.end) last.end = wv.end;
        }

        // Shifts for that day
        const shifts = (w.shifts || [])
          .filter(s => (s.day || '').toLowerCase() === dayName)
          .map(s => ({ start: this.#ensureDate(s.from), end: this.#ensureDate(s.to) }));

        for (const shift of shifts) {
          if (entry.slots.length >= maxSlotsPerWorker) break;
          let cursor = new Date(Math.max(shift.start.getTime(), dayStart.getTime()));

          // Free windows between busy blocks
          for (const b of merged) {
            if (b.end <= shift.start || b.start >= shift.end) continue;
            const freeStart = new Date(cursor);
            const freeEnd = new Date(Math.min(b.start.getTime(), shift.end.getTime()));
            // Generate stepped slots within free window
            if (freeEnd.getTime() - freeStart.getTime() >= 5 * 60 * 1000) {
              let step = new Date(freeStart);
              while (
                step.getTime() + (params.durationMinutes + travelMinutes) * 60 * 1000 <= freeEnd.getTime()
              ) {
                const startSlot = new Date(step.getTime() + travelMinutes * 60 * 1000);
                const endSlot = new Date(startSlot.getTime() + params.durationMinutes * 60 * 1000);
                entry.slots.push({ start: startSlot.toISOString(), end: endSlot.toISOString(), travelMinutes, travelKm });
                step = new Date(step.getTime() + stepMinutes * 60 * 1000);
                if (entry.slots.length >= maxSlotsPerWorker) break;
              }
            }
            cursor = new Date(Math.max(cursor.getTime(), b.end.getTime()));
            if (entry.slots.length >= maxSlotsPerWorker) break;
          }

          // Tail window after last busy until shift end
          if (entry.slots.length < maxSlotsPerWorker && cursor < shift.end) {
            let step = new Date(cursor);
            while (
              step.getTime() + (params.durationMinutes + travelMinutes) * 60 * 1000 <= shift.end.getTime()
            ) {
              const startSlot = new Date(step.getTime() + travelMinutes * 60 * 1000);
              const endSlot = new Date(startSlot.getTime() + params.durationMinutes * 60 * 1000);
              entry.slots.push({ start: startSlot.toISOString(), end: endSlot.toISOString(), travelMinutes, travelKm });
              step = new Date(step.getTime() + stepMinutes * 60 * 1000);
              if (entry.slots.length >= maxSlotsPerWorker) break;
            }
          }
        }
      }
    }

    return suggestions;
  }

  // -------- Private helpers --------
  #ensureDate(input) {
    if (input instanceof Date) return input;
    if (typeof input === 'number') return new Date(input > 9999999999 ? input : input * 1000);
    if (typeof input === 'string') {
      const d = new Date(input);
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  }

  #getDayName(date) {
    return date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  }
}

module.exports = Dispatch9Client; 