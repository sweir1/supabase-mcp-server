#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import * as database from './tools/database.js';
import * as auth from './tools/auth.js';
import * as storage from './tools/storage.js';

const TOOLS: Tool[] = [
  {
    name: 'supabase_query',
    description: 'Advanced PostgreSQL querying via PostgREST with filtering, pagination, sorting, and relational data. Supports 23+ operators including comparisons (eq, gt, gte, lt, lte), patterns (like, ilike), arrays (in, ov), ranges (between), JSON/JSONB (cs, cd), and negations (not.*). Includes count aggregation (select: "count(*)") and embedded resources for joining related tables (select: "*, orders(*), profiles(*)"). Limited to COUNT aggregation only - SUM, AVG, MAX, MIN require RPC functions.',
    inputSchema: {
      type: 'object',
      properties: {
        table: { type: 'string', description: 'Table name to query' },
        select: { type: 'string', description: 'Columns to select (default: *). Supports embedded resources for joins: "*, orders(*), profiles(*)" or count queries: "count(*)"' },
        filters: {
          type: 'object',
          description: 'Filter conditions. Supports: eq.value, neq.value, gt.value, gte.value, lt.value, lte.value, like.pattern, ilike.pattern, in.(val1,val2), between.(min,max), not.eq.value, not.gt.value, not.gte.value, not.lt.value, not.lte.value, not.like.pattern, not.ilike.pattern, not.in.(val1,val2), not.is.null, is.null. JSON operators (cs.{object}, cd.{object}, ov.[array]) require JSONB/array column types.',
          additionalProperties: true
        },
        limit: { type: 'number', description: 'Maximum number of rows to return' },
        offset: { type: 'number', description: 'Number of rows to skip' },
        order: {
          type: 'object',
          properties: {
            column: { type: 'string' },
            ascending: { type: 'boolean' }
          }
        }
      },
      required: ['table'],
    },
  },
  {
    name: 'supabase_insert',
    description: 'Insert one or multiple records into a Supabase table',
    inputSchema: {
      type: 'object',
      properties: {
        table: { type: 'string', description: 'Table name to insert into' },
        data: {
          type: ['object', 'array'],
          description: 'Record(s) to insert'
        },
        returning: {
          type: 'boolean',
          description: 'Return inserted records (default: true)'
        },
        onConflict: {
          type: 'string',
          description: 'Column name for upsert on conflict'
        },
      },
      required: ['table', 'data'],
    },
  },
  {
    name: 'supabase_update',
    description: 'Update records in a Supabase table with filters',
    inputSchema: {
      type: 'object',
      properties: {
        table: { type: 'string', description: 'Table name to update' },
        data: {
          type: 'object',
          description: 'Fields to update'
        },
        filters: {
          type: 'object',
          description: 'Filter conditions',
          additionalProperties: true
        },
        returning: {
          type: 'boolean',
          description: 'Return updated records (default: true)'
        },
      },
      required: ['table', 'data', 'filters'],
    },
  },
  {
    name: 'supabase_delete',
    description: 'Delete records from a Supabase table with filters',
    inputSchema: {
      type: 'object',
      properties: {
        table: { type: 'string', description: 'Table name to delete from' },
        filters: {
          type: 'object',
          description: 'Filter conditions',
          additionalProperties: true
        },
        returning: {
          type: 'boolean',
          description: 'Return deleted records (default: false)'
        },
      },
      required: ['table', 'filters'],
    },
  },
  {
    name: 'supabase_rpc',
    description: 'Execute a PostgreSQL function/stored procedure',
    inputSchema: {
      type: 'object',
      properties: {
        functionName: { type: 'string', description: 'Function name to execute' },
        args: {
          type: 'object',
          description: 'Function arguments',
          additionalProperties: true
        },
      },
      required: ['functionName'],
    },
  },
  {
    name: 'supabase_create_user',
    description: 'Create a new user with the admin API (service key required)',
    inputSchema: {
      type: 'object',
      properties: {
        email: { type: 'string', description: 'User email address' },
        password: { type: 'string', description: 'User password (optional)' },
        emailConfirm: {
          type: 'boolean',
          description: 'Auto-confirm email (default: true)'
        },
        userMetadata: {
          type: 'object',
          description: 'User metadata',
          additionalProperties: true
        },
        appMetadata: {
          type: 'object',
          description: 'App metadata (admin only)',
          additionalProperties: true
        },
      },
      required: ['email'],
    },
  },
  {
    name: 'supabase_list_users',
    description: 'List all users with pagination',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'number', description: 'Page number (default: 1)' },
        perPage: { type: 'number', description: 'Users per page (default: 100)' },
      },
    },
  },
  {
    name: 'supabase_get_user',
    description: 'Get a specific user by ID',
    inputSchema: {
      type: 'object',
      properties: {
        userId: { type: 'string', description: 'User ID (UUID)' },
      },
      required: ['userId'],
    },
  },
  {
    name: 'supabase_update_user',
    description: 'Update a user\'s information',
    inputSchema: {
      type: 'object',
      properties: {
        userId: { type: 'string', description: 'User ID to update' },
        email: { type: 'string', description: 'New email address' },
        password: { type: 'string', description: 'New password' },
        emailConfirm: { type: 'boolean', description: 'Confirm email' },
        phoneConfirm: { type: 'boolean', description: 'Confirm phone' },
        userMetadata: {
          type: 'object',
          description: 'User metadata',
          additionalProperties: true
        },
        appMetadata: {
          type: 'object',
          description: 'App metadata',
          additionalProperties: true
        },
      },
      required: ['userId'],
    },
  },
  {
    name: 'supabase_delete_user',
    description: 'Delete a user permanently',
    inputSchema: {
      type: 'object',
      properties: {
        userId: { type: 'string', description: 'User ID to delete' },
      },
      required: ['userId'],
    },
  },
  {
    name: 'supabase_generate_link',
    description: 'Generate magic link, recovery link, or invite link',
    inputSchema: {
      type: 'object',
      properties: {
        email: { type: 'string', description: 'User email' },
        type: {
          type: 'string',
          enum: ['magiclink', 'recovery', 'invite', 'signup', 'email_change', 'phone_change'],
          description: 'Link type (default: magiclink). Types: magiclink=login, recovery=password reset, invite=new user invitation, signup=confirm signup, email_change=confirm email change, phone_change=confirm phone change'
        },
        redirectTo: {
          type: 'string',
          description: 'URL to redirect to after link is clicked (optional)'
        },
      },
      required: ['email'],
    },
  },
  {
    name: 'supabase_upload_file',
    description: 'Upload a file to Supabase storage',
    inputSchema: {
      type: 'object',
      properties: {
        bucket: { type: 'string', description: 'Storage bucket name' },
        path: { type: 'string', description: 'File path in bucket' },
        file: { type: 'string', description: 'Base64 encoded file content' },
        contentType: { type: 'string', description: 'MIME type' },
        upsert: {
          type: 'boolean',
          description: 'Overwrite if exists (default: false)'
        },
      },
      required: ['bucket', 'path', 'file'],
    },
  },
  {
    name: 'supabase_download_file',
    description: 'Download a file from Supabase storage',
    inputSchema: {
      type: 'object',
      properties: {
        bucket: { type: 'string', description: 'Storage bucket name' },
        path: { type: 'string', description: 'File path in bucket' },
      },
      required: ['bucket', 'path'],
    },
  },
  {
    name: 'supabase_list_files',
    description: 'List files in a storage bucket or folder',
    inputSchema: {
      type: 'object',
      properties: {
        bucket: { type: 'string', description: 'Storage bucket name' },
        path: { type: 'string', description: 'Folder path (default: root)' },
        limit: { type: 'number', description: 'Max files to return' },
        offset: { type: 'number', description: 'Number of files to skip' },
        sortBy: {
          type: 'object',
          properties: {
            column: {
              type: 'string',
              enum: ['name', 'created_at', 'updated_at']
            },
            order: {
              type: 'string',
              enum: ['asc', 'desc']
            }
          }
        },
      },
      required: ['bucket'],
    },
  },
  {
    name: 'supabase_delete_file',
    description: 'Delete file(s) from storage',
    inputSchema: {
      type: 'object',
      properties: {
        bucket: { type: 'string', description: 'Storage bucket name' },
        paths: {
          type: ['string', 'array'],
          description: 'File path(s) to delete'
        },
      },
      required: ['bucket', 'paths'],
    },
  },
  {
    name: 'supabase_create_signed_url',
    description: 'Create a temporary signed URL for private files',
    inputSchema: {
      type: 'object',
      properties: {
        bucket: { type: 'string', description: 'Storage bucket name' },
        path: { type: 'string', description: 'File path' },
        expiresIn: {
          type: 'number',
          description: 'Expiration in seconds (default: 3600)'
        },
      },
      required: ['bucket', 'path'],
    },
  },
  {
    name: 'supabase_get_public_url',
    description: 'Get public URL for files in public buckets',
    inputSchema: {
      type: 'object',
      properties: {
        bucket: { type: 'string', description: 'Public bucket name' },
        path: { type: 'string', description: 'File path' },
      },
      required: ['bucket', 'path'],
    },
  },
  {
    name: 'supabase_list_buckets',
    description: 'List all storage buckets',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'supabase_discover_openapi',
    description: 'Discover database schema via PostgREST OpenAPI endpoint',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'supabase_discover_tables',
    description: 'Discover all existing data tables with sample data and columns. Uses OpenAPI schema discovery internally, then enriches with actual table data. Categorizes tables automatically (user, content, ecommerce, etc). Only shows tables accessible via PostgREST.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'supabase_discover_columns',
    description: 'Discover columns in a specific table by querying it',
    inputSchema: {
      type: 'object',
      properties: {
        tableName: { type: 'string', description: 'Name of the table to inspect' },
      },
      required: ['tableName'],
    },
  },
];

class SupabaseMCPServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'supabase-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: TOOLS,
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        let result;
        switch (name) {
          case 'supabase_query':
            result = await database.queryTable(args as any);
            break;
          case 'supabase_insert':
            result = await database.insertRecords(args as any);
            break;
          case 'supabase_update':
            result = await database.updateRecords(args as any);
            break;
          case 'supabase_delete':
            result = await database.deleteRecords(args as any);
            break;
          case 'supabase_rpc':
            result = await database.executeRpc(args as any);
            break;
          case 'supabase_create_user':
            result = await auth.createUser(args as any);
            break;
          case 'supabase_list_users':
            result = await auth.listUsers(args as any);
            break;
          case 'supabase_get_user':
            result = await auth.getUserById((args as any).userId);
            break;
          case 'supabase_update_user':
            result = await auth.updateUser(args as any);
            break;
          case 'supabase_delete_user':
            result = await auth.deleteUser((args as any).userId);
            break;
          case 'supabase_generate_link':
            result = await auth.generateMagicLink(args as any);
            break;
          case 'supabase_upload_file':
            result = await storage.uploadFile(args as any);
            break;
          case 'supabase_download_file':
            result = await storage.downloadFile(args as any);
            break;
          case 'supabase_list_files':
            result = await storage.listFiles(args as any);
            break;
          case 'supabase_delete_file':
            result = await storage.deleteFile(args as any);
            break;
          case 'supabase_create_signed_url':
            result = await storage.createSignedUrl(args as any);
            break;
          case 'supabase_get_public_url':
            result = await storage.getPublicUrl(args as any);
            break;
          case 'supabase_list_buckets':
            result = await storage.listBuckets();
            break;
          case 'supabase_discover_openapi':
            result = await database.discoverViaOpenAPI();
            break;
          case 'supabase_discover_tables':
            result = await database.discoverCommonTables();
            break;
          case 'supabase_discover_columns':
            result = await database.discoverTableColumns((args as any).tableName);
            break;
          default:
            throw new Error(`Unknown tool: ${name}`);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : String(error)}`,
            },
          ],
        };
      }
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Supabase MCP server running on stdio');
  }
}

const server = new SupabaseMCPServer();
server.run().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});