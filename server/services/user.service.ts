// // server/services/user.service.ts
// import { pool } from "../db";

// export interface User {
//   id: number;
//   name: string;
//   email: string;
//   role: string;
// }

// // Get one user by ID
// export async function getUserById(id: number): Promise<User | null> {
//   const query = `
//     SELECT u.id, u.name, u.email, r.role_name as role
//     FROM users u
//     LEFT JOIN roles r ON u.role_id = r.id
//     WHERE u.id = $1
//   `;
//   const { rows } = await pool.query(query, [id]);
//   return rows.length > 0 ? rows[0] : null;
// }

// // Get all users
// export async function getAllUsers(): Promise<User[]> {
//   const query = `
//     SELECT u.id, u.name, u.email, r.role_name as role
//     FROM users u
//     LEFT JOIN roles r ON u.role_id = r.id
//     ORDER BY u.name ASC
//   `;
//   const { rows } = await pool.query(query);
//   return rows;
// }
