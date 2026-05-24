import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { formatDistanceToNow } from 'date-fns';

function ProjectCard({ project, onClick }) {
  const { taskCounts = {} } = project;
  const pct = taskCounts.total > 0 ? Math.round((taskCounts.done / taskCounts.total) * 100) : 0;

  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--surface)',
        border: '0.5px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: '16px 18px',
        cursor: 'pointer',
        transition: 'border-color .15s, box-shadow .15s',
        borderTop: `3px solid ${project.color}`
      }}
      onMouseEnter={(e) => e.currentTarget.style.borderColor = project.color}
      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 3 }}>{project.name}</div>
          {project.description && (
            <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>{project.description}</div>
          )}
        </div>
        <span className={`badge ${project.status === 'active' ? 'badge-green' : 'badge-gray'}`}>
          {project.status}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
        {[
          { label: 'Total', value: taskCounts.total || 0, color: 'var(--text)' },
          { label: 'In progress', value: taskCounts['in-progress'] || 0, color: 'var(--blue)' },
          { label: 'Done', value: taskCounts.done || 0, color: 'var(--green)' },
        ].map((s) => (
          <div key={s.label} style={{ background: 'var(--surface2)', borderRadius: 'var(--radius)', padding: '8px 10px', textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 600, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text2)', marginBottom: 5 }}>
          <span>Progress</span><span>{pct}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${pct}%`, background: project.color }} />
        </div>
      </div>

      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 10 }}>
        Updated {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then((r) => r.data.data)
  });

  const totalTasks = projects.reduce((sum, p) => sum + (p.taskCounts?.total || 0), 0);
  const totalDone = projects.reduce((sum, p) => sum + (p.taskCounts?.done || 0), 0);
  const totalInProgress = projects.reduce((sum, p) => sum + (p.taskCounts?.['in-progress'] || 0), 0);

  if (isLoading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600 }}>Good day, {user?.name?.split(' ')[0]} 👋</h1>
        <p style={{ color: 'var(--text2)', fontSize: 13, marginTop: 4 }}>Here's an overview of all your projects.</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }}>
        {[
          { label: 'Projects', value: projects.length, color: 'var(--text)' },
          { label: 'Total tasks', value: totalTasks, color: 'var(--text)' },
          { label: 'In progress', value: totalInProgress, color: 'var(--blue)' },
          { label: 'Completed', value: totalDone, color: 'var(--green)' },
        ].map((s) => (
          <div key={s.label} style={{ background: 'var(--surface2)', borderRadius: 'var(--radius)', padding: '14px 16px' }}>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Projects grid */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 style={{ fontSize: 14, fontWeight: 500 }}>Your projects</h2>
        <span style={{ fontSize: 12, color: 'var(--text3)' }}>{projects.length} total</span>
      </div>

      {projects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text2)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>No projects yet</div>
          <div style={{ fontSize: 13 }}>Click "New project" in the sidebar to get started.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {projects.map((p) => (
            <ProjectCard key={p._id} project={p} onClick={() => navigate(`/project/${p._id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}
