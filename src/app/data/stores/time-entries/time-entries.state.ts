import { TimeEntry, TimeEntrySearch } from '../../eta-planning.models';

export interface TimeEntriesState {
  entries: TimeEntry[];
  loading: boolean;
  lastSearch: TimeEntrySearch | null;
}

export const defaultTimeEntriesState: TimeEntriesState = {
  entries: [],
  loading: false,
  lastSearch: null,
};
