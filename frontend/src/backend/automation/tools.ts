/**
 * Whitelisted automation tools. The AI may only propose these actions.
 * Each tool has a preview generator and an executor.
 * The AI never executes directly — it creates an automation_job,
 * the user approves, then the executor runs.
 */

export interface AutomationTool {
  name: string
  description: string
  parametersSchema: Record<string, 'string' | 'number' | 'boolean'>
  generatePreview: (params: Record<string, unknown>) => string
  execute: (
    userId: string,
    params: Record<string, unknown>
  ) => Promise<{ success: boolean; result?: unknown; error?: string }>
}

export const AUTOMATION_TOOLS: Record<string, AutomationTool> = {
  create_task: {
    name: 'create_task',
    description: 'Create a new task in the task manager.',
    parametersSchema: {
      title: 'string',
      description: 'string',
      priority: 'string',
    },
    generatePreview: (p) =>
      `Create task: "${p.title}" (priority: ${p.priority ?? 'medium'})`,
    execute: async (userId, params) => {
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          user_id: userId,
          title: String(params.title),
          description: params.description ? String(params.description) : null,
          priority: String(params.priority ?? 'medium'),
        })
        .select()
        .single()
      if (error) return { success: false, error: error.message }
      return { success: true, result: data }
    },
  },

  create_reminder: {
    name: 'create_reminder',
    description: 'Schedule a reminder for a specific time.',
    parametersSchema: {
      task_title: 'string',
      remind_at: 'string',
    },
    generatePreview: (p) =>
      `Remind me to "${p.task_title}" at ${p.remind_at}`,
    execute: async (userId, params) => {
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()

      // First create the task
      const { data: task, error: taskError } = await supabase
        .from('tasks')
        .insert({
          user_id: userId,
          title: String(params.task_title),
        })
        .select()
        .single()

      if (taskError || !task) {
        return { success: false, error: taskError?.message ?? 'Task creation failed' }
      }

      const { error } = await supabase.from('reminders').insert({
        user_id: userId,
        task_id: task.id,
        remind_at: String(params.remind_at),
      })

      if (error) return { success: false, error: error.message }
      return { success: true, result: { taskId: task.id } }
    },
  },

  update_task_status: {
    name: 'update_task_status',
    description: 'Change the status of an existing task.',
    parametersSchema: {
      task_id: 'string',
      status: 'string',
    },
    generatePreview: (p) =>
      `Update task ${p.task_id} status to "${p.status}"`,
    execute: async (userId, params) => {
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()
      const { error } = await supabase
        .from('tasks')
        .update({
          status: String(params.status),
          ...(params.status === 'completed'
            ? { completed_at: new Date().toISOString() }
            : {}),
        })
        .eq('id', String(params.task_id))
        .eq('user_id', userId)
      if (error) return { success: false, error: error.message }
      return { success: true }
    },
  },
}