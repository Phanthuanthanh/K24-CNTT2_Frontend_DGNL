import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axiosClient.js';
import ProductTable from '../components/ProductTable.jsx';

export default function ProductListPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (location.state?.toast) {
      setToast(location.state.toast);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast('');
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const res = await api.get('/categories');
        if (!cancelled) {
          setCategories(res.data || []);
        }
      } catch {
        // Fallback sang categoryNames trong ProductRow nếu chưa tải được danh mục
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/products', {
          params: { page: 1, limit: 10 },
        });
        if (!cancelled) {
          setProducts(res.data?.data || []);
        }
      } catch (err) {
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

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [reloadCount]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      setDeleteTarget(null);
      setToast('Đã xoá sản phẩm');
      setReloadCount((c) => c + 1);
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Xoá sản phẩm thất bại');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Sản phẩm</h1>
        <button
          type="button"
          data-testid="add-button"
          className="btn-primary"
          onClick={() => navigate('/products/new')}
        >
          Thêm sản phẩm
        </button>
      </div>

      {toast && (
        <div className="toast" data-testid="toast" role="status">
          {toast}
        </div>
      )}

      {loading && (
        <div className="state-box" data-testid="loading">
          Đang tải danh sách sản phẩm...
        </div>
      )}

      {!loading && error && (
        <div className="alert-error" data-testid="error-message" role="alert">
          <span>{error}</span>
          <button
            type="button"
            data-testid="retry-button"
            className="btn-retry"
            onClick={() => setReloadCount((c) => c + 1)}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="state-box" data-testid="empty-state">
          Chưa có sản phẩm nào.
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <ProductTable
          products={products}
          categories={categories}
          onEdit={(product) => navigate(`/products/${product.id}/edit`)}
          onDelete={(product) => {
            setDeleteError('');
            setDeleteTarget(product);
          }}
        />
      )}

      {deleteTarget && (
        <div className="modal-backdrop">
          <div className="modal-card" data-testid="confirm-dialog" role="dialog" aria-modal="true">
            <h2 className="modal-title">Xác nhận xoá sản phẩm</h2>
            <p className="modal-body">
              Bạn có chắc chắn muốn xoá <strong>{deleteTarget.name}</strong> ({deleteTarget.sku})?
            </p>
            {deleteError && <p className="field-error">{deleteError}</p>}
            <div className="modal-actions">
              <button
                type="button"
                data-testid="confirm-no"
                className="btn-secondary"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Huỷ
              </button>
              <button
                type="button"
                data-testid="confirm-yes"
                className="btn-danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Đang xoá...' : 'Xoá'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
