import { useState, useEffect, useCallback } from 'react';
import {
  getUserBrandRequest,
  getUserBrand,
  createBrandRequest,
  updateBrand,
} from '../services/brandService';
import { BrandRequest, Brand, CreateBrandRequestData, UpdateBrandData } from '../types/brand';

export const useBrand = (userUid?: string | null) => {
  const [brandRequest, setBrandRequest] = useState<BrandRequest | null>(null);
  const [brand, setBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBrandData = useCallback(async () => {
    if (!userUid) return;

    try {
      setLoading(true);
      setError(null);

      const request = await getUserBrandRequest(userUid);
      setBrandRequest(request);

      if (request?.status === 'approved') {
        const userBrand = await getUserBrand(userUid);
        setBrand(userBrand);
      } else {
        setBrand(null);
      }
    } catch (err) {
      console.error('Error fetching brand data:', err);
      setError('Failed to load brand data');
    } finally {
      setLoading(false);
    }
  }, [userUid]);

  useEffect(() => {
    if (!userUid) {
      setBrandRequest(null);
      setBrand(null);
      setLoading(false);
      return;
    }

    void fetchBrandData();
  }, [userUid, fetchBrandData]);

  const submitBrandRequest = async (data: CreateBrandRequestData) => {
    if (!userUid) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const result = await createBrandRequest(userUid, data);

      if (result.success) {
        await fetchBrandData();
        return { success: true };
      } else {
        setError(result.error || 'Failed to submit brand request');
        return { success: false, error: result.error };
      }
    } catch {
      const errorMessage = 'Failed to submit brand request';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const updateBrandData = async (data: UpdateBrandData) => {
    if (!userUid || !brand) {
      throw new Error('User not authenticated or no brand found');
    }

    setLoading(true);
    setError(null);

    try {
      const result = await updateBrand(brand.id, userUid, data);

      if (result.success) {
        await fetchBrandData();
        return { success: true };
      } else {
        setError(result.error || 'Failed to update brand');
        return { success: false, error: result.error };
      }
    } catch {
      const errorMessage = 'Failed to update brand';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const refreshBrandData = () => {
    void fetchBrandData();
  };

  const getBrandStatus = () => {
    if (brand) {
      return brand.status === 'active' ? 'approved' : brand.status;
    }

    if (!brandRequest) return 'none';
    return brandRequest.status;
  };

  const canCreateBrand = () => {
    if (brand) return false;
    if (!brandRequest) return true;
    if (brandRequest.status === 'approved') return false;
    if (brandRequest.status === 'pending') return false;
    if (brandRequest.status === 'rejected') {
      return brandRequest.canResubmit !== false;
    }
    return true;
  };

  const canEditBrand = () => {
    return brand && brandRequest?.status === 'approved' && brand.status !== 'frozen';
  };

  return {
    brandRequest,
    brand,
    loading,
    error,
    submitBrandRequest,
    updateBrandData,
    refreshBrandData,
    getBrandStatus,
    canCreateBrand,
    canEditBrand,
  };
};
