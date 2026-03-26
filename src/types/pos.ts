export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  createdAt?: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  availability: boolean;
  canAssignToChef?: boolean;
}

export interface Chef {
  id: string;
  name: string;
  status: "AVAILABLE" | "BUSY";
}

export interface CartItem {
  product: Product;
  quantity: number;
  assignedChefId?: string;
  assignedChefName?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  assignedChefId?: string | null;
  product?: { name: string };
}

export interface Order {
  id: string;
  customerId: string;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  status: string;
  txRef?: string | null;
  createdAt: string;
  items: OrderItem[];
  customer: { id: string; name: string; phone: string };
}

export type PaymentMethod = "CASH" | "CARD";
