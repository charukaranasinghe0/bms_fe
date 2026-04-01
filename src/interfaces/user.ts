export type UserRole = "ADMIN" | "CASHIER" | "USER";

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email?: string;
  profilePic?: string | null;
}
