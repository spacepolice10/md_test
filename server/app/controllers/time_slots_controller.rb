class TimeSlotsController < ApplicationController
  before_action :set_time_slot, only: %i[ show update destroy ]

  def index
    slots = TimeSlot.order(:date, :starts)
    if params[:date].present?
      begin
        date = Date.iso8601(params[:date].to_s)
      rescue Date::Error
        return render json: { errors: [ { field: "date", code: "invalid_date", message: "Date must be a valid YYYY-MM-DD date" } ] }, status: :bad_request
      end
      slots = slots.where(date: date)
    end
    render json: slots.map { |slot| serialize(slot) }
  end

  def show
    render json: serialize(@time_slot)
  end

  def create
    @time_slot = TimeSlot.new(time_slot_params)
    if @time_slot.save
      render json: serialize(@time_slot), status: :created, location: @time_slot
    else
      render_validation_errors
    end
  end

  def update
    if @time_slot.update(time_slot_params)
      render json: serialize(@time_slot)
    else
      render_validation_errors
    end
  end

  def destroy
    @time_slot.destroy!
    head :no_content
  end

  private

  def set_time_slot
    @time_slot = TimeSlot.find(params.expect(:id))
  end

  def time_slot_params
    params.expect(time_slot: [ :date, :starts, :ends, :name ])
  end

  def serialize(slot)
    {
      id: slot.id, date: slot.date.iso8601, name: slot.name,
      starts: slot.starts.strftime("%H:%M:%S"), ends: slot.ends.strftime("%H:%M:%S"),
      duration: slot.duration.to_i
    }
  end

  def render_validation_errors
    errors = @time_slot.errors.map do |error|
      { field: error.attribute, code: error.type, message: error.full_message }
    end
    status = @time_slot.errors.of_kind?(:base, :overlap) ? :conflict : :unprocessable_content
    render json: { errors: errors }, status: status
  end
end
