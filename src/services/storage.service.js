const crypto = require('crypto');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const LOCAL_FALLBACK_ROOT = path.join(os.tmpdir(), 'applytrack-private-docs');

let supabaseClient = null;

const isSupabaseStorageConfigured = () =>
  Boolean(env.supabase.url && env.supabase.serviceRoleKey && env.supabase.storageBucket);

const getSupabaseClient = () => {
  if (!isSupabaseStorageConfigured()) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(env.supabase.url, env.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
};

const hasPdfMagicBytes = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
};

const buildStoragePath = (userId) => `documents/user_${userId}/${crypto.randomUUID()}.pdf`;

const uploadPdf = async (userId, buffer) => {
  const storagePath = buildStoragePath(userId);
  const client = getSupabaseClient();

  if (client) {
    const { error } = await client.storage
      .from(env.supabase.storageBucket)
      .upload(storagePath, buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (error) {
      throw new AppError(`Gagal mengunggah PDF ke Supabase Storage: ${error.message}`, 502);
    }

    return storagePath;
  }

  // Fallback lokal (dev/test tanpa service role key)
  const fullPath = path.join(LOCAL_FALLBACK_ROOT, storagePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
  return storagePath;
};

const downloadPdf = async (storagePath) => {
  const client = getSupabaseClient();

  if (client) {
    const { data, error } = await client.storage
      .from(env.supabase.storageBucket)
      .download(storagePath);

    if (error || !data) {
      throw new AppError('Berkas PDF tidak ditemukan di penyimpanan cloud.', 404);
    }

    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  const fullPath = path.join(LOCAL_FALLBACK_ROOT, storagePath);
  try {
    return await fs.readFile(fullPath);
  } catch {
    throw new AppError('Berkas PDF tidak ditemukan di penyimpanan server.', 404);
  }
};

const copyPdf = async (existingPath, userId) => {
  const newPath = buildStoragePath(userId);
  const client = getSupabaseClient();

  if (client) {
    const { error } = await client.storage
      .from(env.supabase.storageBucket)
      .copy(existingPath, newPath);

    if (error) {
      throw new AppError(`Gagal menggandakan snapshot PDF di Supabase Storage: ${error.message}`, 502);
    }

    return newPath;
  }

  const sourceFullPath = path.join(LOCAL_FALLBACK_ROOT, existingPath);
  const destFullPath = path.join(LOCAL_FALLBACK_ROOT, newPath);
  await fs.mkdir(path.dirname(destFullPath), { recursive: true });
  await fs.copyFile(sourceFullPath, destFullPath);
  return newPath;
};

const deletePdf = async (storagePath) => {
  if (!storagePath) return;
  const client = getSupabaseClient();

  if (client) {
    await client.storage.from(env.supabase.storageBucket).remove([storagePath]);
    return;
  }

  const fullPath = path.join(LOCAL_FALLBACK_ROOT, storagePath);
  await fs.unlink(fullPath).catch(() => {});
};

module.exports = {
  isSupabaseStorageConfigured,
  hasPdfMagicBytes,
  uploadPdf,
  downloadPdf,
  copyPdf,
  deletePdf,
};
