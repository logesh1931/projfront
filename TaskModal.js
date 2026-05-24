import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const PRIORITY_COLORS = { high: '#E24B4A', medium: '#BA7517', low: '#1D9E75' };

export default function TaskModal({ task, projectId, defaultStatus, members, onClose }) {
  const queryClient = useQueryClient();
  const isEdit = !!task;

  const [form, setForm] = useState({
    title: '',
    description: '',
    status: defaultStatus || 'todo',
    priority: 'medium',
    assignee: '',
    deadline: '',
    tags: ''
  });

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'todo',
        priority: task.priority || 'medium',
        assignee: task.assignee?._id || task.assignee || '',
        deadline: task.deadline ? format(new Date(task.deadline), 'yyyy-MM-dd') : '',
        tags: (task.tags || []).join(', ')
      });
    }
  }, [task]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  };

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/tasks', { ...data, project: projectId }),
    onSuccess: () => { invalidate(); toast.success('Task created'); onClose(); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create task')
  });

  const updateMutation = useMutation({
    mutationFn: (data) => api.put(`/tasks/${task._id}`, data),
    onSuccess: () => { invalidate(); toast.success('Task updated'); onClose(); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update task')
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/tasks/${task._id}`),
    onSuccess: () => { invalidate(); toast.success('Task deleted'); onClose(); },
    onError: () => toast.error('Failed to delete task')
  });

  const handleSubmit = () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    const payload = {
      ...form,
      assignee: form.assignee || null,
      deadline: form.deadline || null,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : []
    };
    isEdit ? updateMutation.mutate(payload) : createMutation.mutate(payload);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? 'Edit task' : 'New task'}</h2>
          <button className="btn btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              placeholder="What needs to be done?"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              placeholder="Add more details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Assignee</label>
              <select value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
                <option value="">Unassigned</option>
                {(members || []).map((m) => (
                  <option key={m.user?._id || m._id} value={m.user?._id || m._id}>
                    {m.user?.name || m.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Deadline</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Tags (comma separated)</label>
            <input
              type="text"
              placeholder="e.g. frontend, urgent, bug"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>
        </div>

        <div className="modal-footer">
          {isEdit && (
            <button
              className="btn btn-danger"
              onClick={() => { if (window.confirm('Delete this task?')) deleteMutation.mutate(); }}
              disabled={deleteMutation.isPending}
              style={{ marginRight: 'auto' }}
            >
              Delete
            </button>
          )}
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={isPending}>
            {isPending ? 'Saving...' : isEdit ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </div>
    </div>
  );
}
