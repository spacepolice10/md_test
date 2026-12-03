class ApplicationController < ActionController::API
  rescue_from ActiveRecord::RecordNotFound do
    render json: { errors: [ { field: "id", code: "not_found", message: "Requested record was not found" } ] }, status: :not_found
  end

  rescue_from ActionController::ParameterMissing do |error|
    render json: { errors: [ { field: error.param, code: "parameter_missing", message: error.message } ] }, status: :bad_request
  end

  rescue_from ActionDispatch::Http::Parameters::ParseError do
    render json: { errors: [ { field: "base", code: "invalid_json", message: "Request body must contain valid JSON" } ] }, status: :bad_request
  end
end
