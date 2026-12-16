import mongoose from 'mongoose';
import User from '../models/User.js';

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function toPlainUser(doc) {
  if (!doc) {
    return null;
  }
  return {
    id: doc.id ?? doc._id.toString(),
    name: doc.name,
    email: doc.email,
    password: doc.password,
  };
}

export function sanitizeUser(user) {
  if (!user) {
    return null;
  }
  return {
    id: user.id ?? user._id?.toString(),
    name: user.name,
    email: user.email,
  };
}

export async function findUserByEmail(email) {
  const normalized = normalizeEmail(email);
  const doc = await User.findOne({ email: normalized }).lean();
  return toPlainUser(doc);
}

export async function findUserById(id) {
  if (!mongoose.isValidObjectId(id)) {
    return null;
  }
  const doc = await User.findById(id).lean();
  return toPlainUser(doc);
}

export async function createUser({ name, email, password }) {
  const normalizedEmail = normalizeEmail(email);

  try {
    const doc = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });
    return toPlainUser(doc.toObject());
  } catch (err) {
    if (err?.code === 11000) {
      const error = new Error('An account with this email already exists.');
      error.statusCode = 409;
      throw error;
    }
    throw err;
  }
}
