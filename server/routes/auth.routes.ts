// // server/routes/auth.routes.ts
// import express, { Request, Response } from "express";
// import jwt from "jsonwebtoken";
// import { getUserById, getAllUsers } from "../services/user.service";

// const router = express.Router();

// // POST /api/auth/local-login
// router.post("/local-login", async (req: Request, res: Response) => {
//   try {
//     const { userId } = req.body;

//     if (!userId) {
//       return res.status(400).json({ message: "UserId is required" });
//     }

//     const user = await getUserById(Number(userId));
//     if (!user) {
//       return res.status(401).json({ message: "User not found" });
//     }

//     const payload = {
//       sub: user.id,
//       email: user.email,
//       role: user.role,
//     };

//     const token = jwt.sign(payload, process.env.JWT_SECRET || "mySecretKey", {
//       expiresIn: "1h",
//     });

//     return res.json({
//       access_token: token,
//       user,
//       redirect: "/dashboard",
//     });
//   } catch (err) {
//     console.error("Local login error:", err);
//     res.status(500).json({ message: "Internal server error" });
//   }
// });

// // GET /api/auth/users
// router.get("/users", async (_req: Request, res: Response) => {
//   try {
//     const users = await getAllUsers();
//     res.json(users);
//   } catch (err) {
//     console.error("Error fetching users:", err);
//     res.status(500).json({ message: "Internal server error" });
//   }
// });

// export default router;
