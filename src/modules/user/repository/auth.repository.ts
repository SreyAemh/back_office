import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from "uuid";
import { crmDb } from '../../../core/db/db';
import { ProfileInputUpdate, User, UserInput } from '../dtos/types/auth.type';
import { AppError } from '../../../core/middlewares/errorHandler';
import { HttpStatus } from '../../../core/http/httpStatus';

// -----------------------
// Find user by email
// -----------------------
export const findByEmail = async (email: string): Promise<User | null> => {
  try {
    const [rows]: any = await crmDb.execute(
      'SELECT * FROM user WHERE email = ?',
      [email]
    );
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    // throw new AppError(`Error finding user by email: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};

// -----------------------
// Find user by username
// -----------------------
export const findByUsername = async (username: string): Promise<User | null> => {
  try {
    const [rows]: any = await crmDb.execute(
      'SELECT * FROM user WHERE username = ?',
      [username]
    );
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    // throw new AppError(`Error finding user by username: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};

// -----------------------
// Find user by name
// -----------------------
export const findByName = async (name: string): Promise<User | null> => {
  try {
    const [rows]: any = await crmDb.execute(
      'SELECT * FROM user WHERE name = ?',
      [name]
    );
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    // throw new AppError(`Error finding user by name: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};

// -----------------------
// Find user by ID
// -----------------------
export const findById = async (id: string): Promise<User | null> => {
  try {
    const [rows]: any = await crmDb.execute(
      'SELECT id, name, role, email, username, password, created_at, updated_at, image FROM user WHERE id = ?',
      [id]
    );
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    // throw new AppError(`Error finding user by ID: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};

// -----------------------
// Create a new user
// -----------------------
export const createUser = async (userData: UserInput): Promise<User> => {
  try {
    const {name, username, email, password, role } = userData;

    const id = uuidv4();

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // ✅ Corrected query (use backticks for reserved table name, match placeholders)
    const [result]: any = await crmDb.execute(
      'INSERT INTO `user` (id, name, username, email, password, role) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, username, email, hashedPassword, role]
    );

    // Find user by id (uuid, not result.insertId)
    const newUser = await findById(id);
    if (!newUser) {
      throw new AppError('Failed to create user', HttpStatus.INTERNAL_SERVER_ERROR);
    }

    return newUser;
  } catch (error) {
    // throw new AppError(`Error creating user: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};

// -----------------------
// Compare password
// -----------------------
export const comparePassword = async (email: string, candidatePassword: string): Promise<boolean> => {
  try {
    const user = await findByEmail(email);
    if (!user) {
      return false;
    }

    return await bcrypt.compare(candidatePassword, user.password);
  } catch (error) {
    // throw new AppError(`Error comparing passwords: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR);
    throw error;
  }
};

// -----------------------
// Change Password 
// -----------------------
export const changePasswordRepo = async (
  userId: string,
  oldPassword: string,
  newPassword: string
): Promise<boolean> => {
  
  // 1. Get user from DB
  const user = await findById(userId);
  if (!user) throw new AppError('User not found', HttpStatus.INTERNAL_SERVER_ERROR);

  // 2. Verify old password
  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) throw new AppError('Old password is incorrect', HttpStatus.INTERNAL_SERVER_ERROR);

  // 3. Hash new password
  const saltRounds = 12;
  const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

  // 4. Update password in DB
  const [result]: any = await crmDb.execute(
    'UPDATE user SET password = ? WHERE id = ?',
    [hashedPassword, userId]
  );

  return result.affectedRows > 0;
};

// -----------------------
// Update profile 
// -----------------------
export const updateProfileRepo = async (
  userId: string,
  userData: Omit<ProfileInputUpdate, "image"> & {image?: string | null | undefined}
): Promise<User | null> => {
  
  const userKeys = Object.keys(userData) as Array<keyof User>;
  const userValues = Object.values(userData);

  if (userKeys.length === 0) { // no key exists
    return findById(userId); // nothing to update
  }

  userValues.push(userId);
  await crmDb.execute(`UPDATE \`user\` SET ${userKeys.map(k => `${k} = ?`).join(", ")} WHERE id = ?`, userValues);

  return findById(userId);
};
