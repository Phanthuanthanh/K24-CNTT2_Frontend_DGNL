import { useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api/axiosClient.js';

export default function useProductSearch(params) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  const q = params?.q ? params.q.trim() : '';
  const category = params?.category || '';
  const status = params?.status || '';
  const page = params?.page || 1;
  const limit = params?.limit || 10;

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const query = { page, limit };
        if (q) query.q = q;
        if (category) query.category = category;
        if (status) query.status = status;

        const res = await api.get('/products', {
          params: query,
          signal: controller.signal,
        });

        if (!cancelled) {
          setData(res.data?.data || []);
          setTotal(res.data?.total ?? 0);
        }
      } catch (err) {
        if (axios.isCancel(err) || err.code === 'ERR_CANCELED') {
          return;
        }
        if (!cancelled) {
          const message =
            err.response?.data?.message || err.message || 'Không thể tải danh sách sản phẩm';
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [q, category, status, page, limit, reloadCount]);

  const reload = () => {
    setReloadCount((c) => c + 1);
  };

  return { data, total, loading, error, reload };
}

