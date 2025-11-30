export type Category = 'ALL' | 'LADIES' | 'GENTS' | 'UNISEX';

export interface Product {
  id: number;
  code: string; // Unique Product Code (e.g., ILW-001)
  name: string;
  category: Category;
  price: number;
  regularPrice: number;
  image: string;
  isNew?: boolean;
  description?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface OrderFormData {
  fullName: string;
  phoneNumber: string;
  address: string;
  policeStation: string;
  district: string;
  quantity: number;
}