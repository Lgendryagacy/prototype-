import { BrandRequest, Brand, CreateBrandRequestData, UpdateBrandData } from '../types/brand';

const BRAND_REQUESTS_KEY = 'fogsly_local_brand_requests_v1';
const BRANDS_KEY = 'fogsly_local_brands_v1';

function readStorageMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeStorageMap<T>(key: string, map: Record<string, T>): void {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read logo file'));
    reader.readAsDataURL(file);
  });
}

export const getUserBrandRequest = async (userId: string): Promise<BrandRequest | null> => {
  const requests = readStorageMap<BrandRequest>(BRAND_REQUESTS_KEY);
  return requests[userId] || null;
};

export const getUserBrand = async (userId: string): Promise<Brand | null> => {
  const brands = readStorageMap<Brand>(BRANDS_KEY);
  return brands[userId] || null;
};

export const createBrandRequest = async (
  userId: string,
  data: CreateBrandRequestData
): Promise<{ success: boolean; error?: string; requestId?: string }> => {
  try {
    const existing = await getUserBrandRequest(userId);
    if (existing && (existing.status === 'pending' || existing.status === 'approved')) {
      return {
        success: false,
        error: 'You already have a brand request. Please wait for approval or check your existing brand.',
      };
    }

    const logoUrl = data.logoFile ? await fileToDataUrl(data.logoFile) : '';
    const requestId = `brand-req-${Date.now()}`;
    const requests = readStorageMap<BrandRequest>(BRAND_REQUESTS_KEY);
    requests[userId] = {
      id: requestId,
      userId,
      brandName: data.brandName.trim(),
      tagline: data.tagline.trim(),
      description: data.description.trim(),
      whatsappChannel: data.whatsappChannel.trim(),
      logoUrl,
      categories: data.categories || [],
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    writeStorageMap(BRAND_REQUESTS_KEY, requests);
    return { success: true, requestId };
  } catch {
    return { success: false, error: 'Failed to create brand request.' };
  }
};

export const updateBrand = async (
  brandId: string,
  userId: string,
  data: UpdateBrandData
): Promise<{ success: boolean; error?: string }> => {
  try {
    const brands = readStorageMap<Brand>(BRANDS_KEY);
    const existing = brands[userId];
    if (!existing || existing.id !== brandId) {
      return { success: false, error: 'Brand not found' };
    }

    const logoUrl = data.logoFile ? await fileToDataUrl(data.logoFile) : existing.logoUrl;
    brands[userId] = {
      ...existing,
      brandName: data.brandName ?? existing.brandName,
      tagline: data.tagline ?? existing.tagline,
      description: data.description ?? existing.description,
      whatsappChannel: data.whatsappChannel ?? existing.whatsappChannel,
      categories: data.categories ?? existing.categories,
      logoUrl,
      updatedAt: new Date(),
    };
    writeStorageMap(BRANDS_KEY, brands);
    return { success: true };
  } catch {
    return { success: false, error: 'Failed to update brand' };
  }
};
