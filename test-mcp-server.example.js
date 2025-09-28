#!/usr/bin/env node

import { spawn } from 'child_process';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

class SupabaseMCPTester {
  constructor() {
    this.client = null;
  }

  async start() {
    console.log('🚀 Starting Supabase MCP Server Test...\n');

    try {
      // Create client transport that spawns the server
      const transport = new StdioClientTransport({
        command: 'node',
        args: ['dist/index.js'],
        env: {
          ...process.env,
          SUPABASE_URL: process.env.SUPABASE_URL || 'https://your-project.supabase.co',
          SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY || 'your-service-role-key-here'
        }
      });

      // Initialize client
      this.client = new Client({
        name: 'supabase-test-client',
        version: '1.0.0'
      }, {
        capabilities: {}
      });

      await this.client.connect(transport);
      console.log('✅ Connected to MCP server\n');

      // Run tests
      await this.runTests();

    } catch (error) {
      console.error('❌ Test failed:', error);
    } finally {
      await this.cleanup();
    }
  }

  async runTests() {
    console.log('📋 Running Supabase MCP Tests...\n');

    // Test 1: List available tools
    await this.testListTools();

    // Test 2: Database operations
    await this.testDatabaseOperations();

    // Test 3: Authentication operations
    await this.testAuthOperations();

    // Test 4: Storage operations
    await this.testStorageOperations();

    // Test 5: Schema discovery (the REAL methods!)
    await this.testSchemaDiscovery();
  }

  async testListTools() {
    console.log('🔧 Testing: List Available Tools');
    try {
      const result = await this.client.listTools();
      console.log(`Found ${result.tools.length} tools:`);
      result.tools.forEach(tool => {
        console.log(`  - ${tool.name}: ${tool.description}`);
      });
      console.log('');
    } catch (error) {
      console.error('❌ List tools failed:', error.message);
    }
  }

  async testDatabaseOperations() {
    console.log('💾 Testing: Database Operations');

    // Test query - Update these table names to match your database
    await this.callTool('supabase_query', {
      table: 'products', // Change to your table name
      select: '*',
      limit: 5
    }, 'Query products table');

    // Test query with filters
    await this.callTool('supabase_query', {
      table: 'orders', // Change to your table name
      select: 'id, status, created_at',
      filters: {
        status: 'pending'
      },
      limit: 3
    }, 'Query orders with status filter');

    // Test insert
    await this.callTool('supabase_insert', {
      table: 'products', // Change to your table name
      data: {
        name: 'Test Product',
        price: 99.99,
        description: 'A test product for MCP testing'
      },
      returning: true
    }, 'Insert test product');

    console.log('');
  }

  async testAuthOperations() {
    console.log('👤 Testing: Authentication Operations');

    // Test list users
    await this.callTool('supabase_list_users', {
      page: 1,
      perPage: 5
    }, 'List users');

    // Test create user
    await this.callTool('supabase_create_user', {
      email: `test-${Date.now()}@example.com`,
      password: 'TestPassword123!',
      emailConfirm: true,
      userMetadata: {
        full_name: 'Test User',
        test_created: new Date().toISOString()
      }
    }, 'Create test user');

    console.log('');
  }

  async testStorageOperations() {
    console.log('📁 Testing: Storage Operations');

    // Test list buckets
    await this.callTool('supabase_list_buckets', {}, 'List storage buckets');

    // Test list files (if buckets exist)
    await this.callTool('supabase_list_files', {
      bucket: 'test', // Change to your bucket name if you have one
      limit: 5
    }, 'List files in test bucket (may fail if bucket doesn\'t exist)');

    console.log('');
  }

  async testSchemaDiscovery() {
    console.log('🔍 Testing: Dynamic Schema Discovery Methods');

    // Test 1: OpenAPI discovery - Shows your actual API structure
    await this.callTool('supabase_discover_openapi', {}, 'Discover via PostgREST OpenAPI endpoint');

    // Test 2: Table discovery - Finds all your actual tables
    await this.callTool('supabase_discover_tables', {}, 'Discover all tables dynamically');

    // Test 3: Column discovery for a table (update table name to match yours)
    await this.callTool('supabase_discover_columns', {
      tableName: 'products' // Change to one of your actual table names
    }, 'Discover columns in products table');

    // Test 4: Column discovery for another table
    await this.callTool('supabase_discover_columns', {
      tableName: 'users' // Change to another actual table name
    }, 'Discover columns in users table');

    console.log('');
  }

  async callTool(toolName, args, description) {
    console.log(`  🔍 ${description}`);
    try {
      const result = await this.client.callTool({
        name: toolName,
        arguments: args
      });

      console.log(`    ✅ Result:`);
      if (result.content && result.content[0] && result.content[0].text) {
        const parsed = JSON.parse(result.content[0].text);
        console.log(`    ${JSON.stringify(parsed, null, 6)}`);
      } else {
        console.log(`    ${JSON.stringify(result, null, 6)}`);
      }
    } catch (error) {
      console.log(`    ❌ Error: ${error.message}`);
    }
    console.log('');
  }

  async cleanup() {
    console.log('🧹 Cleaning up...');

    if (this.client) {
      try {
        await this.client.close();
      } catch (error) {
        console.error('Error closing client:', error);
      }
    }

    console.log('✅ Cleanup complete');
  }
}

// Run the test
const tester = new SupabaseMCPTester();
tester.start().catch(console.error);

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n⏹️  Test interrupted');
  await tester.cleanup();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⏹️  Test terminated');
  await tester.cleanup();
  process.exit(0);
});