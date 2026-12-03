# Demo bookings are local development data only. Re-running does not duplicate slots.
if Rails.env.development?
  bookings = {
    "2026-12-04" => [ [ "09:00", "10:00" ], [ "10:00", "12:00" ], [ "14:30", "15:00" ] ],
    "2026-12-10" => [ [ "09:30", "11:00" ], [ "13:00", "14:00" ], [ "16:00", "18:00" ] ],
    "2026-12-18" => [ [ "10:00", "10:30" ], [ "12:00", "13:30" ], [ "15:00", "16:00" ] ],
    "2027-01-05" => [ [ "09:00", "11:00" ], [ "11:00", "12:00" ], [ "14:00", "15:30" ] ],
    "2027-01-12" => [ [ "09:30", "10:00" ], [ "11:30", "13:00" ], [ "16:30", "18:00" ] ],
    "2027-01-20" => [ [ "10:00", "11:30" ], [ "13:30", "14:00" ], [ "15:00", "17:00" ] ]
  }

  created = 0
  TimeSlot.transaction do
    bookings.each do |date_string, periods|
      date = Date.iso8601(date_string)
      periods.each do |starts, ends|
        # Keep normal past-time validation enabled as these demo dates age.
        hour, minute = starts.split(":").map(&:to_i)
        next if date.in_time_zone.change(hour: hour, min: minute) < Time.current

        slot = TimeSlot.find_or_initialize_by(date: date, starts: starts, ends: ends)
        next if slot.persisted?

        # Preserve any manually created bookings that already occupy this period.
        if slot.valid?
          slot.save!
          created += 1
        else
          warn "Skipped demo slot #{date} #{starts}-#{ends}: #{slot.errors.full_messages.to_sentence}"
        end
      end
    end
  end
  puts "Created #{created} demo time slots across December 2026 and January 2027."
end
