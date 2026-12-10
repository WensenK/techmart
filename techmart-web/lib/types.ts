export type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order?: number;
  products_count?: number;
};

export type Product = {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  brand: string;
  sku: string;
  short_description: string | null;
  description: string | null;
  price: number;
  compare_price: number | null;
  stock: number;
  weight: number;
  image_url: string | null;
  specs: Record<string, string> | null;
  is_featured: boolean;
  category?: Pick<Category, "id" | "name" | "slug">;
};

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
};

export type CartItem = {
  id: number;
  product_id: number;
  quantity: number;
  product: Product;
};

export type Cart = {
  items: CartItem[];
  total_quantity: number;
  subtotal: number;
};

/** Kecamatan/kota hasil pencarian Biteship Maps */
export type Area = {
  id: string;
  label: string;
  district: string | null;
  city: string | null;
  province: string | null;
  postal_code: string;
};

export type ShippingOption = {
  code: string;
  courier: string;
  service: string;
  etd: string;
  cost: number;
  courier_code?: string; // hanya dari Biteship
  service_code?: string;
};

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "completed"
  | "failed"
  | "expired"
  | "cancelled";

export type OrderTracking = {
  id?: number;
  code: string;
  description: string;
  location: string | null;
  occurred_at: string;
};

export type OrderItem = {
  id: number;
  product_id: number | null;
  product_name: string;
  product_sku: string;
  price: number;
  quantity: number;
  subtotal: number;
};

export type Order = {
  id: number;
  order_code: string;
  status: OrderStatus;
  subtotal: number;
  shipping_cost: number;
  total: number;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  courier: string;
  courier_service: string;
  tracking_number: string | null;
  /** biteship = ongkir & tracking dari Biteship, simulator = tarif tetap + simulator internal */
  shipping_provider: "biteship" | "simulator";
  biteship_status?: string | null;
  notes: string | null;
  snap_token: string | null;
  payment_type: string | null;
  paid_at: string | null;
  processed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  items?: OrderItem[];
  items_count?: number;
  visible_trackings?: OrderTracking[]; // untuk pelanggan
  trackings?: OrderTracking[]; // untuk admin (termasuk event terjadwal)
  user?: Pick<User, "id" | "name" | "email"> & { phone?: string | null };
};

/** Hasil lacak resi publik */
export type TrackingInfo = {
  tracking_number: string;
  courier: string;
  courier_service: string;
  status: OrderStatus;
  destination_city: string;
  receiver: string;
  shipped_at: string | null;
  delivered_at: string | null;
  events: OrderTracking[];
};

// ---------- Admin ----------
export type AdminProduct = Product & { image_path: string | null; is_active: boolean };

export type DashboardData = {
  stats: {
    revenue_total: number;
    revenue_month: number;
    orders_total: number;
    orders_today: number;
    customers: number;
    products_active: number;
    products_without_image: number;
  };
  status_counts: Record<OrderStatus, number>;
  sales_7d: { date: string; revenue: number; orders: number }[];
  top_products: { product_name: string; sold: number; revenue: number }[];
  low_stock: Pick<Product, "id" | "name" | "brand" | "stock" | "slug">[];
  recent_orders: (Pick<Order, "id" | "order_code" | "status" | "total" | "created_at"> & {
    user: { id: number; name: string } | null;
  })[];
};

export type Customer = User & {
  created_at: string;
  orders_count: number;
  total_spent: number | null;
};
