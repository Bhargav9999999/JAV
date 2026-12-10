'use client'

import { useEffect, useState } from 'react'

interface Task {
  id: string
  title: string
  description: string | null
  assigned_to_agent_id: string | null
  priority: string
  status: string
  due_at: string | null
  created_at: string
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [priority, setPriority] = useState('medium')

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/tasks')
      if (res.ok) {
        const data = await res.json()
        setTasks(data.tasks ?? [])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function addTask(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return

    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        due_at: dueAt || null,
        priority,
      }),
    })

    setTitle('')
    setDueAt('')
    load()
  }

  async function toggleStatus(task: Task) {
    await fetch(`/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: task.status === 'completed' ? 'pending' : 'completed',
      }),
    })
    load()
  }

  async function deleteTask(id: string) {
    if (!confirm('Delete this task?')) return
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' })
    load()
  }

  const now = Date.now()
  const overdue = tasks.filter(
    (t) => t.status !== 'completed' && t.due_at && new Date(t.due_at).getTime() < now
  )

  return (
    <div className="p-6 space-y-4 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Tasks</h1>
        <p className="text-sm text-gray-400 mt-1">
          {overdue.length > 0
            ? `${overdue.length} task${overdue.length === 1 ? '' : 's'} overdue`
            : 'All caught up'}
        </p>
      </div>

      <form onSubmit={addTask} className="flex gap-2 flex-wrap">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task..."
          className="flex-1 min-w-[200px] px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-white placeholder-gray-500"
        />
        <input
          type="datetime-local"
          value={dueAt}
          onChange={(e) => setDueAt(e.target.value)}
          className="px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-white"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-white"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <button className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm rounded">
          Add
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : tasks.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          No tasks yet.
        </p>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => {
            const isOverdue =
              task.status !== 'completed' &&
              task.due_at &&
              new Date(task.due_at).getTime() < now

            return (
              <div
                key={task.id}
                className={`p-3 bg-gray-900 border rounded flex items-start gap-3 ${
                  isOverdue ? 'border-red-900' : 'border-gray-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={task.status === 'completed'}
                  onChange={() => toggleStatus(task)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <p
                    className={`text-sm ${
                      task.status === 'completed'
                        ? 'line-through text-gray-500'
                        : 'text-white'
                    }`}
                  >
                    {task.title}
                  </p>
                  <div className="flex gap-2 text-xs text-gray-500 mt-1">
                    <span className="capitalize">{task.priority}</span>
                    {task.due_at && (
                      <span className={isOverdue ? 'text-red-400' : ''}>
                        Due {new Date(task.due_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  Delete
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}