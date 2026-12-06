import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { formatINR } from '../../utils/currency';

export default function TopProducts({ items }) {
  const { analytics } = useAdmin();

  const list = useMemo(() => {
    const raw = Array.isArray(items) ? items : (analytics?.topProducts || []);
    return raw.map((item, idx) => ({
      id: item.id,
      rank: item.rank || idx + 1,
      name: item.name,
      category: item.category || 'Catalog',
      image: item.image || '',
      unitsSold: Number(item.sold ?? item.unitsSold ?? 0),
      revenue: Number(item.revenue || 0),
    }));
  }, [items, analytics]);

  return (
    <div className="adm-card">
      <div className="adm-card-header">
        <div>
          <h2 className="adm-card-title">Top Selling Products</h2>
          <p className="adm-card-subtitle">Live best-performing SKUs ranked by confirmed order revenue</p>
        </div>
        <Link to="/admin/products" className="adm-btn adm-btn-sm" style={{ textDecoration: 'none' }}>
          View Catalog
        </Link>
      </div>

      {list.length === 0 ? (
        <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--adm-text-muted)', fontSize: '0.88rem' }}>
          No confirmed product sales recorded yet.
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Product</th>
                <th>Category</th>
                <th>Units Sold</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {list.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span
                      style={{
                        display: 'inline-flex',
                        width: 24,
                        height: 24,
                        borderRadius: 6,
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        background: item.rank <= 3 ? 'var(--adm-accent-soft)' : 'var(--adm-bg)',
                        color: item.rank <= 3 ? 'var(--adm-accent)' : 'var(--adm-text-muted)',
                      }}
                    >
                      #{item.rank}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {item.image && <img src={item.image} alt={item.name} className="adm-thumb" />}
                      <span style={{ fontWeight: 600 }}>{item.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--adm-text-muted)' }}>{item.category}</td>
                  <td className="adm-num">{item.unitsSold.toLocaleString('en-IN')} units</td>
                  <td className="adm-num">{formatINR(item.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
