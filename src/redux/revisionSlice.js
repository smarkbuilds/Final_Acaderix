import { createSlice, nanoid } from '@reduxjs/toolkit';

const initialState = {
  activeRollNumber: null,
  tasks: [],
  filter: 'all' // 'all' | 'pending' | 'completed'
};

/**
 * Pure Redux Toolkit slice for student revision tasks.
 * All localStorage persistence side effects are handled in store middleware.
 */
const revisionSlice = createSlice({
  name: 'revision',
  initialState,
  reducers: {
    setUserTasks: (state, action) => {
      const { rollNumber = null, tasks = [] } = action.payload || {};
      state.activeRollNumber = rollNumber;
      state.tasks = Array.isArray(tasks) ? tasks : [];
      state.filter = 'all';
    },
    addTask: {
      reducer: (state, action) => {
        state.tasks.unshift(action.payload);
      },
      prepare: ({ title, subject = 'General Study', priority = 'medium', dueDate = 'Today' }) => ({
        payload: {
          id: `rev-${nanoid()}`,
          title,
          subject: subject || 'General Study',
          priority: priority || 'medium',
          completed: false,
          dueDate: dueDate || 'Today'
        }
      })
    },
    toggleTaskComplete: (state, action) => {
      const task = state.tasks.find((t) => t.id === action.payload);
      if (task) {
        task.completed = !task.completed;
      }
    },
    removeTask: (state, action) => {
      state.tasks = state.tasks.filter((t) => t.id !== action.payload);
    },
    setFilter: (state, action) => {
      state.filter = action.payload;
    }
  }
});

export const {
  setUserTasks,
  addTask,
  toggleTaskComplete,
  removeTask,
  setFilter
} = revisionSlice.actions;

export const selectAllTasks = (state) => state.revision.tasks;
export const selectFilter = (state) => state.revision.filter;
export const selectActiveRevisionRoll = (state) => state.revision.activeRollNumber;
export const selectFilteredTasks = (state) => {
  const { tasks, filter } = state.revision;
  if (filter === 'completed') return tasks.filter((t) => t.completed);
  if (filter === 'pending') return tasks.filter((t) => !t.completed);
  return tasks;
};

export default revisionSlice.reducer;
