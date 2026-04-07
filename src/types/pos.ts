export type CookCategory = "PASTRY" | "BREAD" | "HOT_FOOD";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  currentPoints?: number;
  lifetimePoints?: number;
  tierStatus?: "DOUGH" | "PASTRY" | "ARTISAN";
  loyaltyPoints?: number;       // alias for currentPoints (FE compat)
  customerType?: string;        // alias for tierStatus (FE compat)
  loyaltyDiscount?: number;
  createdAt?: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  sku?: string | null;
  price: number;
  unit?: string;
  stockQty?: number;
  lowStockThreshold?: number;
  isAvailable: boolean;
  imageUrl?: string | null;
  requiresCooking?: boolean;
  cookCategory?: CookCategory | null;
  categoryId?: string | null;
  category?: { id: string; name: string } | null;
  createdAt?: string;
  updatedAt?: string;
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

export interface ChefOrderPending {
  id: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'DONE';
  cookCategory: string;
  createdAt: string;
  product: { name: string; cookCategory: string | null };
  order: {
    id: string;
    createdAt: string;
    customer: { name: string; phone: string };
  };
  orderItem: { quantity: number };
}

export type PaymentMethod = "CASH" | "CARD";
