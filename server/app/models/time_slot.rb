class TimeSlot < ApplicationRecord
  validates :date, :starts, :ends, presence: true
  validate :within_working_hours
  validate :starts_before_ends
  validate :duration_within_limits
  validate :time_is_present_or_future
  validate :does_not_overlap

  def duration
    ActiveSupport::Duration.build(ends - starts) if starts && ends
  end

  def minimal_duration = 30.minutes
  def maximum_duration = 2.hours

  private

  def within_working_hours
    %i[ starts ends ].each do |attribute|
      time = public_send(attribute)
      next unless time
      next if (9.hours..18.hours).cover?(time.seconds_since_midnight)

      errors.add(attribute, :outside_working_hours, message: "must be between 09:00 and 18:00 (inclusive)")
    end
  end

  def starts_before_ends
    return unless starts && ends
    return if starts < ends

    errors.add(:ends, :not_after_starts, message: "must be later than starts")
  end

  def duration_within_limits
    return unless starts && ends && starts < ends

    if duration < minimal_duration
      errors.add(:ends, :duration_too_short, message: "must be at least 30 minutes after starts")
    elsif duration > maximum_duration
      errors.add(:ends, :duration_too_long, message: "must be no more than 2 hours after starts")
    end
  end

  def time_is_present_or_future
    return unless date

    now = Time.current
    if date < now.to_date
      errors.add(:date, :date_in_past, message: "must be today or a future date")
    elsif starts && date == now.to_date
      start_at = date.in_time_zone.change(hour: starts.hour, min: starts.min, sec: starts.sec)
      if start_at < now
        errors.add(:starts, :time_in_past, message: "must be at or after the current time on the selected date")
      end
    end
  end

  def does_not_overlap
    return unless date && starts && ends && starts < ends

    overlapping = self.class.where(date: date).where("starts < ? AND ends > ?", ends, starts)
    overlapping = overlapping.where.not(id: id) if persisted?
    if overlapping.exists?
      errors.add(:base, :overlap, message: "Time slot overlaps an existing time slot on the selected date")
    end
  end
end
