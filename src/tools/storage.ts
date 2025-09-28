import { z } from 'zod';
import { supabase } from '../supabase-client.js';
import { formatError } from '../utils/error-handler.js';
import { storageUploadSchema, storageListSchema, signedUrlSchema } from '../utils/validation.js';

export async function uploadFile(params: z.infer<typeof storageUploadSchema>) {
  try {
    const validated = storageUploadSchema.parse(params);

    const fileBuffer = Buffer.from(validated.file, 'base64');

    const { data, error } = await supabase.storage
      .from(validated.bucket)
      .upload(validated.path, fileBuffer, {
        contentType: validated.contentType,
        upsert: validated.upsert,
      });

    if (error) {
      throw error;
    }

    return {
      success: true,
      path: data.path,
      id: data.id,
      fullPath: data.fullPath,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function downloadFile(params: { bucket: string; path: string }) {
  try {
    const { data, error } = await supabase.storage
      .from(params.bucket)
      .download(params.path);

    if (error) {
      throw error;
    }

    const buffer = await data.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');

    return {
      success: true,
      data: base64,
      size: buffer.byteLength,
      contentType: data.type,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function listFiles(params: z.infer<typeof storageListSchema>) {
  try {
    const validated = storageListSchema.parse(params);

    const { data, error } = await supabase.storage
      .from(validated.bucket)
      .list(validated.path, {
        limit: validated.limit,
        offset: validated.offset,
        sortBy: validated.sortBy ? {
          column: validated.sortBy.column,
          order: validated.sortBy.order,
        } : undefined,
      });

    if (error) {
      throw error;
    }

    return {
      success: true,
      files: data.map((file) => ({
        name: file.name,
        id: file.id,
        updated_at: file.updated_at,
        created_at: file.created_at,
        last_accessed_at: file.last_accessed_at,
        metadata: file.metadata,
      })),
      total: data.length,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function deleteFile(params: { bucket: string; paths: string | string[] }) {
  try {
    const pathsArray = Array.isArray(params.paths) ? params.paths : [params.paths];

    const { data, error } = await supabase.storage
      .from(params.bucket)
      .remove(pathsArray);

    if (error) {
      throw error;
    }

    return {
      success: true,
      deleted: data,
      count: data.length,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function createSignedUrl(params: z.infer<typeof signedUrlSchema>) {
  try {
    const validated = signedUrlSchema.parse(params);

    const { data, error } = await supabase.storage
      .from(validated.bucket)
      .createSignedUrl(validated.path, validated.expiresIn);

    if (error) {
      throw error;
    }

    return {
      success: true,
      signedUrl: data.signedUrl,
      expiresIn: validated.expiresIn,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function getPublicUrl(params: { bucket: string; path: string }) {
  try {
    const { data } = supabase.storage
      .from(params.bucket)
      .getPublicUrl(params.path);

    return {
      success: true,
      publicUrl: data.publicUrl,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function createBucket(params: {
  name: string;
  public?: boolean;
  fileSizeLimit?: number;
  allowedMimeTypes?: string[];
}) {
  try {
    const { data, error } = await supabase.storage.createBucket(params.name, {
      public: params.public ?? false,
      fileSizeLimit: params.fileSizeLimit,
      allowedMimeTypes: params.allowedMimeTypes,
    });

    if (error) {
      throw error;
    }

    return {
      success: true,
      bucket: data,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function listBuckets() {
  try {
    const { data, error } = await supabase.storage.listBuckets();

    if (error) {
      throw error;
    }

    return {
      success: true,
      buckets: data.map((bucket) => ({
        id: bucket.id,
        name: bucket.name,
        owner: bucket.owner,
        public: bucket.public,
        created_at: bucket.created_at,
        updated_at: bucket.updated_at,
      })),
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}