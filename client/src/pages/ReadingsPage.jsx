import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Pencil, Trash2 } from 'lucide-react';
import { readingsApi } from '../api/client';
import ReadingForm from '../components/ReadingForm';
import { PageFade } from '../components/Motion';
import { useToast } from '../context/ToastContext';
import { exportReadingsCsv, glucoseStatus } from '../utils/glucose';

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function ReadingsPage() {
  const { push } = useToast();
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const load = useCallback(async (page = 1) => {
    setListError('');
    setLoading(true);
    try {
      const data = await readingsApi.list(page, 20);
      setReadings(data.readings);
      setPagination(data.pagination);
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  async function handleCreate(payload) {
    await readingsApi.create(payload);
    setEditing(null);
    push('Reading saved');
    await load(1);
  }

  async function handleUpdate(payload) {
    await readingsApi.update(editing.id, payload);
    setEditing(null);
    push('Reading updated');
    await load(pagination.page);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this reading?')) return;
    try {
      await readingsApi.remove(id);
      if (editing?.id === id) setEditing(null);
      push('Reading deleted');
      await load(pagination.page);
    } catch (err) {
      setListError(err.message);
    }
  }

  async function handleExport() {
    try {
      const data = await readingsApi.list(1, 100);
      if (!data.readings.length) {
        push('No readings to export');
        return;
      }
      exportReadingsCsv(data.readings);
      push('CSV downloaded');
    } catch (err) {
      setListError(err.message);
    }
  }

  return (
    <PageFade className="page">
      <div className="page-toolbar">
        <header className="page-header">
          <h1>Your readings</h1>
          <p>Record up to four blood glucose values a day.</p>
        </header>
        <button type="button" className="btn btn-ghost btn-icon" onClick={handleExport}>
          <Download size={15} />
          Export CSV
        </button>
      </div>

      <ReadingForm
        key={editing ? `edit-${editing.id}` : 'create'}
        initial={editing}
        onSubmit={editing ? handleUpdate : handleCreate}
        onCancel={editing ? () => setEditing(null) : undefined}
        submitLabel={editing ? 'Update reading' : 'Add reading'}
      />

      <section className="list-section">
        <div className="section-head">
          <h2>History</h2>
          <span className="muted">{pagination.total} total</span>
        </div>

        <AnimatePresence>
          {listError && (
            <motion.div
              className="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{ marginBottom: '0.85rem' }}
            >
              {listError}
            </motion.div>
          )}
        </AnimatePresence>

        {loading && <p className="muted">Loading readings…</p>}

        {!loading && readings.length === 0 && (
          <div className="empty">
            <p>No readings yet.</p>
            <p className="muted">Add your first glucose value above.</p>
          </div>
        )}

        {!loading && readings.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Slot</th>
                  <th>Value</th>
                  <th>Status</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {readings.map((r) => {
                  const status = glucoseStatus(r.value);
                  return (
                    <tr key={r.id} className={editing?.id === r.id ? 'is-editing' : ''}>
                      <td>{formatDate(r.date)}</td>
                      <td>{r.timeSlotLabel}</td>
                      <td>
                        <span className="value-pill">
                          {r.value} <span className="unit">mg/dl</span>
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${status.className}`}>{status.label}</span>
                      </td>
                      <td className="note-cell">{r.note || '—'}</td>
                      <td className="actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => setEditing(r)}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-icon"
                          onClick={() => handleDelete(r.id)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="pager">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={pagination.page <= 1}
              onClick={() => load(pagination.page - 1)}
            >
              Previous
            </button>
            <span className="muted">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => load(pagination.page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </PageFade>
  );
}
