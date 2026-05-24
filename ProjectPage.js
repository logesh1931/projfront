import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, isPast, differenceInDays } from 'date-fns';
import api from '../utils/api';
import toast from 'react-hot-toast';
import TaskModal from '../components/TaskModal';

const PRIORITY_COLORS = { high: '#E24B4A', medium: '#BA7517', low: '#1D9E75' };
const STATUS_LABELS = { todo: 'To Do', 'in-progress': 'In Progress', review: 'In Review', done: 'Done' };
const STATUS_COLORS = { todo: '#B4B2A9', 'in-progress': '#185FA5', review: '#BA7517', done: '#1D9E75' };
const STATUS_BADGE = { todo: 'badge-gray', 'in-progress': 'badge-blue', review: 'badge-amber', done: 'badge-green' };
const COLS = ['todo', 'in-progress', 'review', 'done'];

function deadlineInfo(deadline, status) {
  if (!deadline || status === 'done') return null;
  const d = new Date(deadline);
  if (isPast(d)) return { label: 'Overdue', color: 'var(--red-text)' };
  const diff = differenceInDays(d, new Date());
  if (diff <= 2) return { label: `${diff}d left`, color: 'var(--amber-text)' };
  return null;
}

function Avatar({ user }) {
  if (!user) return <div className="avatar avatar-sm" style={{ background: 'var(--surface2)', color: 'var(--text3)' }}>?</div>;
  const initials = user.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  return <div className="avatar avatar-sm" title={user.name}>{initials}</div>;
}

