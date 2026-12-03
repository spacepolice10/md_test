import { Link, useRouteError, useSearchParams } from 'react-router'

export default function TimeSlotDialogError() {
  const error = useRouteError()
  const [searchParams] = useSearchParams()
  const date = searchParams.get('date')
  return (
    <div className="mbs-4 flex flex-col gap-2" role="alert">
      <p className="text-sm text-red-700">
        {error instanceof Error
          ? error.message
          : 'Could not open the appointment.'}
      </p>
      <Link
        className="text-link focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-current active:text-link-active"
        to={{
          pathname: '..',
          search: date ? `?${new URLSearchParams({ date })}` : '',
        }}
        replace
      >
        Back to calendar
      </Link>
    </div>
  )
}
