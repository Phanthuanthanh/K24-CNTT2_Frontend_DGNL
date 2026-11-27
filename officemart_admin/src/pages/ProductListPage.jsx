import ProductTable from '../components/ProductTable.jsx';
import sampleProducts from '../data/sample.js';

const initialProducts = [...sampleProducts].sort((a, b) =>
  b.createdAt.localeCompare(a.createdAt),
);

export default function ProductListPage() {
  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Sản phẩm</h1>
        <button type="button" data-testid="add-button" className="btn-primary">
          Thêm sản phẩm
        </button>
      </div>

      <ProductTable products={initialProducts} />
    </section>
  );
}
