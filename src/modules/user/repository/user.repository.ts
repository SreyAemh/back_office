import { v4 as uuidv4 } from "uuid";
import bcrypt from 'bcryptjs';
import { crmDb } from "../../../core/db/db";
import { User, UserInput, UserInputUpdate } from "../dtos/types/auth.type";
import { Role } from "../../../core/constants/role";
import { AppError } from "../../../core/middlewares/errorHandler";
import { HttpStatus } from "../../../core/http/httpStatus";
import { eventBus, UserCreatedEventPayload } from "../../../core/utils/eventBus";

// -----------------------
// Create a new user
// -----------------------
export const createUserRepository = async (userData: UserInput): Promise<User> => {
    try {
        const { name, username, email, password, role } = userData;
        const id = uuidv4();

        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const [result]: any = await crmDb.execute(
            'INSERT INTO `user` (id, name, username, email, password, role) VALUES (?, ?, ?, ?, ?, ?)',
            [id, name, username, email, hashedPassword, role]
        );

        const newUser = await findById(id);
        if (!newUser) throw new AppError('Failed to create user', HttpStatus.BAD_REQUEST);

        if (role === Role.EXEC_SEO) {

          // NOTIFY other modules that a user was created
          const payload: UserCreatedEventPayload = {
              userId: newUser.id
          };
          eventBus.emit('userCreated', payload);
        };

        return newUser;
    } catch (error: any) {
        throw error;
    };
};



