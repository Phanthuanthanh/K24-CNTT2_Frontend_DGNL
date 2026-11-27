import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosClient.js';

const SKU_REGEX = /^[A-Z]{3}-\d{4}$/;

const INITIAL_VALUES = {
  name: '',
  sku: '',
  category: '',
  price: '',
  stock: '',
  status: 'active',
};

function validateForm(values) {
  const errors = {};
  const name = values.name.trim();
  const sku = values.sku.trim();

  if (name.length < 3 || name.length > 100) {
    errors.name = 'Tên sản phẩm từ 3 đến 100 ký tự';
  }
  if (!SKU_REGEX.test(sku)) {
    errors.sku = 'SKU có dạng ABC-1234 (3 chữ in hoa, dấu gạch ngang, 4 chữ số)';
  }
  if (!values.category) {
    errors.category = 'Vui lòng chọn danh mục';
  }

  const price = Number(values.price);
  if (values.price === '' || Number.isNaN(price) || price <= 0) {
    errors.price = 'Giá phải lớn hơn 0';
  }

  const stock = Number(values.stock);
  if (values.stock === '' || !Number.isInteger(stock) || stock < 0) {
    errors.stock = 'Tồn kho là số nguyên không âm';
  }

  if (!['active', 'inactive'].includes(values.status)) {
    errors.status = 'Trạng thái không hợp lệ';
  }

  return errors;
}

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        const catRes = await api.get('/categories');
        if (!cancelled) {
          setCategories(catRes.data || []);
        }

        if (isEdit) {
          setLoading(true);
          setLoadError('');
          const prodRes = await api.get(`/products/${id}`);
          if (!cancelled) {
            const p = prodRes.data;
            setValues({
              name: p.name ?? '',
              sku: p.sku ?? '',
              category: p.category ?? '',
              price: String(p.price ?? ''),
              stock: String(p.stock ?? ''),
              status: p.status ?? 'active',
            });
          }
        }
      } catch (err) {
        if (!cancelled && isEdit) {
          const message =
            err.response?.status === 404
              ? 'Không tìm thấy sản phẩm'
              : err.response?.data?.message || 'Không thể tải thông tin sản phẩm';
          setLoadError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = validateForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');

    const payload = {
      name: values.name.trim(),
      sku: values.sku.trim(),
      category: values.category,
      price: Number(values.price),
      stock: Number(values.stock),
      status: values.status,
    };

    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        navigate('/products', { state: { toast: 'Đã cập nhật sản phẩm' } });
      } else {
        await api.post('/products', payload);
        navigate('/products', { state: { toast: 'Đã thêm sản phẩm' } });
      }
    } catch (err) {
      const apiErr = err.response?.data;
      if (apiErr?.field) {
        setErrors((prev) => ({ ...prev, [apiErr.field]: apiErr.message }));
      } else {
        setSubmitError(apiErr?.message || 'Lưu sản phẩm thất bại, vui lòng thử lại');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="state-box" data-testid="loading">
        Đang tải thông tin sản phẩm...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="form-card">
        <div className="alert-error" data-testid="error-message" role="alert">
          <span>{loadError}</span>
        </div>
        <Link to="/products" className="btn-secondary">
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h1>
        <Link to="/products" className="btn-secondary">
          Quay lại
        </Link>
      </div>

      <form className="form-card" data-testid="product-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div className="alert-error" data-testid="error-message" role="alert">
            <span>{submitError}</span>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="name">Tên sản phẩm</label>
          <input
            id="name"
            name="name"
            type="text"
            value={values.name}
            onChange={handleChange}
            placeholder="VD: Bàn phím cơ K87"
          />
          {errors.name && (
            <p className="field-error" data-testid="field-error-name">
              {errors.name}
            </p>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="sku">SKU</label>
            <input
              id="sku"
              name="sku"
              type="text"
              value={values.sku}
              onChange={handleChange}
              placeholder="VD: KEY-0001"
            />
            {errors.sku && (
              <p className="field-error" data-testid="field-error-sku">
                {errors.sku}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="category">Danh mục</label>
            <select
              id="category"
              name="category"
              value={values.category}
              onChange={handleChange}
            >
              <option value="">-- Chọn danh mục --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="field-error" data-testid="field-error-category">
                {errors.category}
              </p>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="price">Giá (₫)</label>
            <input
              id="price"
              name="price"
              type="number"
              min="1"
              value={values.price}
              onChange={handleChange}
              placeholder="VD: 1290000"
            />
            {errors.price && (
              <p className="field-error" data-testid="field-error-price">
                {errors.price}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="stock">Tồn kho</label>
            <input
              id="stock"
              name="stock"
              type="number"
              min="0"
              step="1"
              value={values.stock}
              onChange={handleChange}
              placeholder="VD: 10"
            />
            {errors.stock && (
              <p className="field-error" data-testid="field-error-stock">
                {errors.stock}
              </p>
            )}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="status">Trạng thái</label>
          <select id="status" name="status" value={values.status} onChange={handleChange}>
            <option value="active">Đang bán</option>
            <option value="inactive">Ngừng bán</option>
          </select>
          {errors.status && (
            <p className="field-error" data-testid="field-error-status">
              {errors.status}
            </p>
          )}
        </div>

        <div className="form-actions">
          <Link to="/products" className="btn-secondary">
            Huỷ
          </Link>
          <button
            type="submit"
            data-testid="submit-button"
            className="btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Đang lưu...' : isEdit ? 'Cập nhật' : 'Lưu sản phẩm'}
          </button>
        </div>
      </form>
    </section>
  );
}

