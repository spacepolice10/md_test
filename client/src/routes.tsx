import type { QueryClient } from '@tanstack/react-query'
import { Link, type RouteObject } from 'react-router'
import App from './App'
import Calendar from './Calendar'
import TimelineSchedulePage from './TimelineSchedulePage'
import ListSchedulePage from './ListSchedulePage'
import CreateTimeSlotDialog from './CreateTimeSlotDialog'
import EditTimeSlotDialog from './EditTimeSlotDialog'
import TimeSlotDialogError from './TimeSlotDialogError'
import { timeSlotsApi } from './api/apis'
import { formatDate, parseDate } from './utils/calendarDateHelpers'
import { parseTimelinePeriod } from './utils/timelineTime'

export function createRoutes(queryClient: QueryClient): RouteObject[] {
  const dialogRoutes: RouteObject[] = [
    {
      path: 'create',
      element: <CreateTimeSlotDialog />,
      errorElement: <TimeSlotDialogError />,
      loader: ({ request }) => {
        const params = new URL(request.url).searchParams
        return {
          date: formatDate(parseDate(params.get('date')) ?? new Date()),
          ...parseTimelinePeriod(params.get('starts'), params.get('ends')),
        }
      },
    },
    {
      path: 'edit',
      element: <EditTimeSlotDialog />,
      errorElement: <TimeSlotDialogError />,
      loader: async ({ request }) => {
        const value = new URL(request.url).searchParams.get('id')
        const id = Number(value)
        if (!value || !Number.isSafeInteger(id) || id <= 0)
          throw new Error('A valid appointment ID is required.')
        const slot = await queryClient.fetchQuery({
          queryKey: ['time-slots', 'detail', id],
          queryFn: ({ signal }) => timeSlotsApi.get(id, { signal }),
          retry: false,
        })
        return { slot }
      },
    },
  ]

  return [
    {
      element: <App />,
      children: [
        {
          path: '/',
          element: <Calendar />,
          children: [{ index: true, element: <TimelineSchedulePage /> }],
        },
        {
          path: '/about',
          element: (
            <>
              <h1 className="text-3xl font-semibold">About</h1>
              <p className="my-4">A minimal Vite app with React Router.</p>
            </>
          ),
        },
        {
          path: '/calendar',
          element: <Calendar />,
          children: [
            { index: true, element: <TimelineSchedulePage /> },
            {
              path: 'timeline',
              element: <TimelineSchedulePage />,
              children: dialogRoutes,
            },
            {
              path: 'list',
              element: <ListSchedulePage />,
              children: dialogRoutes,
            },
            ...dialogRoutes,
          ],
        },
        {
          path: '*',
          element: (
            <>
              <h1 className="text-3xl font-semibold">Page not found</h1>
              <Link
                to="/"
                className="text-link focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-current active:text-link-active"
              >
                Go home
              </Link>
            </>
          ),
        },
      ],
    },
  ]
}