// -----------------------
// Get all
// -----------------------
export const getAllRepository = async (
  page: number,
  limit: number,
  search?: string,
  role?: Role
): Promise<{ data: User[]; pagination: any }> => {
  const offset = (page - 1) * limit;

  // ✅ Base query for allowed statuses
  let query = `
    SELECT id, name, username, email, status, role, created_at, updated_at
    FROM user
    WHERE status IN ('active', 'resigned', 'inactive')
  `;
  const params: any[] = [];

  let userReqRole: Role[] = [Role.LEAD_CRM, Role.LEAD_TELESALES]
  let queryRole = ''

  // Get record depend on role
  if (role && userReqRole.includes(role)) {
    let crm: Role[] = [Role.CRM, Role.LEAD_CRM]
    let telesale: Role[] = [Role.TELESALES, Role.LEAD_TELESALES]
    let allRolesAllow = [...crm, ...telesale];
    queryRole = ` AND role IN (${allRolesAllow.map(role => `'${role}'`).join(", ")})`;
    query += queryRole
  }

  // ✅ Append search condition correctly
  if (search) {
    query += ' AND (name LIKE ? OR email LIKE ? OR username LIKE ? OR status LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  // ✅ Add pagination
  query += ` LIMIT ${limit} OFFSET ${offset}`;

  const [dataRows]: any = await crmDb.execute(query, params);

  // ✅ Count total rows with same filters
  let countQuery = `
    SELECT COUNT(id) as total
    FROM user
    WHERE status IN ('active', 'resigned', 'inactive')
  `;
  const countParams: any[] = [];

  if (role && userReqRole.includes(role)) {
    countQuery += queryRole
  }

  if (search) {
    countQuery += ' AND (name LIKE ? OR email LIKE ? OR username LIKE ? OR status LIKE ?)';
    countParams.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const [countRows]: any = await crmDb.execute(countQuery, countParams);
  const total = countRows[0].total;
  const totalPages = Math.ceil(total / limit);

  return {
    data: dataRows,
    pagination: {
      total,
      totalPages,
      currentPage: page,
      limit,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
};


// -----------------------
// Update
// -----------------------
export const updateUserRepository = async (id: string, userData: Partial<UserInputUpdate>): Promise<User | null> => {
  const fields: string[] = [];
  const values: any[] = [];

  // Always update the updated_at timestamp
  fields.push('updated_at = NOW()');

  // Add other fields if they exist
  if (userData.name) { fields.push('name = ?'); values.push(userData.name); }
  if (userData.username) { fields.push('username = ?'); values.push(userData.username); }
  if (userData.email) { fields.push('email = ?'); values.push(userData.email); }
  if (userData.role) { fields.push('role = ?'); values.push(userData.role); }
  if(userData.status){ fields.push('status = ?'); values.push(userData.status); }
  if (userData.password) {
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    fields.push('password = ?');
    values.push(hashedPassword);
  }

  if (fields.length === 1) { // Only updated_at field exists
    return findById(id); // nothing meaningful to update
  }

  values.push(id);
  await crmDb.execute(`UPDATE \`user\` SET ${fields.join(', ')} WHERE id = ?`, values);

  return findById(id);
};

// -----------------------
// Delete
// -----------------------
export const deleteUser = async (id: string): Promise<void> => {
  await crmDb.execute('DELETE FROM `user` WHERE id = ?', [id]);
};

// -----------------------
// Find user by ID
// -----------------------
export const findById = async (id: string): Promise<User | null> => {
  try {
    const [rows]: any = await crmDb.execute(
      'SELECT id, name, status, username, password, role, email, created_at, updated_at FROM user WHERE id = ?',
      [id]
    );
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    // throw new AppError(`Error finding user by ID: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR);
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

export const findByName = async (name: string): Promise<User | null> => {
    try {
        const [rows]: any = await crmDb.execute(
            'SELECT * FROM user WHERE name = ?',
            [name]
        );
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        // throw new AppError(`Error finding user by name: ${error}`, HttpStatus.INTERNAL_SERVER_ERROR, error);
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
  if (!user) throw new AppError('User not found', HttpStatus.BAD_REQUEST);

  // 2. Verify old password
  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) throw new AppError('Old password is incorrect', HttpStatus.BAD_REQUEST);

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
// Banned User
// -----------------------

const formatForMySQL = (isoString?: string | null): string | null => {
  if (!isoString) return null;

  const date = new Date(isoString);
  
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
};

export const banUserRepository = async (
  userId: string,
  reason?: string,
  expires?: string
): Promise<User> => {
  const [existing]: any = await crmDb.execute('SELECT banned FROM `user` WHERE id = ?', [userId]);
  const userExists = (existing as any[])[0];

  const formattedExpires = formatForMySQL(expires);

  if (!userExists) throw new AppError('User not found', HttpStatus.BAD_REQUEST);
  if (userExists.banned) throw new AppError('User is already banned', HttpStatus.BAD_REQUEST);

  await crmDb.execute(
    'UPDATE `user` SET banned = 1, ban_reason = ?, ban_expires = ? WHERE id = ?',
    [reason || null, formattedExpires || null, userId]
  );

  const [rows]: any = await crmDb.execute('SELECT * FROM `user` WHERE id = ?', [userId]);
  return rows[0];
};

// -----------------------
// UnBanned User
// -----------------------
export const unbanUserRepository = async (userId: string): Promise<User> => {
  const [existing]: any = await crmDb.execute('SELECT banned FROM `user` WHERE id = ?', [userId]);
  const userExists = (existing as any[])[0];

  if (!userExists) throw new AppError('User not found', HttpStatus.BAD_REQUEST);
  if (!userExists.banned) throw new AppError('User is not banned', HttpStatus.BAD_REQUEST);

  await crmDb.execute(
    'UPDATE `user` SET banned = NULL, ban_reason = NULL, ban_expires = NULL WHERE id = ?',
    [userId]
  );

  const [rows]: any = await crmDb.execute('SELECT * FROM `user` WHERE id = ?', [userId]);
  return rows[0];
};

// -----------------------
// List Banned User
// -----------------------
export const listBannedUsersRepository = async (
  page: number,
  limit: number,
  search?: string
): Promise<{ data: User[]; pagination: any }> => {
  const offset = (page - 1) * limit;

  // Base query for banned users
  let query = `
    SELECT id, name, username, email, role, created_at, updated_at 
    FROM \`user\` 
    WHERE banned = 1
  `;
  const params: any[] = [];

  // Add search filter
  if (search) {
    query += ' AND (name LIKE ? OR email LIKE ? OR username LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  // Add LIMIT and OFFSET
  query += ` LIMIT ${limit} OFFSET ${offset}`;

  const [dataRows]: any = await crmDb.execute(query, params);

  // Count total rows (with same condition)
  let countQuery = 'SELECT COUNT(user_id) as total FROM `user` WHERE banned = 1';
  const countParams: any[] = [];

  if (search) {
    countQuery += ' AND (name LIKE ? OR email LIKE ? OR username LIKE ?)';
    countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const [countRows]: any = await crmDb.execute(countQuery, countParams);
  const total = countRows[0].total;
  const totalPages = Math.ceil(total / limit);

  // Pagination flags
  const hasNext = page < totalPages;
  const hasPrevious = page > 1;

  return {
    data: dataRows,
    pagination: {
      total,
      totalPages,
      currentPage: page,
      limit,
      hasNext,
      hasPrevious,
    },
  };
};
