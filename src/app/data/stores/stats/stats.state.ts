import { MonthStat, WeekStat } from '../../eta-planning.models';

export interface StatsSearch {
  start: string;
  end: string;
  employeeIds?: string[];
}

export interface StatsState {
  weekStats: WeekStat[];
  monthStats: MonthStat[];
  loading: boolean;
  lastSearch: StatsSearch | null;
}

export const defaultStatsState: StatsState = {
  weekStats: [],
  monthStats: [],
  loading: false,
  lastSearch: null,
};
