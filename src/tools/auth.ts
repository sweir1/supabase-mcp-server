import { z } from 'zod';
import { supabase } from '../supabase-client.js';
import { formatError } from '../utils/error-handler.js';
import { userCreateSchema, userUpdateSchema } from '../utils/validation.js';

export async function createUser(params: z.infer<typeof userCreateSchema>) {
  try {
    const validated = userCreateSchema.parse(params);

    const { data, error } = await supabase.auth.admin.createUser({
      email: validated.email,
      password: validated.password,
      email_confirm: validated.emailConfirm,
      user_metadata: validated.userMetadata,
      app_metadata: validated.appMetadata,
    });

    if (error) {
      throw error;
    }

    return {
      success: true,
      user: {
        id: data.user?.id,
        email: data.user?.email,
        phone: data.user?.phone,
        created_at: data.user?.created_at,
        updated_at: data.user?.updated_at,
        email_confirmed_at: data.user?.email_confirmed_at,
        phone_confirmed_at: data.user?.phone_confirmed_at,
        last_sign_in_at: data.user?.last_sign_in_at,
        role: data.user?.role,
        user_metadata: data.user?.user_metadata,
        app_metadata: data.user?.app_metadata,
        banned_until: (data.user as any)?.banned_until || null,
        deleted_at: (data.user as any)?.deleted_at || null,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function listUsers(params?: { page?: number; perPage?: number }) {
  try {
    const { data, error } = await supabase.auth.admin.listUsers({
      page: params?.page ?? 1,
      perPage: params?.perPage ?? 100,
    });

    if (error) {
      throw error;
    }

    return {
      success: true,
      users: data.users.map((user) => ({
        id: user.id,
        email: user.email,
        phone: user.phone,
        created_at: user.created_at,
        updated_at: user.updated_at,
        email_confirmed_at: user.email_confirmed_at,
        phone_confirmed_at: user.phone_confirmed_at,
        last_sign_in_at: user.last_sign_in_at,
        role: user.role,
        user_metadata: user.user_metadata,
        app_metadata: user.app_metadata,
        banned_until: (user as any).banned_until || null,
        deleted_at: (user as any).deleted_at || null,
      })),
      pagination: {
        current_page: params?.page ?? 1,
        per_page: params?.perPage ?? 100,
        total_users: data.total ?? data.users.length,
        total_pages: Math.ceil((data.total ?? data.users.length) / (params?.perPage ?? 100)),
        has_more: data.users.length === (params?.perPage ?? 100)
      },
      total: data.total ?? data.users.length,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function getUserById(userId: string) {
  try {
    const { data, error } = await supabase.auth.admin.getUserById(userId);

    if (error) {
      throw error;
    }

    return {
      success: true,
      user: {
        id: data.user?.id,
        email: data.user?.email,
        phone: data.user?.phone,
        created_at: data.user?.created_at,
        updated_at: data.user?.updated_at,
        email_confirmed_at: data.user?.email_confirmed_at,
        phone_confirmed_at: data.user?.phone_confirmed_at,
        last_sign_in_at: data.user?.last_sign_in_at,
        role: data.user?.role,
        user_metadata: data.user?.user_metadata,
        app_metadata: data.user?.app_metadata,
        banned_until: (data.user as any)?.banned_until || null,
        deleted_at: (data.user as any)?.deleted_at || null,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function updateUser(params: z.infer<typeof userUpdateSchema>) {
  try {
    const validated = userUpdateSchema.parse(params);

    const updateData: any = {};
    if (validated.email) updateData.email = validated.email;
    if (validated.password) updateData.password = validated.password;
    if (validated.emailConfirm !== undefined) updateData.email_confirm = validated.emailConfirm;
    if (validated.phoneConfirm !== undefined) updateData.phone_confirm = validated.phoneConfirm;
    if (validated.userMetadata) updateData.user_metadata = validated.userMetadata;
    if (validated.appMetadata) updateData.app_metadata = validated.appMetadata;

    const { data, error } = await supabase.auth.admin.updateUserById(
      validated.userId,
      updateData
    );

    if (error) {
      throw error;
    }

    return {
      success: true,
      user: {
        id: data.user?.id,
        email: data.user?.email,
        updated_at: data.user?.updated_at,
        user_metadata: data.user?.user_metadata,
        app_metadata: data.user?.app_metadata,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function deleteUser(userId: string) {
  try {
    const { error } = await supabase.auth.admin.deleteUser(userId);

    if (error) {
      throw error;
    }

    return {
      success: true,
      message: `User ${userId} deleted successfully`,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function generateMagicLink(params: { email: string; type?: 'magiclink' | 'recovery' | 'invite'; redirectTo?: string }) {
  try {
    const { data, error } = await supabase.auth.admin.generateLink({
      type: params.type ?? 'magiclink',
      email: params.email,
      options: params.redirectTo ? { redirectTo: params.redirectTo } : undefined,
    });

    if (error) {
      throw error;
    }

    // Calculate expiration (typical Supabase magic links expire in 1 hour)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    return {
      success: true,
      link: data.properties?.action_link,
      email: params.email,
      type: params.type ?? 'magiclink',
      redirect_to: params.redirectTo || null,
      expires_at: expiresAt,
      valid_for_minutes: 60,
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}

export async function inviteUser(email: string) {
  try {
    const { data, error } = await supabase.auth.admin.inviteUserByEmail(email);

    if (error) {
      throw error;
    }

    return {
      success: true,
      user: {
        id: data.user?.id,
        email: data.user?.email,
        invited_at: data.user?.invited_at,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: formatError(error),
    };
  }
}