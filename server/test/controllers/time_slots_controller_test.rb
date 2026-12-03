require "test_helper"

class TimeSlotsControllerTest < ActionDispatch::IntegrationTest
  setup do
    travel_to Time.zone.local(2026, 12, 3, 10)
    @attributes = { date: Date.tomorrow.iso8601, starts: "10:00", ends: "12:00" }
    @time_slot = TimeSlot.create!(@attributes)
  end
  teardown { travel_back }

  test "CRUD serializes times and computed duration" do
    post time_slots_url, params: { time_slot: @attributes.merge(starts: "12:00", ends: "13:00", name: "Planning") }, as: :json
    assert_response :created
    id = response.parsed_body.fetch("id")
    assert_equal "12:00:00", response.parsed_body["starts"]
    assert_equal 3600, response.parsed_body["duration"]
    assert_equal "Planning", response.parsed_body["name"]
    assert_equal "Planning", TimeSlot.find(id).name
    get time_slot_url(id), as: :json
    assert_response :success
    patch time_slot_url(id), params: { time_slot: { ends: "13:30" } }, as: :json
    assert_response :success
    assert_equal 5400, response.parsed_body["duration"]
    assert_equal "Planning", response.parsed_body["name"]
    patch time_slot_url(id), params: { time_slot: { name: nil } }, as: :json
    assert_response :success
    assert_nil response.parsed_body["name"]
    assert_nil TimeSlot.find(id).name
    delete time_slot_url(id), as: :json
    assert_response :no_content
    assert_not TimeSlot.exists?(id)
  end

  test "index can filter by date and rejects malformed dates as JSON" do
    get time_slots_url(date: Date.tomorrow.iso8601), as: :json
    assert_response :success
    assert_nil response.parsed_body.first["name"]
    assert_equal [ @time_slot.id ], response.parsed_body.map { |item| item.fetch("id") }
    get time_slots_url(date: Date.current.iso8601), as: :json
    assert_equal [], response.parsed_body
    get time_slots_url(date: "nonsense"), as: :json
    assert_response :bad_request
    assert_equal "invalid_date", response.parsed_body["errors"].first["code"]
  end

  test "overlap returns conflict and does not persist rejected changes" do
    post time_slots_url, params: { time_slot: @attributes.merge(starts: "11:30", ends: "12:30") }, as: :json
    assert_response :conflict
    error = response.parsed_body["errors"].find { |item| item["code"] == "overlap" }
    assert_equal "base", error["field"]
    assert_match "overlaps", error["message"]
    other = TimeSlot.create!(@attributes.merge(starts: "12:00", ends: "13:00"))
    patch time_slot_url(other), params: { time_slot: { starts: "11:30" } }, as: :json
    assert_response :conflict
    assert_equal "12:00", other.reload.starts.strftime("%H:%M")
  end

  test "every validation produces a JSON code field and message" do
    [
      [ { starts: nil }, "blank" ],
      [ { starts: "08:30", ends: "09:00" }, "outside_working_hours" ],
      [ { starts: "13:00", ends: "12:00" }, "not_after_starts" ],
      [ { starts: "13:00", ends: "13:15" }, "duration_too_short" ],
      [ { starts: "13:00", ends: "15:01" }, "duration_too_long" ],
      [ { date: Date.yesterday.iso8601 }, "date_in_past" ],
      [ { date: Date.current.iso8601, starts: "09:00", ends: "10:00" }, "time_in_past" ]
    ].each do |attributes, code|
      post time_slots_url, params: { time_slot: @attributes.merge(attributes) }, as: :json
      assert_response :unprocessable_content
      error = response.parsed_body["errors"].find { |item| item["code"] == code }
      assert error, response.body
      assert error["field"].present?
      assert error["message"].present?
    end
  end

  test "missing records and request parameters return JSON errors" do
    get time_slot_url(0), as: :json
    assert_response :not_found
    assert_equal "not_found", response.parsed_body["errors"].first["code"]
    post time_slots_url, params: {}, as: :json
    assert_response :bad_request
    assert_equal "parameter_missing", response.parsed_body["errors"].first["code"]
  end
end
