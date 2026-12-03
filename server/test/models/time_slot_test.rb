require "test_helper"

class TimeSlotTest < ActiveSupport::TestCase
  setup { travel_to Time.zone.local(2026, 12, 3, 10) }
  teardown { travel_back }

  def slot(**attributes)
    TimeSlot.new({ date: Date.tomorrow, starts: "10:00", ends: "11:00" }.merge(attributes))
  end

  test "duration and inclusive duration limits use Rails helpers" do
    assert_equal 1.hour, slot.duration
    assert_equal 30.minutes, slot.minimal_duration
    assert_equal 2.hours, slot.maximum_duration
    assert slot(ends: "10:30").valid?
    assert slot(ends: "12:00").valid?
    assert slot(starts: "09:00", ends: "09:30").valid?
    assert slot(starts: "17:30", ends: "18:00").valid?
  end

  test "invalid time ranges have distinct error codes" do
    [
      [ { starts: "08:59" }, :starts, :outside_working_hours ],
      [ { ends: "18:01" }, :ends, :outside_working_hours ],
      [ { ends: "10:00" }, :ends, :not_after_starts ],
      [ { ends: "09:30" }, :ends, :not_after_starts ],
      [ { ends: "10:29:59" }, :ends, :duration_too_short ],
      [ { ends: "12:00:01" }, :ends, :duration_too_long ]
    ].each do |attributes, field, code|
      record = slot(**attributes)
      assert_not record.valid?
      assert record.errors.of_kind?(field, code), record.errors.full_messages.inspect
    end
  end

  test "missing and malformed values produce validation errors" do
    [ :date, :starts, :ends ].each do |field|
      [ nil, "nonsense" ].each do |value|
        record = slot(**{ field => value })
        assert_not record.valid?
        assert record.errors.of_kind?(field, :blank)
      end
    end
  end

  test "overlap excludes touching boundaries other dates and self" do
    existing = slot(ends: "12:00")
    existing.save!
    assert slot(starts: "12:00", ends: "13:00").valid?
    assert slot(starts: "09:00", ends: "10:00").valid?
    assert slot(date: 2.days.from_now.to_date).valid?
    assert existing.valid?
    [ [ "11:30", "12:30" ], [ "09:30", "10:30" ], [ "10:30", "11:00" ], [ "10:00", "12:00" ] ].each do |starts, ends|
      record = slot(starts: starts, ends: ends)
      assert_not record.valid?
      assert record.errors.of_kind?(:base, :overlap)
    end
  end

  test "past dates and periods are rejected but exact present is allowed" do
    record = slot(date: Date.yesterday)
    assert_not record.valid?
    assert record.errors.of_kind?(:date, :date_in_past)
    record = slot(date: Date.current, starts: "09:30", ends: "10:30")
    assert_not record.valid?
    assert record.errors.of_kind?(:starts, :time_in_past)
    assert slot(date: Date.current).valid?
    assert slot(date: Date.current, starts: "11:00", ends: "12:00").valid?
  end
end
