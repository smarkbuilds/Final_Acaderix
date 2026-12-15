import { configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import revisionReducer, {
  addTask,
  toggleTaskComplete,
  removeTask,
  setUserTasks
} from './revisionSlice';
import {
  getInitialRevisionState,
  loadTasksFromStorage,
  saveTasksToStorage
} from '../utils/revisionStorage';

/**
 * Thunk to load a specific student's persisted revision tasks into Redux.
 */
export function loadTasksForUser(rollNumber) {
  return (dispatch) => {
    const tasks = loadTasksFromStorage(rollNumber);
    dispatch(setUserTasks({ rollNumber: rollNumber || null, tasks }));
  };
}

/**
 * Builds a Redux store with listener middleware for localStorage persistence.
 * Factory function allows isolated stores in automated tests.
 */
export function createAppStore(preloadedRevisionState) {
  const persistenceMiddleware = createListenerMiddleware();

  persistenceMiddleware.startListening({
    matcher: isAnyOf(addTask, toggleTaskComplete, removeTask),
    effect: (_action, listenerApi) => {
      const { activeRollNumber, tasks } = listenerApi.getState().revision;
      saveTasksToStorage(activeRollNumber, tasks);
    }
  });

  return configureStore({
    reducer: {
      revision: revisionReducer
    },
    preloadedState: preloadedRevisionState
      ? { revision: preloadedRevisionState }
      : undefined,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(persistenceMiddleware.middleware)
  });
}

export const store = createAppStore(getInitialRevisionState());

export default store;
