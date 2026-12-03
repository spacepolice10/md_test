import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createBrowserRouter as createRouter,
  Link,
  redirect,
} from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Calendar from './Calendar.tsx'
import TimeSlotDialog, { TimeSlotDialogError } from './TimeSlotDialog'
import { timeSlotsApi } from './api/time-slots'
import { parseTimelinePeriod } from './utils/timelineTime'
import { formatDate, parseDate } from './utils/calendarDate'

const queryClient = new QueryClient()

const router = createRouter([
  {
    element: <App />,
    children: [
      {
        path: '/',
        loader: ({ request }) =>
          redirect(`/calendar${new URL(request.url).search}`),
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
          {
            path: 'create',
            element: <TimeSlotDialog />,
            loader: ({ request }) => {
              const params = new URL(request.url).searchParams
              return {
                date: formatDate(parseDate(params.get('date')) ?? new Date()),
                ...parseTimelinePeriod(
                  params.get('starts'),
                  params.get('ends'),
                ),
              }
            },
          },
          {
            path: 'edit',
            element: <TimeSlotDialog />,
            errorElement: <TimeSlotDialogError />,
            loader: async ({ request }) => {
              const value = new URL(request.url).searchParams.get('id')
              const id = Number(value)
              if (!value || !Number.isSafeInteger(id) || id <= 0) {
                throw new Error('A valid appointment ID is required.')
              }
              const slot = await queryClient.fetchQuery({
                queryKey: ['time-slots', 'detail', id],
                queryFn: ({ signal }) => timeSlotsApi.get(id, { signal }),
                retry: false,
              })
              return { slot }
            },
          },
        ],
      },
      {
        path: '*',
        element: (
          <>
            <h1 className="text-3xl font-semibold">Page not found</h1>
            <Link to="/">Go home</Link>
          </>
        ),
      },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
