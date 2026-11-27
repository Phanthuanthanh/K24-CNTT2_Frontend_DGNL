import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import ProductTable from '../components/ProductTable.jsx';
import useProductSearch from '../hooks/useProductSearch.js';

const PAGE_LIMIT = 10;

function parsePage(rawPage) {
  const num = Number(rawPage);
  if (!Number.isInteger(num) || num < 1) return 1;
  return num;
}

export default function ProductListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = (searchParams.get('q') || '').trim();
  const category = searchParams.get('category') || '';
  const status = searchParams.get('status') || '';
  const page = parsePage(searchParams.get('page'));

  const [searchInput, setSearchInput] = useState(q);
  const [categories, setCategories] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (location.state?.toast) {
      setToast(location.state.toast);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast('');
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Đồng bộ ô tìm kiếm khi URL thay đổi (mở URL hoặc bấm Back/Forward)
  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  // Chỉ cập nhật URL và gọi API sau khi ngừng gõ 400 ms
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === q) return;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('q', trimmed);
      } else {
        next.delete('q');
      }
      next.delete('page');
      setSearchParams(next);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, q, searchParams, setSearchParams]);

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

  const { data: products, total, loading, error, reload } = useProductSearch({
    q,
    category,
    status,
    page,
    limit: PAGE_LIMIT,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  // Xử lý biên số trang trên URL (ví dụ page=-3, page=abc, page=999)
  useEffect(() => {
    const rawPage = searchParams.get('page');
    if (rawPage !== null && String(page) !== rawPage) {
      const next = new URLSearchParams(searchParams);
      if (page <= 1) {
        next.delete('page');
      } else {
        next.set('page', String(page));
      }
      setSearchParams(next, { replace: true });
      return;
    }

    if (!loading && !error && total > 0 && page > totalPages) {
      const next = new URLSearchParams(searchParams);
      if (totalPages <= 1) {
        next.delete('page');
      } else {
        next.set('page', String(totalPages));
      }
      setSearchParams(next, { replace: true });
    }
  }, [loading, error, total, page, totalPages, searchParams, setSearchParams]);

  const handleFilterChange = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete('page');
    setSearchParams(next);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === page) return;
    const next = new URLSearchParams(searchParams);
    if (newPage <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(newPage));
    }
    setSearchParams(next);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      const isLastItemOnPage = products.length === 1 && page > 1;
      setDeleteTarget(null);
      setToast('Đã xoá sản phẩm');
      if (isLastItemOnPage) {
        handlePageChange(page - 1);
      } else {
        reload();
      }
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

      <div className="filter-bar">
        <input
          type="text"
          data-testid="search-input"
          className="filter-input"
          placeholder="Tìm theo tên hoặc SKU..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="Tìm kiếm sản phẩm"
        />

        <select
          data-testid="category-filter"
          className="filter-select"
          value={category}
          onChange={(e) => handleFilterChange('category', e.target.value)}
          aria-label="Lọc theo danh mục"
        >
          <option value="">Tất cả</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          data-testid="status-filter"
          className="filter-select"
          value={status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Tất cả</option>
          <option value="active">Đang bán</option>
          <option value="inactive">Ngừng bán</option>
        </select>
      </div>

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
            onClick={reload}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="state-box" data-testid="empty-state">
          Không có sản phẩm nào.
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <>
          <ProductTable
            products={products}
            categories={categories}
            onEdit={(product) => navigate(`/products/${product.id}/edit`)}
            onDelete={(product) => {
              setDeleteError('');
              setDeleteTarget(product);
            }}
          />

          <div className="pagination" data-testid="pagination">
            <span className="pagination-total">Tổng {total} sản phẩm</span>
            <div className="pagination-controls">
              <button
                type="button"
                data-testid="page-prev"
                className="btn-page"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
              >
                Trước
              </button>
              <span data-testid="page-current" className="page-current">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                data-testid="page-next"
                className="btn-page"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        </>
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
