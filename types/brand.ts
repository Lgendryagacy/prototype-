export interface BrandRequest {
  id: string;
  userId: string;
  brandName: string;
  tagline: string;
  description: string;
  whatsappChannel: string;
  logoUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
  rejectionReason?: string;
  adminComments?: string;
  adminId?: string;
  canResubmit?: boolean;
  categories?: string[];
}

export interface Brand extends Omit<BrandRequest, 'status'> {
  status: 'approved' | 'active' | 'frozen';
  services: BrandService[];
  followers?: string[];
  stats: {
    totalOrders: number;
    totalEarnings: number;
    rating: number;
    reviews: number;
    followers?: number;
  };
}

export interface BrandService {
  id: string;
  brandId: string;
  title: string;
  description: string;
  category: string;
  price: number;
  currency: string;
  deliveryTime: string;
  features: string[];
  images: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBrandRequestData {
  brandName: string;
  tagline: string;
  description: string;
  whatsappChannel: string;
  logoFile?: File;
  categories?: string[];
}

export interface UpdateBrandData {
  brandName?: string;
  tagline?: string;
  description?: string;
  whatsappChannel?: string;
  logoFile?: File;
  categories?: string[];
}