function TaskCard({ task, onClick }) {
  const dl = deadlineInfo(task.deadline, task.status);
  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--surface)', border: '0.5px solid var(--border)',
        borderRadius: 'var(--radius-lg)', padding: '11px 13px', marginBottom: 8, cursor: 'pointer',
        transition: 'border-color .12s'
      }}
      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-strong)'}
      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      <div style={{ display: 'flex', gap: 7, marginBottom: 8 }}>
        <div className="priority-dot" style={{ background: PRIORITY_COLORS[task.priority], marginTop: 4 }} />
        <div style={{ fontWeight: 500, fontSize: 13, lineHeight: 1.4 }}>{task.title}</div>
      </div>
      {task.tags?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
          {task.tags.map((t) => (
            <span key={t} style={{ fontSize: 10, background: 'var(--surface2)', color: 'var(--text2)', padding: '1px 7px', borderRadius: 20 }}>{t}</span>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <div style={{ fontSize: 11, color: dl ? dl.color : 'var(--text3)', display: 'flex', alignItems: 'center', gap: 4 }}>
          {task.deadline && (
            <>📅 {new Date(task.deadline).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
              {dl && <span style={{ fontWeight: 600 }}> · {dl.label}</span>}
            </>
          )}
        </div>
        <Avatar user={task.assignee} />
      </div>
    </div>
  );
}

export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [view, setView] = useState('board');
  const [taskModal, setTaskModal] = useState(null); // null | { task?, defaultStatus? }
  const [showSettings, setShowSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState({});

  const { data, isLoading, isError } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.get(`/projects/${id}`).then((r) => r.data.data)
  });

  const updateProject = useMutation({
    mutationFn: (body) => api.put(`/projects/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project updated');
      setShowSettings(false);
    }
  });

  const deleteProject = useMutation({
    mutationFn: () => api.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/');
      toast.success('Project deleted');
    }
  });

  if (isLoading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (isError) return <div style={{ padding: 40, color: 'var(--text2)' }}>Project not found.</div>;

  const { tasks = [], members = [], owner } = data;
  const allMembers = [
    { user: owner },
    ...members.filter((m) => m.user?._id !== owner?._id)
  ];

  const stats = {
    total: tasks.length,
    done: tasks.filter((t) => t.status === 'done').length,
    inProgress: tasks.filter((t) => t.status === 'in-progress').length,
    overdue: tasks.filter((t) => t.deadline && isPast(new Date(t.deadline)) && t.status !== 'done').length
  };
  const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Top bar */}
      <div style={{ background: 'var(--surface)', borderBottom: '0.5px solid var(--border)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: data.color }} />
        <h1 style={{ fontSize: 16, fontWeight: 600 }}>{data.name}</h1>
        <span className="badge badge-blue">{stats.total} tasks</span>
        {stats.overdue > 0 && <span className="badge badge-red">{stats.overdue} overdue</span>}
        <span style={{ fontSize: 12, color: 'var(--text3)' }}>{pct}% complete</span>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* View toggle */}
          <div style={{ display: 'flex', gap: 2, background: 'var(--surface2)', borderRadius: 'var(--radius)', padding: 2 }}>
            {['board', 'list'].map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                style={{
                  padding: '5px 12px', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontSize: 12, fontFamily: 'inherit',
                  background: view === v ? 'var(--surface)' : 'transparent',
                  color: view === v ? 'var(--text)' : 'var(--text2)',
                  fontWeight: view === v ? 500 : 400
                }}
              >
                {v === 'board' ? '⊞ Board' : '☰ List'}
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setTaskModal({})}>+ Add task</button>
          <button className="btn btn-sm" onClick={() => { setSettingsForm({ name: data.name, description: data.description, color: data.color }); setShowSettings(true); }}>⚙ Settings</button>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: view === 'list' ? 'auto' : 'hidden', overflowX: view === 'board' ? 'auto' : 'hidden', padding: '20px 24px', display: 'flex', flexDirection: 'column' }}>
        {view === 'board' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(240px, 1fr))', gap: 16, alignItems: 'start', height: '100%' }}>
            {COLS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col);
              return (
                <div key={col} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                  <div style={{ height: 3, background: STATUS_COLORS[col], borderRadius: 2, marginBottom: 10 }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{STATUS_LABELS[col]}</span>
                    <span style={{ fontSize: 11, background: 'var(--surface2)', color: 'var(--text2)', padding: '1px 7px', borderRadius: 12 }}>{colTasks.length}</span>
                  </div>
                  <div style={{ flex: 1, overflowY: 'auto' }}>
                    {colTasks.map((t) => (
                      <TaskCard key={t._id} task={t} onClick={() => setTaskModal({ task: t })} />
                    ))}
                  </div>
                  <button
                    className="btn btn-sm"
                    onClick={() => setTaskModal({ defaultStatus: col })}
                    style={{ marginTop: 4, borderStyle: 'dashed', color: 'var(--text3)', justifyContent: 'center' }}
                  >
                    + Add task
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 90px', padding: '9px 16px', background: 'var(--surface2)', fontSize: 11, fontWeight: 500, color: 'var(--text2)', borderBottom: '0.5px solid var(--border)' }}>
              <div>Task</div><div>Assignee</div><div>Status</div><div>Deadline</div><div>Priority</div>
            </div>
            {tasks.length === 0 && (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text2)', fontSize: 13 }}>
                No tasks yet. Click "Add task" to create one.
              </div>
            )}
            {tasks.map((t) => {
              const dl = deadlineInfo(t.deadline, t.status);
              return (
                <div
                  key={t._id}
                  onClick={() => setTaskModal({ task: t })}
                  style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 90px', padding: '10px 16px', borderBottom: '0.5px solid var(--border)', cursor: 'pointer', fontSize: 13, alignItems: 'center', transition: 'background .1s' }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface2)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = ''}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="priority-dot" style={{ background: PRIORITY_COLORS[t.priority] }} />
                    <span style={{ fontWeight: 500 }}>{t.title}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Avatar user={t.assignee} />
                    <span style={{ fontSize: 12, color: 'var(--text2)' }}>{t.assignee?.name?.split(' ')[0] || '—'}</span>
                  </div>
                  <div><span className={`badge ${STATUS_BADGE[t.status]}`}>{STATUS_LABELS[t.status]}</span></div>
                  <div style={{ fontSize: 12, color: dl ? dl.color : 'var(--text2)' }}>
                    {t.deadline ? new Date(t.deadline).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : '—'}
                    {dl && <span style={{ fontWeight: 600 }}> · {dl.label}</span>}
                  </div>
                  <div style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div className="priority-dot" style={{ background: PRIORITY_COLORS[t.priority] }} />
                    {t.priority}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Task modal */}
      {taskModal && (
        <TaskModal
          task={taskModal.task}
          projectId={id}
          defaultStatus={taskModal.defaultStatus}
          members={allMembers}
          onClose={() => setTaskModal(null)}
        />
      )}

      {/* Settings modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Project settings</h2>
              <button className="btn btn-icon btn-sm" onClick={() => setShowSettings(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={settingsForm.name || ''} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={settingsForm.description || ''} onChange={(e) => setSettingsForm({ ...settingsForm, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-danger"
                onClick={() => { if (window.confirm('Delete this project and all its tasks? This cannot be undone.')) deleteProject.mutate(); }}
                style={{ marginRight: 'auto' }}
              >
                Delete project
              </button>
              <button className="btn" onClick={() => setShowSettings(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={() => updateProject.mutate(settingsForm)}
                disabled={updateProject.isPending}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
