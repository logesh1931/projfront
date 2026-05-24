import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

const PROJECT_COLORS = ['#185FA5','#0F6E56','#993C1D','#993556','#3B6D11','#854F0B','#534AB7'];

function NewProjectModal({ onClose }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', description: '', color: PROJECT_COLORS[0] });

  const mutation = useMutation({
    mutationFn: (data) => api.post('/projects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project created!');
      onClose();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create project')
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>New project</h2>
          <button className="btn btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Project name</label>
            <input
              type="text"
              placeholder="e.g. Website Redesign"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Description (optional)</label>
            <textarea
              placeholder="What is this project about?"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Color</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {PROJECT_COLORS.map((c) => (
                <div
                  key={c}
                  onClick={() => setForm({ ...form, color: c })}
                  style={{
                    width: 26, height: 26, borderRadius: '50%', background: c, cursor: 'pointer',
                    outline: form.color === c ? `2px solid ${c}` : 'none',
                    outlineOffset: 2
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={() => mutation.mutate(form)}
            disabled={!form.name.trim() || mutation.isPending}
          >
            {mutation.isPending ? 'Creating...' : 'Create project'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showNewProject, setShowNewProject] = useState(false);

  const { data } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then((r) => r.data.data)
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success('Signed out');
  };

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <aside style={{
        width: 230, flexShrink: 0,
        background: 'var(--surface)',
        borderRight: '0.5px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden'
      }}>
        {/* Logo */}
        <div style={{ padding: '16px', borderBottom: '0.5px solid var(--border)' }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>🗂 ProjectFlow</div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>{user?.email}</div>
        </div>

        {/* Nav */}
        <div style={{ padding: '8px' }}>
          <NavLink
            to="/"
            end
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '7px 10px', borderRadius: 'var(--radius)',
              fontSize: 13, textDecoration: 'none',
              color: isActive ? 'var(--blue-text)' : 'var(--text2)',
              background: isActive ? 'var(--blue-bg)' : 'transparent',
              fontWeight: isActive ? 500 : 400
            })}
          >
            📊 Dashboard
          </NavLink>
        </div>

        {/* Projects */}
        <div style={{ padding: '4px 8px 4px 16px', fontSize: 11, fontWeight: 500, color: 'var(--text3)', letterSpacing: '.06em', textTransform: 'uppercase', marginTop: 8 }}>
          Projects
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px' }}>
          {data?.map((p) => (
            <NavLink
              key={p._id}
              to={`/project/${p._id}`}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '7px 10px', borderRadius: 'var(--radius)',
                fontSize: 13, textDecoration: 'none',
                color: isActive ? 'var(--text)' : 'var(--text2)',
                background: isActive ? 'var(--surface2)' : 'transparent',
                marginBottom: 1
              })}
            >
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
            </NavLink>
          ))}
          <button
            className="btn btn-sm"
            onClick={() => setShowNewProject(true)}
            style={{ width: '100%', justifyContent: 'center', marginTop: 4, borderStyle: 'dashed', color: 'var(--text3)' }}
          >
            + New project
          </button>
        </div>

        {/* User */}
        <div style={{ padding: '12px 16px', borderTop: '0.5px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>{initials}</div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
          </div>
          <button className="btn btn-icon btn-sm" onClick={handleLogout} title="Sign out">↩</button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </main>

      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} />}
    </div>
  );
}
