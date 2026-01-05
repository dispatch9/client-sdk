const Dispatch9Client = require('../src/client');

describe('Dispatch9Client', () => {
  describe('Constructor', () => {
    it('should throw error without API key', () => {
      expect(() => {
        new Dispatch9Client();
      }).toThrow('API key is required');
    });

    it('should throw error with empty config', () => {
      expect(() => {
        new Dispatch9Client({});
      }).toThrow('API key is required');
    });

    it('should create client with valid API key', () => {
      const client = new Dispatch9Client({
        apiKey: 'test-key'
      });
      
      expect(client).toBeInstanceOf(Dispatch9Client);
      expect(client.config.apiKey).toBe('test-key');
      expect(client.config.baseURL).toBe('https://api.dispatch9.com');
    });

    it('should use custom baseURL', () => {
      const client = new Dispatch9Client({
        apiKey: 'test-key',
        baseURL: 'http://localhost:3001'
      });
      
      expect(client.config.baseURL).toBe('http://localhost:3001');
    });

    it('should use custom timeout and debug settings', () => {
      const client = new Dispatch9Client({
        apiKey: 'test-key',
        timeout: 60000,
        debug: true
      });
      
      expect(client.config.timeout).toBe(60000);
      expect(client.config.debug).toBe(true);
    });
  });

  describe('Core Methods', () => {
    let client;

    beforeEach(() => {
      client = new Dispatch9Client({
        apiKey: 'test-key'
      });
    });

    it('should have private HTTP methods', () => {
      expect(typeof client._get).toBe('function');
      expect(typeof client._post).toBe('function');
      expect(typeof client._patch).toBe('function');
    });

    it('should expose expected public methods (including booking utilities)', () => {
      const publicMethods = Object.getOwnPropertyNames(Object.getPrototypeOf(client))
        .filter(name => name !== 'constructor' && !name.startsWith('_'));
      expect(publicMethods).toEqual(
        expect.arrayContaining([
          'createOrder',
          'updateOrder',
          'getOrderById',
          'getClients',
          'createClient',
          'updateClient',
          'getClientById',
          'loginClient',
          'selectClientProvider',
          'verifyClientLoginOTP',
          'getClientProfile',
          // booking/route/geocode
          'getBusinessRules',
          'validateAssignment',
          'getOSRMRoute',
          'geocodeForward',
          'geocodeReverse',
          'suggestBookingSlots'
        ])
      );
    });

    it('should have order methods', () => {
      expect(typeof client.createOrder).toBe('function');
      expect(typeof client.updateOrder).toBe('function');
    });

    it('should have client methods', () => {
      expect(typeof client.getClients).toBe('function');
      expect(typeof client.createClient).toBe('function');
      expect(typeof client.updateClient).toBe('function');
    });

    it('should NOT have removed methods', () => {
      expect(client.getOrders).toBeUndefined();
      expect(client.getOrder).toBeUndefined();
      expect(client.ping).toBeUndefined();
      expect(client.getAddresses).toBeUndefined();
      expect(client.getWorkers).toBeUndefined();
      expect(client.getAnalytics).toBeUndefined();
      expect(client.getWebhooks).toBeUndefined();
    });
  });

  describe('Order Validation', () => {
    let client;

    beforeEach(() => {
      client = new Dispatch9Client({
        apiKey: 'test-key'
      });
      
      // Mock the _post method for order tests
      client._post = jest.fn();
    });

    describe('createOrder', () => {
      it('should validate required fields', async () => {
        await expect(client.createOrder()).rejects.toThrow('Order data is required');
        await expect(client.createOrder({})).rejects.toThrow('orderTotal is required and must be >= 0');
        await expect(client.createOrder({ orderTotal: 10 })).rejects.toThrow('client ID is required');
      });

      it('should validate orderTotal constraints', async () => {
        await expect(client.createOrder({ orderTotal: -1, client: 'test' }))
          .rejects.toThrow('orderTotal is required and must be >= 0');
      });

      it('should validate conditional requirements', async () => {
        // hasGoods=true requires items
        await expect(client.createOrder({
          orderTotal: 10,
          client: 'test',
          hasGoods: true
        })).rejects.toThrow('items array is required when hasGoods=true');

        // hasServices=true requires services
        await expect(client.createOrder({
          orderTotal: 10,
          client: 'test',
          hasServices: true
        })).rejects.toThrow('services array is required when hasServices=true');

        // hasServices=true requires serviceLocation
        await expect(client.createOrder({
          orderTotal: 10,
          client: 'test',
          hasServices: true,
          services: [{ 
            serviceCode: 'TEST', 
            serviceName: 'Test', 
            category: 'other', 
            price: 10, 
            requirements: [{ type: 'workers', count: 1 }] 
          }]
        })).rejects.toThrow('serviceLocation is required when hasServices=true');
      });

      it('should validate items schema', async () => {
        const baseOrder = {
          orderTotal: 10,
          client: 'test',
          hasGoods: true,
          items: []
        };

        // Missing SKU
        baseOrder.items = [{ itemName: 'Test', price: 10, quantity: 1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('items[0].SKU is required');

        // Missing itemName
        baseOrder.items = [{ SKU: 'TEST', price: 10, quantity: 1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('items[0].itemName is required');

        // Missing price
        baseOrder.items = [{ SKU: 'TEST', itemName: 'Test', quantity: 1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('items[0].price is required and must be >= 0');

        // Invalid quantity
        baseOrder.items = [{ SKU: 'TEST', itemName: 'Test', price: 10, quantity: 0 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('items[0].quantity is required and must be >= 1');
      });

      it('should validate services schema', async () => {
        const baseOrder = {
          orderTotal: 10,
          client: 'test',
          hasServices: true,
          serviceLocation: 'service-location-id',
          services: []
        };

        // Missing serviceCode
        baseOrder.services = [{ serviceName: 'Test', category: 'other', price: 10, workersRequired: 1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].serviceCode is required');

        // Missing serviceName
        baseOrder.services = [{ serviceCode: 'TEST', category: 'other', price: 10, workersRequired: 1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].serviceName is required');

        // Missing category
        baseOrder.services = [{ serviceCode: 'TEST', serviceName: 'Test', price: 10, workersRequired: 1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].category is required');

        // Invalid category type
        baseOrder.services = [{ serviceCode: 'TEST', serviceName: 'Test', category: 123, price: 10, workersRequired: 1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].category must be a string');

        // Missing price
        baseOrder.services = [{ serviceCode: 'TEST', serviceName: 'Test', category: 'other' }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].price is required and must be >= 0');

        // Invalid price
        baseOrder.services = [{ serviceCode: 'TEST', serviceName: 'Test', category: 'other', price: -1 }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].price is required and must be >= 0');

        // Invalid requirements - missing type
        baseOrder.services = [{ 
          serviceCode: 'TEST', 
          serviceName: 'Test', 
          category: 'other', 
          price: 10,
          requirements: [{ count: 2 }] // Missing type
        }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].requirements[0].type is required for object requirements');

        // Invalid requirements - invalid type
        baseOrder.services = [{ 
          serviceCode: 'TEST', 
          serviceName: 'Test', 
          category: 'other', 
          price: 10,
          requirements: [{ type: 'invalid', count: 2 }]
        }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].requirements[0].type must be one of: workers, tools, qualifications, equipment');

        // Invalid worker count - too low
        baseOrder.services = [{ 
          serviceCode: 'TEST', 
          serviceName: 'Test', 
          category: 'other', 
          price: 10,
          requirements: [{ type: 'workers', count: 0 }]
        }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].requirements[0] worker count must be between 1 and 10');

        // Invalid worker count - too high
        baseOrder.services = [{ 
          serviceCode: 'TEST', 
          serviceName: 'Test', 
          category: 'other', 
          price: 10,
          requirements: [{ type: 'workers', count: 11 }]
        }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].requirements[0] worker count must be between 1 and 10');

        // Requirements as string (common error)
        baseOrder.services = [{ 
          serviceCode: 'TEST', 
          serviceName: 'Test', 
          category: 'other', 
          price: 10,
          requirements: JSON.stringify([{ type: 'workers', count: 2 }])
        }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].requirements must be an array, not a string. If you\'re passing JSON, parse it first with JSON.parse()');

        // Requirements as object instead of array
        baseOrder.services = [{ 
          serviceCode: 'TEST', 
          serviceName: 'Test', 
          category: 'other', 
          price: 10,
          requirements: { type: 'workers', count: 2 }
        }];
        await expect(client.createOrder(baseOrder))
          .rejects.toThrow('services[0].requirements must be an array');
      });
    });

    describe('updateOrder', () => {
      it('should validate required parameters', async () => {
        await expect(client.updateOrder()).rejects.toThrow('orderId is required');
        await expect(client.updateOrder('test')).rejects.toThrow('updateData is required and must contain at least one field to update');
        await expect(client.updateOrder('test', {})).rejects.toThrow('updateData is required and must contain at least one field to update');
      });

      it('should validate priority constraints', async () => {
        await expect(client.updateOrder('test', { priority: -1 }))
          .rejects.toThrow('priority must be between 0 and 10');
        await expect(client.updateOrder('test', { priority: 11 }))
          .rejects.toThrow('priority must be between 0 and 10');
      });

      it('should validate status values', async () => {
        await expect(client.updateOrder('test', { status: 'invalid_status' }))
          .rejects.toThrow('status must be one of: created, confirmed, in_progress, completed, cancelled, partially_completed');
      });

      it('should validate items if provided', async () => {
        const updateData = {
          items: [{ itemName: 'Test', price: 10, quantity: 1 }] // Missing SKU
        };
        await expect(client.updateOrder('test', updateData))
          .rejects.toThrow('items[0].SKU is required');
      });
    });
  });

  describe('Client Validation', () => {
    let client;

    beforeEach(() => {
      client = new Dispatch9Client({
        apiKey: 'test-key'
      });
      
      // Mock the _post method for client tests
      client._post = jest.fn();
    });

    describe('createClient', () => {
      it('should validate required fields', async () => {
        await expect(client.createClient()).rejects.toThrow('Client data is required');
        await expect(client.createClient({})).rejects.toThrow('name is required and must be at least 1 character');
        await expect(client.createClient({ name: 'Test' })).rejects.toThrow('Either email or phone number is required');
      });

      it('should validate email format if provided', async () => {
        await expect(client.createClient({ name: 'Test', email: 'invalid-email' }))
          .rejects.toThrow('email must be a valid email address');
      });

      it('should validate phone format if provided', async () => {
        await expect(client.createClient({ name: 'Test', phone: '0' })) // Invalid: starts with 0
          .rejects.toThrow('phone must be a valid phone number (e.g., +1234567890)');
        
        await expect(client.createClient({ name: 'Test', phone: 'abc' })) // Invalid: contains letters
          .rejects.toThrow('phone must be a valid phone number (e.g., +1234567890)');
      });

      it('should accept valid email only', async () => {
        client._post.mockResolvedValue({ id: 'client-123' });

        await client.createClient({
          name: 'Test Client',
          email: 'test@example.com'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/clients', {
          name: 'Test Client',
          email: 'test@example.com'
        });
      });

      it('should accept valid phone only', async () => {
        client._post.mockResolvedValue({ id: 'client-123' });

        await client.createClient({
          name: 'Test Client',
          phone: '+1234567890'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/clients', {
          name: 'Test Client',
          phone: '+1234567890'
        });
      });

      it('should accept both email and phone', async () => {
        client._post.mockResolvedValue({ id: 'client-123' });

        await client.createClient({
          name: 'Test Client',
          email: 'test@example.com',
          phone: '+1234567890'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/clients', {
          name: 'Test Client',
          email: 'test@example.com',
          phone: '+1234567890'
        });
      });

      it('should accept formatted phone numbers', async () => {
        client._post.mockResolvedValue({ id: 'client-123' });

        await client.createClient({
          name: 'Test Client',
          phone: '+1 (234) 567-8900'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/clients', {
          name: 'Test Client',
          phone: '+1 (234) 567-8900'
        });
      });

      it('should validate business type', async () => {
        await expect(client.createClient({
          name: 'Test',
          email: 'test@example.com',
          businessType: 'invalid'
        })).rejects.toThrow('businessType must be one of: restaurant, retail, grocery, pharmacy, other');
      });

      it('should validate URLs', async () => {
        await expect(client.createClient({
          name: 'Test',
          email: 'test@example.com',
          websiteURL: 'invalid-url'
        })).rejects.toThrow('websiteURL must be a valid URI');

        await expect(client.createClient({
          name: 'Test',
          email: 'test@example.com',
          logoURL: 'invalid-url'
        })).rejects.toThrow('logoURL must be a valid URI');
      });

      it('should validate integrations', async () => {
        await expect(client.createClient({
          name: 'Test',
          email: 'test@example.com',
          integrations: [{ enabled: true }] // Missing platform
        })).rejects.toThrow('integrations[0].platform is required');
      });

      it('should validate authentication', async () => {
        await expect(client.createClient({
          name: 'Test',
          email: 'test@example.com',
          authentication: { phone: '123' } // Missing enablePortalAccess
        })).rejects.toThrow('authentication.enablePortalAccess is required when authentication is provided');
      });
    });

    describe('updateClient', () => {
      it('should validate required parameters', async () => {
        await expect(client.updateClient()).rejects.toThrow('clientId is required');
        await expect(client.updateClient('test')).rejects.toThrow('updateData is required and must contain at least one field to update');
        await expect(client.updateClient('test', {})).rejects.toThrow('updateData is required and must contain at least one field to update');
      });

      it('should validate email format if provided', async () => {
        await expect(client.updateClient('test', { email: 'invalid-email' }))
          .rejects.toThrow('email must be a valid email address');
      });

      it('should validate business type if provided', async () => {
        await expect(client.updateClient('test', { businessType: 'invalid' }))
          .rejects.toThrow('businessType must be one of: restaurant, retail, grocery, pharmacy, other');
      });

      it('should validate status if provided', async () => {
        await expect(client.updateClient('test', { status: 'invalid' }))
          .rejects.toThrow('status must be one of: active, inactive, suspended');
      });

      it('should validate string length constraints', async () => {
        await expect(client.updateClient('test', { name: '' }))
          .rejects.toThrow('name must be at least 1 character');
        
        await expect(client.updateClient('test', { contactPhone: '123' }))
          .rejects.toThrow('contactPhone must be at least 10 characters');
      });

      it('should validate numeric constraints', async () => {
        await expect(client.updateClient('test', { 
          apiConfig: { rateLimit: 0 } 
        })).rejects.toThrow('apiConfig.rateLimit must be at least 1');

        await expect(client.updateClient('test', { 
          orderSettings: { deliveryRadius: -1 } 
        })).rejects.toThrow('orderSettings.deliveryRadius must be at least 0');
      });
    });
  });

  describe('getOrderById', () => {
    let client;

    beforeEach(() => {
      client = new Dispatch9Client({
        apiKey: 'test-key'
      });
      
      // Mock the _get method
      client._get = jest.fn();
    });

    it('should validate required orderId', async () => {
      await expect(client.getOrderById()).rejects.toThrow('orderId is required');
      await expect(client.getOrderById('')).rejects.toThrow('orderId is required');
      await expect(client.getOrderById(null)).rejects.toThrow('orderId is required');
    });

    it('should validate orderId type', async () => {
      await expect(client.getOrderById(123)).rejects.toThrow('orderId must be a string');
      await expect(client.getOrderById({})).rejects.toThrow('orderId must be a string');
    });

    it('should validate ObjectId format', async () => {
      await expect(client.getOrderById('invalid-id')).rejects.toThrow('orderId must be a valid ObjectId');
      await expect(client.getOrderById('507f1f77bcf86cd79943901')).rejects.toThrow('orderId must be a valid ObjectId'); // too short
      await expect(client.getOrderById('507f1f77bcf86cd799439011g')).rejects.toThrow('orderId must be a valid ObjectId'); // invalid char
    });

    it('should call _get with correct URL for basic request', async () => {
      const orderId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: orderId });

      await client.getOrderById(orderId);

      expect(client._get).toHaveBeenCalledWith('/v1/orders/507f1f77bcf86cd799439011');
    });

    it('should handle populate option', async () => {
      const orderId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: orderId });

      await client.getOrderById(orderId, { populate: 'client,pickupLocation' });

      expect(client._get).toHaveBeenCalledWith('/v1/orders/507f1f77bcf86cd799439011?populate=client%2CpickupLocation');
    });

    it('should handle includeJobs option', async () => {
      const orderId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: orderId });

      await client.getOrderById(orderId, { includeJobs: true });

      expect(client._get).toHaveBeenCalledWith('/v1/orders/507f1f77bcf86cd799439011?includeJobs=true');
    });

    it('should handle multiple options', async () => {
      const orderId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: orderId });

      await client.getOrderById(orderId, { 
        populate: 'client,workers.worker', 
        includeJobs: true 
      });

      expect(client._get).toHaveBeenCalledWith('/v1/orders/507f1f77bcf86cd799439011?populate=client%2Cworkers.worker&includeJobs=true');
    });

    it('should validate populate option type', async () => {
      await expect(client.getOrderById('507f1f77bcf86cd799439011', { 
        populate: 123 
      })).rejects.toThrow('populate must be a string');
    });

    it('should validate includeJobs option type', async () => {
      await expect(client.getOrderById('507f1f77bcf86cd799439011', { 
        includeJobs: 'true' 
      })).rejects.toThrow('includeJobs must be a boolean');
    });
  });

  describe('getClientById', () => {
    let client;

    beforeEach(() => {
      client = new Dispatch9Client({
        apiKey: 'test-key'
      });
      
      // Mock the _get method
      client._get = jest.fn();
    });

    it('should validate required clientId', async () => {
      await expect(client.getClientById()).rejects.toThrow('clientId is required');
      await expect(client.getClientById('')).rejects.toThrow('clientId is required');
      await expect(client.getClientById(null)).rejects.toThrow('clientId is required');
    });

    it('should validate clientId type', async () => {
      await expect(client.getClientById(123)).rejects.toThrow('clientId must be a string');
      await expect(client.getClientById({})).rejects.toThrow('clientId must be a string');
    });

    it('should validate ObjectId format', async () => {
      await expect(client.getClientById('invalid-id')).rejects.toThrow('clientId must be a valid ObjectId');
      await expect(client.getClientById('507f1f77bcf86cd79943901')).rejects.toThrow('clientId must be a valid ObjectId'); // too short
      await expect(client.getClientById('507f1f77bcf86cd799439011g')).rejects.toThrow('clientId must be a valid ObjectId'); // invalid char
    });

    it('should call _get with correct URL for basic request', async () => {
      const clientId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: clientId });

      await client.getClientById(clientId);

      expect(client._get).toHaveBeenCalledWith('/v1/clients/507f1f77bcf86cd799439011');
    });

    it('should handle populate option', async () => {
      const clientId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: clientId });

      await client.getClientById(clientId, { populate: 'addresses,primaryAddress' });

      expect(client._get).toHaveBeenCalledWith('/v1/clients/507f1f77bcf86cd799439011?populate=addresses%2CprimaryAddress');
    });

    it('should handle includeStats option', async () => {
      const clientId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: clientId });

      await client.getClientById(clientId, { includeStats: true });

      expect(client._get).toHaveBeenCalledWith('/v1/clients/507f1f77bcf86cd799439011?includeStats=true');
    });

    it('should handle multiple options', async () => {
      const clientId = '507f1f77bcf86cd799439011';
      client._get.mockResolvedValue({ id: clientId });

      await client.getClientById(clientId, { 
        populate: 'addresses,billingAddress', 
        includeStats: true 
      });

      expect(client._get).toHaveBeenCalledWith('/v1/clients/507f1f77bcf86cd799439011?populate=addresses%2CbillingAddress&includeStats=true');
    });

    it('should validate populate option type', async () => {
      await expect(client.getClientById('507f1f77bcf86cd799439011', { 
        populate: 123 
      })).rejects.toThrow('populate must be a string');
    });

    it('should validate includeStats option type', async () => {
      await expect(client.getClientById('507f1f77bcf86cd799439011', { 
        includeStats: 'true' 
      })).rejects.toThrow('includeStats must be a boolean');
    });
  });

  describe('Client Authentication', () => {
    let client;

    beforeEach(() => {
      client = new Dispatch9Client({
        apiKey: 'test-key'
      });
      
      // Mock HTTP methods
      client._post = jest.fn();
      client._get = jest.fn();
    });

    describe('loginClient', () => {
      it('should validate required credentials object', async () => {
        await expect(client.loginClient()).rejects.toThrow('credentials object is required');
        await expect(client.loginClient(null)).rejects.toThrow('credentials object is required');
      });

      it('should validate required identifier', async () => {
        await expect(client.loginClient({})).rejects.toThrow('identifier is required');
        await expect(client.loginClient({ identifier: '' })).rejects.toThrow('identifier is required');
      });

      it('should validate identifier type', async () => {
        await expect(client.loginClient({ identifier: 123 })).rejects.toThrow('identifier must be a string');
      });

      it('should validate required password', async () => {
        await expect(client.loginClient({ identifier: 'test@example.com' })).rejects.toThrow('password is required');
        await expect(client.loginClient({ identifier: 'test@example.com', password: '' })).rejects.toThrow('password is required');
      });

      it('should validate password type', async () => {
        await expect(client.loginClient({ 
          identifier: 'test@example.com', 
          password: 123 
        })).rejects.toThrow('password must be a string');
      });

      it('should validate providerId type', async () => {
        await expect(client.loginClient({
          identifier: 'test@example.com',
          password: 'password',
          providerId: 123
        })).rejects.toThrow('providerId must be a string');
      });

      it('should validate email format', async () => {
        await expect(client.loginClient({
          identifier: 'invalid-email',
          password: 'password'
        })).rejects.toThrow('identifier must be a valid email address or phone number');
      });

      it('should validate phone format', async () => {
        await expect(client.loginClient({
          identifier: '0', // Invalid: starts with 0
          password: 'password'
        })).rejects.toThrow('identifier must be a valid email address or phone number');
        
        await expect(client.loginClient({
          identifier: 'abc', // Invalid: contains letters
          password: 'password'
        })).rejects.toThrow('identifier must be a valid email address or phone number');
      });

      it('should accept valid email format', async () => {
        client._post.mockResolvedValue({ success: true });

        await client.loginClient({
          identifier: 'test@example.com',
          password: 'password'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/client-auth/login', {
          identifier: 'test@example.com',
          password: 'password'
        });
      });

      it('should accept valid phone format', async () => {
        client._post.mockResolvedValue({ success: true });

        await client.loginClient({
          identifier: '+1234567890',
          password: 'password'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/client-auth/login', {
          identifier: '+1234567890',
          password: 'password'
        });
      });

      it('should accept phone with formatting', async () => {
        client._post.mockResolvedValue({ success: true });

        await client.loginClient({
          identifier: '+1 (234) 567-8900',
          password: 'password'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/client-auth/login', {
          identifier: '+1 (234) 567-8900',
          password: 'password'
        });
      });

      it('should include providerId when provided', async () => {
        client._post.mockResolvedValue({ success: true });

        await client.loginClient({
          identifier: 'test@example.com',
          password: 'password',
          providerId: '507f1f77bcf86cd799439011'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/client-auth/login', {
          identifier: 'test@example.com',
          password: 'password',
          providerId: '507f1f77bcf86cd799439011'
        });
      });
    });

    describe('selectClientProvider', () => {
      it('should validate required selection object', async () => {
        await expect(client.selectClientProvider()).rejects.toThrow('selection object is required');
        await expect(client.selectClientProvider(null)).rejects.toThrow('selection object is required');
      });

      it('should validate required clientId', async () => {
        await expect(client.selectClientProvider({})).rejects.toThrow('clientId is required');
        await expect(client.selectClientProvider({ clientId: '' })).rejects.toThrow('clientId is required');
      });

      it('should validate clientId type', async () => {
        await expect(client.selectClientProvider({ clientId: 123 })).rejects.toThrow('clientId must be a string');
      });

      it('should validate required providerId', async () => {
        await expect(client.selectClientProvider({ 
          clientId: '507f1f77bcf86cd799439011' 
        })).rejects.toThrow('providerId is required');
      });

      it('should validate providerId type', async () => {
        await expect(client.selectClientProvider({
          clientId: '507f1f77bcf86cd799439011',
          providerId: 123
        })).rejects.toThrow('providerId must be a string');
      });

      it('should validate ObjectId format for clientId', async () => {
        await expect(client.selectClientProvider({
          clientId: 'invalid-id',
          providerId: '507f1f77bcf86cd799439012'
        })).rejects.toThrow('clientId must be a valid ObjectId');
      });

      it('should validate ObjectId format for providerId', async () => {
        await expect(client.selectClientProvider({
          clientId: '507f1f77bcf86cd799439011',
          providerId: 'invalid-id'
        })).rejects.toThrow('providerId must be a valid ObjectId');
      });

      it('should call API with valid parameters', async () => {
        client._post.mockResolvedValue({ success: true });

        await client.selectClientProvider({
          clientId: '507f1f77bcf86cd799439011',
          providerId: '507f1f77bcf86cd799439012'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/client-auth/select-provider', {
          clientId: '507f1f77bcf86cd799439011',
          providerId: '507f1f77bcf86cd799439012'
        });
      });
    });

    describe('verifyClientLoginOTP', () => {
      it('should validate required verification object', async () => {
        await expect(client.verifyClientLoginOTP()).rejects.toThrow('verification object is required');
        await expect(client.verifyClientLoginOTP(null)).rejects.toThrow('verification object is required');
      });

      it('should validate required clientId', async () => {
        await expect(client.verifyClientLoginOTP({})).rejects.toThrow('clientId is required');
        await expect(client.verifyClientLoginOTP({ clientId: '' })).rejects.toThrow('clientId is required');
      });

      it('should validate clientId type', async () => {
        await expect(client.verifyClientLoginOTP({ clientId: 123 })).rejects.toThrow('clientId must be a string');
      });

      it('should validate required otp', async () => {
        await expect(client.verifyClientLoginOTP({
          clientId: '507f1f77bcf86cd799439011'
        })).rejects.toThrow('otp is required');
      });

      it('should validate otp type', async () => {
        await expect(client.verifyClientLoginOTP({
          clientId: '507f1f77bcf86cd799439011',
          otp: 123456
        })).rejects.toThrow('otp must be a string');
      });

      it('should validate ObjectId format', async () => {
        await expect(client.verifyClientLoginOTP({
          clientId: 'invalid-id',
          otp: '123456'
        })).rejects.toThrow('clientId must be a valid ObjectId');
      });

      it('should validate OTP format', async () => {
        await expect(client.verifyClientLoginOTP({
          clientId: '507f1f77bcf86cd799439011',
          otp: '12345'  // Too short
        })).rejects.toThrow('otp must be a 6-digit number');

        await expect(client.verifyClientLoginOTP({
          clientId: '507f1f77bcf86cd799439011',
          otp: '1234567'  // Too long
        })).rejects.toThrow('otp must be a 6-digit number');

        await expect(client.verifyClientLoginOTP({
          clientId: '507f1f77bcf86cd799439011',
          otp: '12345a'  // Contains letter
        })).rejects.toThrow('otp must be a 6-digit number');
      });

      it('should call API with valid parameters', async () => {
        client._post.mockResolvedValue({ success: true });

        await client.verifyClientLoginOTP({
          clientId: '507f1f77bcf86cd799439011',
          otp: '123456'
        });

        expect(client._post).toHaveBeenCalledWith('/v1/client-auth/verify-login-otp', {
          clientId: '507f1f77bcf86cd799439011',
          otp: '123456'
        });
      });
    });

    describe('getClientProfile', () => {
      it('should call API without parameters', async () => {
        client._get.mockResolvedValue({ id: 'client-123' });

        await client.getClientProfile();

        expect(client._get).toHaveBeenCalledWith('/v1/client-auth/profile');
      });
    });
  });

  describe('Helper Methods', () => {
    let client;

    beforeEach(() => {
      client = new Dispatch9Client({
        apiKey: 'test-key'
      });
    });

    it('should validate email format correctly', () => {
      expect(client._isValidEmail('test@example.com')).toBe(true);
      expect(client._isValidEmail('user.name+tag@domain.co.uk')).toBe(true);
      expect(client._isValidEmail('invalid-email')).toBe(false);
      expect(client._isValidEmail('test@')).toBe(false);
      expect(client._isValidEmail('@example.com')).toBe(false);
    });

    it('should validate URL format correctly', () => {
      expect(client._isValidUrl('https://example.com')).toBe(true);
      expect(client._isValidUrl('http://localhost:3000')).toBe(true);
      expect(client._isValidUrl('https://subdomain.example.com/path?query=1')).toBe(true);
      expect(client._isValidUrl('invalid-url')).toBe(false);
      expect(client._isValidUrl('ftp://example.com')).toBe(true); // Valid URL, just not HTTP
    });
  });
}); 